param([switch]$Live)
$ErrorActionPreference = 'Stop'
Add-Type -Path (Join-Path $PSScriptRoot 'Relay.cs')
foreach ($name in 'codex','chatgpt') {
    foreach ($domain in 'chatgpt.com','auth.openai.com','files.oaiusercontent.com','cdn.oaistatic.com') {
        if (![OpenAIRelay]::Route($name,$domain,443)) { throw $domain }
    }
    foreach ($domain in 'github.com','chatgpt.com.example.org','notopenai.com','localhost') {
        if ([OpenAIRelay]::Route($name,$domain,443)) { throw $domain }
    }
}
foreach ($name in 'chrome','git','node','') {
    if ([OpenAIRelay]::Route($name,'chatgpt.com',443)) { throw 'Unexpected process' }
}
if ([OpenAIRelay]::Route('codex','chatgpt.com',8443)) { throw 'Unexpected port' }
'Relay selection tests passed'
if (!$Live) { return }

# Requires the local WARP proxy to already be running.
$relay = New-Object OpenAIRelay
try {
    $bin = (Get-Command codex.exe).Source
    $launch = New-Object Diagnostics.ProcessStartInfo($bin, 'exec --ephemeral --skip-git-repo-check --sandbox read-only --disable plugins "Reply with OK only. Do not call tools."')
    $launch.WorkingDirectory = $env:TEMP
    $launch.UseShellExecute = $false
    $launch.CreateNoWindow = $true
    $launch.EnvironmentVariables['HTTPS_PROXY'] = $relay.Url
    $launch.EnvironmentVariables['NO_PROXY'] = 'localhost,127.0.0.1,::1'
    $p = [Diagnostics.Process]::Start($launch)
    if (!$p.WaitForExit(45000)) { $p.Kill(); throw 'Timed out' }
    if ($p.ExitCode -ne 0 -or $relay.CodexConnections -lt 1) { throw 'No successful Codex test via WARP' }
    "Codex WARP connections $($relay.CodexConnections)"
} finally { $relay.Dispose() }
