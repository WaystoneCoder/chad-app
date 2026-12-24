# Faehrt Pausen per ADB auf dem Handy und misst, ob sie puenktlich und genau einmal klingeln.
# Beispiel: .\pausen.ps1 -Szenario gesperrt -Anzahl 10 -Sek 90
#
# Szenarien: offen, gesperrt, andere (andere App im Vordergrund), wischen (aus der Uebersicht),
#            hart (Prozess beenden), doze (Doze erzwingen, Handy gilt als nicht geladen),
#            tiefdoze (wie doze, aber ohne Wecker: Ein naher Wecker haelt Android aus dem tiefen Doze),
#            ohnedienst (Gegenprobe: nur der Wecker, Android muss den Medienton verweigern)
# "andere" und "wischen" brauchen ein entsperrtes Handy.
# -Streng schaltet fuer den Lauf die strengen Tonregeln von Android 17 ein (T4) und danach zurueck.
# Absichtlich ohne Umlaute: PowerShell 5.1 liest Skripte ohne BOM nicht als UTF-8.
param(
    [ValidateSet('offen', 'gesperrt', 'andere', 'wischen', 'hart', 'doze', 'tiefdoze', 'ohnedienst')] [string]$Szenario = 'gesperrt',
    [int]$Anzahl = 1,
    [int]$Sek = 90,
    [switch]$Streng,
    [string]$Csv = '',
    [string]$Adb = "$HOME\Android\Sdk\platform-tools\adb.exe"
)
# Der Testbau hat einen eigenen Paketnamen und steht neben der echten App.
$pkg = 'io.github.waystonecoder.chad.debug'
$test = "$pkg/io.github.waystonecoder.chad.TestActivity"

