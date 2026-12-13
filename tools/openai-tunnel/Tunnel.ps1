param([switch]$TestTunnel, [switch]$Connect)
$ErrorActionPreference = 'Stop'
$warp = Join-Path $env:ProgramFiles 'Cloudflare\Cloudflare WARP\warp-cli.exe'
$family = 'OpenAI.Codex_2p2nqsd0c76g0'
. (Join-Path $PSScriptRoot 'Engine.ps1')
$app = Join-Path $env:LOCALAPPDATA "Microsoft\WindowsApps\$family\chatgpt-desktop.exe"
$pac = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'filter.pac')))
$launchArg = "--proxy-pac-url=data:application/x-ns-proxy-autoconfig;base64,$pac"
$homeDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
$settingsHandle = $null
$owned = $false
$restore = $false
Add-Type -Path (Join-Path $PSScriptRoot 'Relay.cs')
$relay = $null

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
    if ((Test-LocalMode) -and (Test-Listener) -and (Invoke-WarpCli status) -match '(?m)^Status update: Connected\s*$') { return }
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
    if ($settingsHandle) { $settingsHandle.Dispose(); $script:settingsHandle = $null }
    if ($relay) { $relay.Dispose(); $script:relay = $null }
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
    try {
        Start-LocalTunnel
        $code = curl.exe -q -sS --noproxy 'localhost' --proxy socks5h://127.0.0.1:40000 --max-time 12 -o NUL -w '%{http_code}' https://chatgpt.com/
        if ($LASTEXITCODE -ne 0 -or $code -notmatch '^[23]\d\d$') { throw "Tunnel test failed $code" }
        "ChatGPT tunnel $code"
    } finally { Stop-LocalTunnel }
    return
}

