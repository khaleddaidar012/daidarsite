param([switch]$Live)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'Engine.ps1')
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
$testDir = [IO.Directory]::CreateDirectory((Join-Path $env:TEMP ([guid]::NewGuid().ToString())))
try {
    $file = Open-CodexProxySettings $testDir.FullName 'http://127.0.0.1:41000'
    try {
        $pathName = Join-Path $testDir.FullName '.env'
        if (!(Test-BusySettings $pathName)) { throw 'Expected busy settings' }
        $blocked = $false
        try { Open-CodexProxySettings $testDir.FullName 'http://127.0.0.1:41001' } catch { $blocked = $true }
        if (!$blocked) { throw 'Overwrote existing settings' }
    } finally { $file.Dispose() }
    if (Test-Path (Join-Path $testDir.FullName '.env')) { throw 'Temporary settings not removed' }
    if (Test-BusySettings $pathName) { throw 'Missing file marked busy' }
    [IO.File]::WriteAllText($pathName,'user settings')
    try {
        if (Test-BusySettings $pathName) { throw 'User file marked busy' }
    } finally { [IO.File]::Delete($pathName) }
} finally { $testDir.Delete() }
'Temporary settings checks passed'
if (!$Live) { return }

# Requires the local WARP proxy to already be running.
$relay = New-Object OpenAIRelay
$handle = $null
try {
    $homeDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
    $handle = Open-CodexProxySettings $homeDir $relay.Url
    $bin = (Get-Command codex.exe).Source
    $launch = New-Object Diagnostics.ProcessStartInfo($bin, 'exec --ephemeral --skip-git-repo-check --sandbox read-only --disable plugins "Reply with OK only. Do not call tools."')
    $launch.WorkingDirectory = $env:TEMP
    $launch.UseShellExecute = $false
    $launch.CreateNoWindow = $true
    $p = [Diagnostics.Process]::Start($launch)
    if (!$p.WaitForExit(45000)) { $p.Kill(); throw 'Timed out' }
    if ($p.ExitCode -ne 0 -or $relay.CodexConnections -lt 1) { throw 'No successful Codex test via WARP' }
    "Codex WARP connections $($relay.CodexConnections)"
} finally {
    if ($handle) { $handle.Dispose() }
    $relay.Dispose()
}
