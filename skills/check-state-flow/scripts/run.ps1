# Compiles Model.java in the current folder with the checker, runs it, and draws the SVG chart:
# the PowerShell twin of run.sh, for Windows without going through Git Bash paths.
# Usage, from the scratch folder that holds Model.java:
#   & /path/to/check-state-flow/scripts/run.ps1 [-Dname=value ...] [-Xmx...] [--out chart] [checker options]
# Quote an argument that holds a dot, such as '-Dlimit.max=3', so PowerShell passes it whole.
# Arguments starting with -D or -X go to java (sizes, -Dbreak, memory); the rest go to the checker.
# Uses javac and java from PATH when they are 17 or newer, else the JDK get-jdk.sh caches (only a first
# download needs bash, such as Git Bash). Exit codes: the checker's 0 to 4; 64 for a usage error,
# 65 when no JDK can be found or downloaded, 66 when Model.java does not compile. A chart that cannot be
# drawn as SVG is said on stderr and does not change the exit code.
# Continue, not Stop: Windows PowerShell 5.1 turns any stderr line of a native command (javac, java) into a
# terminating error under Stop. Every failure this script expects is checked and exits with its own code.
$ErrorActionPreference = 'Continue'
$here = $PSScriptRoot
$cache = if ($env:CHECK_STATE_FLOW_CACHE) { $env:CHECK_STATE_FLOW_CACHE } else { Join-Path $HOME '.cache/check-state-flow' }
# get-jdk.sh and get-pele.sh, run through bash, must fill the same folder this script looks in.
$env:CHECK_STATE_FLOW_CACHE = $cache

function Say([string] $line) { [Console]::Error.WriteLine("run: $line") }

# The pinned versions live in get-jdk.sh and get-pele.sh only, so the cache folders found here follow them.
function Get-PinnedVersion([string] $script) {
    $line = Get-Content (Join-Path $here $script) | Where-Object { $_ -match '^version=(\S+)$' } | Select-Object -First 1
    if ($line -match '^version=(\S+)$') { return $Matches[1] }
    Say "no version= line in $script"
    exit 65
}
$jdkFolder = "temurin-$(Get-PinnedVersion 'get-jdk.sh')"
$peleFolder = "pele-$(Get-PinnedVersion 'get-pele.sh')"

# The bash that runs get-jdk.sh and get-pele.sh. On Windows, never WSL's bash.exe (System32, WindowsApps): it runs
# Linux, downloads a Linux JDK into the WSL home, and ignores this script's cache folder. Git Bash is used instead.
function Find-Bash {
    $isWindowsHost = [System.Environment]::OSVersion.Platform -eq 'Win32NT'
    foreach ($command in @(Get-Command bash -All -CommandType Application -ErrorAction SilentlyContinue)) {
        if (-not $isWindowsHost) { return $command.Source }
        if ($command.Source -notmatch '\\(System32|WindowsApps)\\') { return $command.Source }
    }
    if ($isWindowsHost) {
        $git = (Get-Command git -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
        if ($git) {
            $root = Split-Path (Split-Path $git)
            foreach ($candidate in (Join-Path $root 'bin\bash.exe'), (Join-Path $root 'usr\bin\bash.exe')) {
                if (Test-Path $candidate) { return $candidate }
            }
        }
    }
    return $null
}
$bash = Find-Bash

if (-not (Test-Path 'Model.java')) {
    Say "no Model.java in $(Get-Location); run this from the scratch folder"
    exit 64
}

function Get-JavacMajor([string] $javac) {
    try {
        $line = & $javac -version 2>&1 | ForEach-Object { "$_" } | Where-Object { $_ -notmatch '^Picked up' } | Select-Object -First 1
        if ($line -match '^javac (\d+)') { return [int] $Matches[1] }
    } catch { }
    return 0
}

function Find-CachedJdk {
    $found = Get-ChildItem -Path (Join-Path $cache $jdkFolder) -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -in 'javac', 'javac.exe' -and $_.Directory.Name -eq 'bin' } | Select-Object -First 1
    if ($found) { return $found.Directory.FullName }
    return $null
}