$created = $false
$wake = [Threading.EventWaitHandle]::new($false,'AutoReset',"Local\DaidarWarp-$([Security.Principal.WindowsIdentity]::GetCurrent().User.Value)",[ref]$created)
if (!$created) {
    [void]$wake.Set()
    $wake.Dispose()
    return
}
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object Windows.Forms.Form
$form.Text = 'ChatGPT + Codex  |  WARP Auto'
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.ClientSize = New-Object Drawing.Size(530,410)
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
$info = Add-PanelControl Label 57 34 'Cloudflare WARP  •  بروكسي محلي فقط'
$web = Add-PanelControl Label 101 35 'ChatGPT    •    غير متصل'
$core = Add-PanelControl Label 139 35 'Codex    •    غير متصل'
$status = Add-PanelControl Label 180 76 'اخرج من التطبيق بالكامل قبل الاتصال. سيُفتح تلقائيًا بعد تجهيز النفق.'
$status.ForeColor = [Drawing.Color]::FromArgb(18,80,130)
$start = Add-PanelControl Button 264 54 'اتصال وفتح ChatGPT'
$start.BackColor = [Drawing.Color]::FromArgb(12,102,93)
$start.ForeColor = [Drawing.Color]::White
$start.FlatStyle = 'Flat'
$stop = Add-PanelControl Button 327 44 'تصغير بجوار الساعة'
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 5000
$pending = New-Object Windows.Forms.Timer
$pending.Interval = 1500
$settingsPath = Join-Path $homeDir '.env'
$busyUntil = $null
$script:closedChecks = 0
$tray = New-Object Windows.Forms.NotifyIcon
$tray.Icon = [Drawing.SystemIcons]::Application
$tray.Text = 'ChatGPT + Codex | WARP'
$tray.Visible = $true
function Show-Client {
    $form.Show()
    $form.WindowState = 'Normal'
    $form.Activate()
}
$tray.Add_Click({ Show-Client })
$form.Add_Resize({ if ($form.WindowState -eq 'Minimized') { $form.Hide() } })
$stop.Add_Click({ $form.WindowState = 'Minimized' })
function Confirm-Disconnect {
    if (!$relay -or !(Get-DesktopProcesses)) { return $true }
    return [Windows.Forms.MessageBox]::Show('الفصل قد يقطع الردود الجارية. ستحتاج لإعادة تشغيل التطبيق للاتصال العادي. هل تريد الفصل؟','Codex','YesNo','Warning','Button2') -eq 'Yes'
}
function Reset-Client {
    $pending.Stop()
    $timer.Stop()
    Stop-LocalTunnel
    $start.Enabled = $true
    $start.Text = 'اتصال وفتح ChatGPT'
    $start.BackColor = [Drawing.Color]::FromArgb(12,102,93)
    $web.Text = 'ChatGPT    •    غير متصل'
    $core.Text = 'Codex    •    غير متصل'
    $web.ForeColor = $core.ForeColor = [Drawing.Color]::DimGray
    $status.Text = 'انتهت جلسة التوجيه. افتح التطبيق من اختصاره المعتاد للاتصال العادي.'
}
$start.Add_Click({
    if ($pending.Enabled) {
        $pending.Stop()
        $start.Text = 'اتصال وفتح ChatGPT'
        $status.Text = 'تم إلغاء الانتظار. التطبيق الحالي لم يتغير.'
        return
    }
    if ($relay) {
        if (Confirm-Disconnect) {
            try { Reset-Client } catch { $status.Text = $_.Exception.Message }
        }
        return
    }
    $script:busyUntil = $null
    if (Get-DesktopProcesses) {
        $script:closedChecks = 0
        $start.Text = 'إلغاء الانتظار'
        $status.Text = 'في انتظار خروجك من ChatGPT بجوار الساعة. هنفتحه تلقائيًا عبر النفق بعد الخروج. احفظ شغلك الأول.'
        $pending.Start()
        return
    }
    if (Test-BusySettings $settingsPath) {
        $script:busyUntil = (Get-Date).AddSeconds(45)
        $start.Text = 'إلغاء الانتظار'
        $status.Text = 'بانتظار انتهاء الجلسة القديمة. هنفتح Codex تلقائيًا.'
        $pending.Start()
        return
    }
    $start.Enabled = $false
    $status.Text = 'جارٍ التحقق من وضع البروكسي المحلي…'
    $form.Refresh()
    try {
        if (!(Test-Path -LiteralPath $app)) { throw 'لم يتم العثور على حزمة ChatGPT.' }
        if (Test-Path -LiteralPath $settingsPath) { throw 'ملف .env موجود بالفعل في مجلد Codex. لم يتم تغييره.' }
        if ($env:HTTPS_PROXY) { throw 'يوجد HTTPS_PROXY مسبقًا. لم يتم تغييره.' }
        Start-LocalTunnel
        $script:relay = New-Object OpenAIRelay
        $script:settingsHandle = Open-CodexProxySettings $homeDir $relay.Url
        Start-Process -FilePath $app -ArgumentList $launchArg
        $script:started = Get-Date
        $start.Text = 'فصل الاتصال'
        $start.BackColor = [Drawing.Color]::FromArgb(165,55,40)
        $start.Enabled = $true
        $web.Text = 'ChatGPT    •    بانتظار اتصال'
        $core.Text = 'Codex    •    بانتظار اتصال'
        $status.Text = 'النفق جاهز. أرسل رسالة للتحقق من مرور الاتصال.'
        $timer.Start()
    } catch {
        $problem = $_.Exception.Message
        try { Reset-Client; $status.Text = $problem } catch { $status.Text = $_.Exception.Message }
    }
})
$pending.Add_Tick({
    $script:busyUntil = $null
    if (Get-DesktopProcesses) { $script:closedChecks = 0; return }
    $script:closedChecks++
    if ($script:closedChecks -ge 2) {
        if ($busyUntil -and (Test-BusySettings $settingsPath)) {
            if ((Get-Date) -lt $busyUntil) { return }
            $pending.Stop()
            $start.Text = 'اتصال وفتح ChatGPT'
            $status.Text = 'ملف .env لسه مشغول. اقفل المشغّل القديم من جنب الساعة وحاول تاني.'
            return
        }
        $pending.Stop()
        Show-Client
        $start.PerformClick()
    }
})
$form.Add_Shown({ if ($Connect) { $start.PerformClick() } })
$wakeTimer = New-Object Windows.Forms.Timer
$wakeTimer.Interval = 500
$wakeTimer.Add_Tick({
    if (!$wake.WaitOne(0)) { return }
    Show-Client
    if ($pending.Enabled -or !$start.Enabled) { return }
    if (!$relay) { $start.PerformClick(); return }
    if (!(Get-DesktopProcesses)) {
        try {
            Start-Process -FilePath $app -ArgumentList $launchArg
            $script:started = Get-Date
        } catch { $status.Text = $_.Exception.Message }
    }
})
$wakeTimer.Start()
$timer.Add_Tick({
    try {
        $apps = @(Get-DesktopProcesses)
        if (!$apps.Count -and ((Get-Date) - $started).TotalSeconds -gt 30) {
            Reset-Client
            return
        }
        $web.ForeColor = $core.ForeColor = [Drawing.Color]::DimGray
        $web.Text = 'ChatGPT    •    غير مؤكد'
        $core.Text = 'Codex    •    غير مؤكد'
        if (!(Test-LocalMode) -or !(Test-Listener) -or (Invoke-WarpCli status) -notmatch '(?m)^Status update: Connected\s*$') {
            $status.Text = 'تعذر تأكيد الاتصال. راجع WARP.'
            return
        }
        $port = ([uri]$relay.Url).Port
        $engineIds = @(Get-Process codex -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id)
        $tcp = @(Get-NetTCPConnection -State Established -ErrorAction Stop)
        $webLive = @($tcp | Where-Object { $_.OwningProcess -in $apps.Id -and $_.RemoteAddress -eq '127.0.0.1' -and $_.RemotePort -eq 40000 })
        $engineLive = @($tcp | Where-Object { $_.OwningProcess -in $engineIds -and $_.RemoteAddress -eq '127.0.0.1' -and $_.RemotePort -eq $port })
        $direct = @($tcp | Where-Object { $_.OwningProcess -in $engineIds -and $_.RemotePort -eq 443 -and $_.RemoteAddress -notin '127.0.0.1','::1' })
        if ($webLive.Count) {
            $web.Text = 'ChatGPT    •    اتصال بالنفق'
            $web.ForeColor = [Drawing.Color]::DarkGreen
        }
        if ($engineLive.Count -and $relay.CodexConnections -gt 0) {
            $core.Text = 'Codex    •    اتصال بالوسيط المحلي'
            $core.ForeColor = [Drawing.Color]::DarkGreen
        }
        if (!$webLive.Count -and !$engineLive.Count -and $direct.Count) {
            $status.Text = 'التطبيق يعمل خارج النفق. اخرج منه بالكامل ثم أعد الاتصال من هنا.'
        } elseif ($direct.Count) {
            $status.Text = "رُصدت اتصالات HTTPS مباشرة من Codex ($($direct.Count)). قد تخص خدمات أخرى. التوجيه الكامل غير مؤكد."
        } elseif ($relay.CodexConnections -gt 0) {
            $status.Text = "اتصالات Codex التي مرّت عبر WARP في الجلسة حتى الآن    $($relay.CodexConnections)"
        } else { $status.Text = 'لم يُرصد اتصال من محرك Codex عبر النفق بعد. جرّب إرسال رسالة.' }
    } catch { $status.Text = $_.Exception.Message }
})
$form.Add_FormClosing({
    if ($_.CloseReason -eq 'UserClosing' -and !(Confirm-Disconnect)) { $_.Cancel = $true }
})
try { [void]$form.ShowDialog() } finally {
    $wakeTimer.Dispose()
    $wake.Dispose()
    $pending.Dispose()
    $tray.Dispose()
    $timer.Dispose()
    try { Stop-LocalTunnel } catch { [void][Windows.Forms.MessageBox]::Show($_.Exception.Message) }
    $form.Dispose()
}
