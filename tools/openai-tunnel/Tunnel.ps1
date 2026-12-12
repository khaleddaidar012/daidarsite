param([switch]$TestTunnel)
$ErrorActionPreference = 'Stop'
$warp = Join-Path $env:ProgramFiles 'Cloudflare\Cloudflare WARP\warp-cli.exe'
$app = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\OpenAI.Codex_2p2nqsd0c76g0\chatgpt-desktop.exe'
$pac = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'filter.pac')))
$launchArg = "--proxy-pac-url=data:application/x-ns-proxy-autoconfig;base64,$pac"
$owned = $false
$restore = $false

function Invoke-WarpCli {
    $result = & $warp @args
    if ($LASTEXITCODE -ne 0) { throw "WARP  $result" }
    $result -join [Environment]::NewLine
}
function Test-LocalMode {
    (Invoke-WarpCli settings) -match '(?m)\bMode: WarpProxy on port 40000\s*$'
}
function Test-Disconnected {
    (Invoke-WarpCli status) -match '(?m)^Status update: Disconnected\s*$'
}
function Test-Listener {
    $listeners = @(Get-NetTCPConnection -State Listen -LocalPort 40000 -ErrorAction SilentlyContinue)
    $listeners.Count -eq 1 -and $listeners[0].LocalAddress -eq '127.0.0.1' -and
        (Get-Process -Id $listeners[0].OwningProcess).ProcessName -eq 'warp-svc'
}
function Start-LocalTunnel {
    if (!(Test-Disconnected)) { throw 'افصل WARP أولًا. لن نغيّر اتصالًا قائمًا.' }
    if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 40000) {
        throw 'المنفذ 40000 مستخدم بالفعل.'
    }
    if ((Invoke-WarpCli settings) -match '(?m)\bMode: Warp\s*$') {
        $null = Invoke-WarpCli mode proxy
        $script:restore = $true
    }
    if (!(Test-LocalMode)) { throw 'وضع WARP غير مدعوم. تم إلغاء الاتصال.' }
    $script:owned = $true
    $null = Invoke-WarpCli connect
    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Milliseconds 700
        if ((Invoke-WarpCli status) -match '(?m)^Status update: Connected\s*$' -and (Test-Listener) -and (Test-LocalMode)) { return }
    }
    throw 'تعذّر تأكيد تشغيل البروكسي المحلي.'
}
function Stop-LocalTunnel {
    if (!$owned -and !$restore) { return }
    if (!(Test-LocalMode)) { throw 'تغيّر وضع WARP خارجيًا. راجع حالته يدويًا.' }
    if ($owned) {
        $null = Invoke-WarpCli disconnect
        $script:owned = $false
    }
    for ($i = 0; $i -lt 10; $i++) {
        if (Test-Disconnected) {
            if ($restore) { $null = Invoke-WarpCli mode warp }
            $script:restore = $false
            return
        }
        Start-Sleep -Milliseconds 300
    }
    throw 'تأكد من فصل WARP يدويًا.'
}
function Get-DesktopProcesses {
    Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | Where-Object { $_.SessionId -eq (Get-Process -Id $PID).SessionId }
}
if ($TestTunnel) {
    if (!(Test-Path -LiteralPath $app)) { throw 'ChatGPT app alias missing' }
    try {
        Start-LocalTunnel
        $code = curl.exe -q -sS --noproxy 'localhost' --proxy http://127.0.0.1:40000 --max-time 12 -o NUL -w '%{http_connect}/%{http_code}' https://chatgpt.com/
        if ($LASTEXITCODE -ne 0 -or $code -notmatch '^200/[23]\d\d$') { throw "Tunnel test failed $code" }
        "ChatGPT tunnel $code"
    } finally { Stop-LocalTunnel }
    return
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form
$form.Text = 'ChatGPT + Codex  |  WARP'
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.ClientSize = New-Object Drawing.Size(530,330)
$form.Font = New-Object Drawing.Font('Segoe UI',11)
$form.BackColor = [Drawing.Color]::FromArgb(244,248,251)
function Add-PanelControl($type,$y,$height,$caption) {
    $control = New-Object "Windows.Forms.$type"
    $control.SetBounds(20,$y,490,$height)
    $control.RightToLeft = 'Yes'
    $control.Text = $caption
    $control.TextAlign = 'MiddleCenter'
    $form.Controls.Add($control)
    $control
}
$title = Add-PanelControl Label 10 47 'ChatGPT + Codex'
$title.Font = New-Object Drawing.Font('Segoe UI',19,[Drawing.FontStyle]::Bold)
$info = Add-PanelControl Label 61 66 'اخرج تمامًا من التطبيق قبل البدء. التوجيه يشمل اتصالات الواجهة التي تدعم البروكسي فقط. قد يتصل محرك Codex مباشرة.'
$status = Add-PanelControl Label 130 72 'جاهز للتشغيل'
$status.ForeColor = [Drawing.Color]::FromArgb(18,80,130)
$start = Add-PanelControl Button 211 50 'تشغيل التطبيق عبر WARP المحلي'
$start.BackColor = [Drawing.Color]::FromArgb(12,102,93)
$start.ForeColor = [Drawing.Color]::White
$stop = Add-PanelControl Button 269 42 'فصل النفق والخروج'
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 3000
$start.Add_Click({
    if (Get-DesktopProcesses) { $status.Text = 'التطبيق مفتوح. اختر خروج من أيقونته بجانب الساعة ثم أعد المحاولة.'; return }
    $start.Enabled = $false
    $status.Text = 'جارٍ التحقق من وضع البروكسي المحلي…'
    $form.Refresh()
    try {
        if (!(Test-Path -LiteralPath $app)) { throw 'لم يتم العثور على اختصار تشغيل ChatGPT.' }
        Start-LocalTunnel
        Start-Process -FilePath $app -ArgumentList $launchArg
        $status.Text = 'النفق جاهز. بانتظار رصد اتصال من التطبيق…'
        $script:started = Get-Date
        $script:seen = $false
        $timer.Start()
    } catch {
        $status.Text = $_.Exception.Message
        try { Stop-LocalTunnel; $start.Enabled = $true } catch { $status.Text = $_.Exception.Message }
    }
})
$timer.Add_Tick({
    try {
        $apps = @(Get-DesktopProcesses)
        if (!$apps.Count -and ((Get-Date) - $started).TotalSeconds -gt 20) {
            $timer.Stop()
            Stop-LocalTunnel
            $status.Text = 'التطبيق مغلق. تم فصل النفق.'
            $start.Enabled = $true
            return
        }
        if (!(Test-LocalMode) -or !(Test-Listener) -or (Invoke-WarpCli status) -notmatch '(?m)^Status update: Connected\s*$') {
            $status.Text = 'تعذر تأكيد الاتصال. راجع WARP.'
            return
        }
        $clients = Get-NetTCPConnection -RemoteAddress 127.0.0.1 -RemotePort 40000 -State Established -ErrorAction SilentlyContinue
        if ($clients | Where-Object { $apps.Id -contains $_.OwningProcess }) { $script:seen = $true }
        if ($seen) { $status.Text = 'رُصد اتصال من التطبيق بالبروكسي المحلي خلال الجلسة. اترك النافذة مفتوحة.' }
        else { $status.Text = 'WARP جاهز. لم يُرصد اتصال من التطبيق بعد. لا تفترض أن الاتصال محمي.' }
    } catch { $status.Text = $_.Exception.Message }
})
$stop.Add_Click({ $form.Close() })
try { [void]$form.ShowDialog() } finally {
    $timer.Dispose()
    try { Stop-LocalTunnel } catch { [void][Windows.Forms.MessageBox]::Show($_.Exception.Message) }
    $form.Dispose()
}
