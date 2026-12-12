param([Parameter(Mandatory)][ValidateRange(1024,65535)][int]$Port)
$ErrorActionPreference = 'Stop'
# Run inside the installed package so the application inherits this environment
# directly, without an Explorer activation through the app execution alias.
$package = Get-AppxPackage -Name OpenAI.Codex | Where-Object PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0'
$exe = Join-Path $package.InstallLocation 'app\ChatGPT.exe'
$pac = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'filter.pac')))
$arg = "--proxy-pac-url=data:application/x-ns-proxy-autoconfig;base64,$pac"
$launch = New-Object Diagnostics.ProcessStartInfo($exe, $arg)
$launch.UseShellExecute = $false
$launch.WorkingDirectory = Split-Path $exe
if ($launch.EnvironmentVariables['HTTPS_PROXY']) { throw 'HTTPS_PROXY already configured' }
$launch.EnvironmentVariables['HTTPS_PROXY'] = "http://127.0.0.1:$Port"
$launch.EnvironmentVariables['NO_PROXY'] = 'localhost,127.0.0.1,::1,' + $launch.EnvironmentVariables['NO_PROXY']
$process = [Diagnostics.Process]::Start($launch)
$process.Dispose()