$javac = (Get-Command javac -ErrorAction SilentlyContinue).Source
if (-not $javac -or (Get-JavacMajor $javac) -lt 17) {
    $bin = Find-CachedJdk
    if (-not $bin) {
        if ($bash) {
            & $bash (Join-Path $here 'get-jdk.sh') | Out-Null
            $bin = Find-CachedJdk
        }
    }
    if (-not $bin) {
        Say 'no JDK 17 or newer; get-jdk.sh needs bash (Git Bash; WSL bash is not used) for the first download, or it failed'
        exit 65
    }
    Say "using the JDK in $bin"
    $javac = (Get-ChildItem $bin | Where-Object { $_.Name -in 'javac', 'javac.exe' } | Select-Object -First 1).FullName
}
$jdkBin = Split-Path $javac
$java = (Get-ChildItem $jdkBin | Where-Object { $_.Name -in 'java', 'java.exe' } | Select-Object -First 1).FullName

$jvm = @()
$checker = @()
$out = ''
for ($index = 0; $index -lt $args.Count; $index++) {
    $argument = "$($args[$index])"
    if ($argument -like '-D*' -or $argument -like '-X*') {
        $jvm += $argument
    } elseif ($argument -eq '--out') {
        if ($index + 1 -ge $args.Count -or "$($args[$index + 1])" -like '-*') {
            Say '--out needs a folder'
            exit 64
        }
        $out = "$($args[++$index])"
        $checker += '--out', $out
    } elseif ($argument -like '--out=*') {
        Say "write --out <folder>, not $argument"
        exit 64
    } else {
        $checker += $argument
    }
}

# A -X or -D flag java rejects makes java exit 1, the code for a broken rule: say so as a usage error instead.
if ($jvm.Count -gt 0) {
    & $java @jvm -version 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Say "java does not accept $($jvm -join ' ')"
        exit 64
    }
}

Remove-Item -Recurse -Force classes -ErrorAction SilentlyContinue
& $javac -d classes (Join-Path $here 'ModelCheck.java') Model.java
if ($LASTEXITCODE -ne 0) { exit 66 }

# A run that stops early (exit 3 or 4) must not leave an older chart behind as if it were this run's.
if ($out) {
    foreach ($name in 'chart.mmd', 'chart.svg', 'report.md') {
        Remove-Item -Force (Join-Path $out $name) -ErrorAction SilentlyContinue
    }
}

& $java @jvm -cp classes ModelCheck @checker
$status = $LASTEXITCODE
if ($status -lt 0 -or $status -gt 128) {
    switch ($status) {
        137 { $why = 'the system ran out of memory and took it back: lower -Xmx or free memory, and run again' }
        143 { $why = 'it was stopped from outside: run again' }
        default { $why = 'it was stopped from outside, or the system ran out of memory: run again, with a lower -Xmx if memory was short' }
    }
    Say "java was killed (exit ${status}: $why), so no rule result counts"
}

if ($out -and (Test-Path (Join-Path $out 'chart.mmd'))) {
    $pele = Join-Path (Join-Path $cache $peleFolder) 'package'
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Say "no node, so no chart.svg; the Mermaid chart is in $out/chart.mmd"
    } else {
        if (-not (Test-Path (Join-Path $pele 'dist/pele.js')) -and $bash) {
            & $bash (Join-Path $here 'get-pele.sh') | Out-Null
        }
        if (-not (Test-Path (Join-Path $pele 'dist/pele.js'))) {
            Say "no Mermaid renderer: get-pele.sh needs bash (Git Bash; WSL bash is not used) for the first download; the Mermaid chart is in $out/chart.mmd"
        } else {
            & node (Join-Path $here 'render-svg.mjs') (Join-Path $out 'chart.mmd') $pele
            if ($LASTEXITCODE -ne 0) {
                Say "drawing chart.svg failed; the Mermaid chart is in $out/chart.mmd"
            }
        }
    }
}

exit $status
