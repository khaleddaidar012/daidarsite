function Test-BusySettings([string]$PathName) {
    try {
        $reader = [IO.File]::OpenRead($PathName)
        $reader.Dispose()
        return $false
    } catch {
        return ($_.Exception.GetBaseException().HResult -band 65535) -eq 32
    }
}
function Open-CodexProxySettings([string]$Directory, [string]$Proxy) {
    if ($Proxy -notmatch '^http://127\.0\.0\.1:\d{1,5}$') { throw 'Local proxy required' }
    $path = Join-Path $Directory '.env'
    # CreateNew protects existing user settings. Windows removes our file even on process exit.
    $handle = [IO.FileStream]::new($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,
        ([IO.FileShare]::Read -bor [IO.FileShare]::Delete),4096,[IO.FileOptions]::DeleteOnClose)
    try {
        $data = [Text.Encoding]::ASCII.GetBytes("HTTPS_PROXY=$Proxy`nNO_PROXY=localhost,127.0.0.1,::1`n")
        $handle.Write($data,0,$data.Length)
        $handle.Flush()
        return $handle
    } catch {
        $handle.Dispose()
        throw
    }
}