function Invoke-Adb([string]$Befehl) { cmd /c "`"$Adb`" $Befehl 2>&1" }
# Das Log laeuft in eine Datei mit, weil der Puffer des Handys waehrend einer Pause ueberlaeuft.
$logDatei = [IO.Path]::GetTempFileName()
$logLauf = Start-Process $Adb -ArgumentList 'logcat', '-v', 'time', '-T', '1', '-s', 'ChadRest:V', 'AndroidRuntime:E' -RedirectStandardOutput $logDatei -WindowStyle Hidden -PassThru
function Get-RestLog {
    $s = New-Object IO.FileStream($logDatei, 'Open', 'Read', 'ReadWrite')
    $r = New-Object IO.StreamReader($s)
    try { $r.ReadToEnd() -split "`r?`n" } finally { $r.Dispose() }
}
function Get-HandyZeit { [long]((Invoke-Adb 'shell date +%s%3N') -join '') }
function Get-Wach { (((Invoke-Adb 'shell dumpsys power') -match 'mWakefulness=(\w+)') | Select-Object -First 1) -replace '.*mWakefulness=', '' }
function Set-DisplayAus {
    for ($n = 0; $n -lt 4; $n++) {
        Invoke-Adb 'shell input keyevent KEYCODE_SLEEP' | Out-Null
        Start-Sleep -Milliseconds 1500
        if ((Get-Wach) -ne 'Awake') { return }
    }
}
function Test-Gesperrt { ((Invoke-Adb 'shell dumpsys window') -match 'isKeyguardShowing=true').Count -gt 0 }

$size = [regex]::Matches(((Invoke-Adb 'shell wm size') -join ' '), '(\d+)x(\d+)')
if ($size.Count -eq 0) { 'Kein Handy gefunden.'; exit 1 }
$w = [int]$size[$size.Count - 1].Groups[1].Value
$h = [int]$size[$size.Count - 1].Groups[2].Value
if ($Szenario -in 'andere', 'wischen' -and (Test-Gesperrt)) { 'Handy ist gesperrt, dieses Szenario braucht es entsperrt.'; exit 1 }

function Get-Tonregeln { ((Invoke-Adb 'shell dumpsys audio') -match 'mHardeningOverride=' -join '').Trim() }
if ($Streng) {
    # Googles Doku nennt set-enable-hardening. Auf dem Pixel (Build CP4A.261205) heisst der Befehl
    # set-hardening, und falsche Namen nimmt Android ohne Fehlermeldung an. Darum die Kontrolle.
    $regelnVorher = Get-Tonregeln
    Invoke-Adb 'shell cmd audio set-hardening enable' | Out-Null
    $regeln = Get-Tonregeln
    if ($regeln -eq $regelnVorher) { "Strenge Tonregeln greifen nicht ($regeln)."; exit 1 }
    "Strenge Tonregeln an: $regelnVorher -> $regeln"
}

$gut = 0
for ($i = 1; $i -le $Anzahl; $i++) {
    Invoke-Adb 'shell input keyevent KEYCODE_WAKEUP' | Out-Null
    Invoke-Adb "shell am start -n $test --ei sek $Sek" | Out-Null
    Start-Sleep -Milliseconds 2000
    $vorher = Get-HandyZeit
    Invoke-Adb "shell input tap $([int]($w / 2)) $([int]($h * 0.4))" | Out-Null

    $id = $null
    for ($k = 0; $k -lt 10 -and -not $id; $k++) {
        Start-Sleep -Milliseconds 300
        foreach ($z in Get-RestLog) { if ($z -match 'START id=(\d+) soll=(\d+)' -and [long]$Matches[1] -ge $vorher) { $id = $Matches[1]; $soll = [long]$Matches[2] } }
    }
    if (-not $id) { "$i $Szenario NICHT GESTARTET"; continue }
    # Der laufenden Pause einen ihrer beiden Wege nehmen.
    if ($Szenario -eq 'ohnedienst') { Invoke-Adb "shell am start -n $test --es tu dienst-aus" | Out-Null }
    if ($Szenario -eq 'tiefdoze') { Invoke-Adb "shell am start -n $test --es tu wecker-aus" | Out-Null }

    $lage = ''; $weg = $true; $tief = ''; $leicht = ''
    switch ($Szenario) {
        { $_ -in 'gesperrt', 'ohnedienst' } { if ($_ -eq 'ohnedienst') { Start-Sleep -Seconds 2 }; Set-DisplayAus }
        'andere' { Invoke-Adb 'shell am start -a android.settings.SETTINGS' | Out-Null }
        'wischen' {
            Invoke-Adb 'shell input keyevent KEYCODE_APP_SWITCH' | Out-Null
            Start-Sleep -Milliseconds 1500
            Invoke-Adb "shell input swipe $([int]($w / 2)) $([int]($h * 0.62)) $([int]($w / 2)) 100 120" | Out-Null
            Start-Sleep -Milliseconds 1500
            Invoke-Adb 'shell input keyevent KEYCODE_HOME' | Out-Null
            $weg = @((Invoke-Adb 'shell dumpsys activity recents') -match "Recent #\d+:.*$pkg").Count -eq 0
            $lage += "weggewischt=$weg "
        }
        'hart' {
            Start-Sleep -Seconds 3
            $alt = ((Invoke-Adb "shell pidof $pkg") -join '').Trim()
            Set-DisplayAus
            Invoke-Adb "shell run-as $pkg kill -9 $alt" | Out-Null
            Start-Sleep -Seconds 4
            $lage += "pid $alt->$(((Invoke-Adb "shell pidof $pkg") -join '').Trim()) "
        }
        { $_ -in 'doze', 'tiefdoze' } {
            # Erst "abziehen", dann Display aus: Das Abziehen schaltet das Display ein.
            Invoke-Adb 'shell dumpsys battery unplug' | Out-Null
            Start-Sleep -Seconds 2
            Set-DisplayAus
            $lage += '(' + ((Invoke-Adb 'shell dumpsys deviceidle force-idle deep') -join ' ').Trim() + ') '
            if ($_ -eq 'doze') { $lage += '(' + ((Invoke-Adb 'shell dumpsys deviceidle force-idle light') -join ' ').Trim() + ') ' }
        }
    }

    # Bis kurz nach dem Ende warten; nebenbei einmal die Lage festhalten.
    $notiert = $false
    while ($true) {
        $offen = $soll + 4000 - (Get-HandyZeit)
        if ($offen -le 0) { break }
        if (-not $notiert -and $offen -lt ($Sek * 500 + 4000)) {
            $lage += Get-Wach
            if (Test-Gesperrt) { $lage += ' gesperrt' }
            if ($Szenario -in 'doze', 'tiefdoze') { $tief = ((Invoke-Adb 'shell dumpsys deviceidle get deep') -join '').Trim(); $leicht = ((Invoke-Adb 'shell dumpsys deviceidle get light') -join '').Trim(); $lage += " deep=$tief light=$leicht" }
            $notiert = $true
        }
        # Haelt den Bildschirm in der fremden App an, ohne eine Einstellung zu aendern.
        if ($Szenario -in 'andere', 'wischen') { Invoke-Adb 'shell input keyevent KEYCODE_SHIFT_LEFT' | Out-Null }
        Start-Sleep -Milliseconds ([math]::Min(12000, [math]::Max(200, $offen)))
    }
    if ($Szenario -in 'doze', 'tiefdoze') {
        Invoke-Adb 'shell dumpsys deviceidle unforce' | Out-Null
        Invoke-Adb 'shell dumpsys battery reset' | Out-Null
    }

    $log = Get-RestLog
    $enden = @($log -match "ENDE id=$id ")
    $diff = $null; $via = '-'; $ton = '-'; $stufe = 0
    if ($enden.Count -and $enden[0] -match 'diff=(-?\d+) via=(\w+) ton=(\w+) .*stufe=(\d+)') { $diff = [int]$Matches[1]; $via = $Matches[2]; $ton = $Matches[3]; $stufe = [int]$Matches[4] }
    if ($log -match "NEUSTART id=$id") { $lage += ' neu gestartet' }

    # Zweiter Beleg aus dem Audiosystem: Der Player lief wirklich an und wurde nicht stummgeschaltet.
    $audio = Invoke-Adb 'shell dumpsys audio'
    $von = [DateTimeOffset]::FromUnixTimeMilliseconds($soll - 3000).LocalDateTime.ToString('MM-dd HH:mm:ss')
    $piids = @($audio | ForEach-Object { if ($_ -match "new player piid:(\d+) .*package:$([regex]::Escape($pkg)) ") { $Matches[1] } })
    $lief = @($audio | Where-Object { $_ -match 'player piid:(\d+) .*event:started' -and $piids -contains $Matches[1] -and $_.Trim().Substring(0, 14) -ge $von }).Count
    $stumm = @($audio | Where-Object { $_ -match "AudioHardening.*$([regex]::Escape($pkg))" -and $_.Trim().Substring(0, 14) -ge $von }).Count

    # Ausser bei 'offen' zaehlt ein Lauf nur, wenn die App beim Ton nicht sichtbar war (Stufe ueber 100).
    # Gesperrte Szenarien zaehlen ausserdem nur mit Display aus und Sperre an.
    $lagePasst = if ($Szenario -eq 'offen') { $stufe -eq 100 } else { $stufe -gt 100 }
    if ($Szenario -in 'gesperrt', 'hart', 'doze', 'tiefdoze', 'ohnedienst') { $lagePasst = $lagePasst -and $lage -match 'gesperrt' -and $lage -notmatch 'Awake' }
    $tonPasst = if ($Szenario -eq 'ohnedienst') { $ton -eq 'ersatzkanal' } else { $ton -eq 'medien' -and $lief -eq 1 }
    $ok = $enden.Count -eq 1 -and [math]::Abs($diff) -le 1000 -and ($stumm -gt 0) -eq ($Szenario -eq 'ohnedienst') -and $tonPasst -and $lagePasst -and $weg -and ($Szenario -ne 'tiefdoze' -or $tief -eq 'IDLE') -and ($Szenario -ne 'doze' -or 'IDLE' -in $tief, $leicht)
    if ($ok) { $gut++ }
    $zeile = [pscustomobject]@{ Nr = $i; Szenario = $Szenario; Streng = [bool]$Streng; Sek = $Sek; Enden = $enden.Count; DiffMs = $diff; Via = $via; Ton = $ton; Stufe = $stufe; PlayerStarts = $lief; Stumm = $stumm; Lage = $lage.Trim(); Ok = $ok }
    "{0,2} {1} {2}s enden={3} diff={4}ms via={5} ton={6} player={7} stumm={8} stufe={9} [{10}] {11}" -f $i, $Szenario, $Sek, $enden.Count, $diff, $via, $ton, $lief, $stumm, $stufe, $lage.Trim(), $(if ($ok) { 'OK' } else { 'FEHLER' })
    if ($Csv) { $zeile | Export-Csv -Path $Csv -Append -NoTypeInformation -Encoding UTF8 }
}
Stop-Process -Id $logLauf.Id -ErrorAction SilentlyContinue
if ($Streng) { Invoke-Adb 'shell cmd audio clear-hardening' | Out-Null; "Tonregeln zurueck: $(Get-Tonregeln)" }
"$gut von $Anzahl bestanden ($Szenario, $Sek s)"
