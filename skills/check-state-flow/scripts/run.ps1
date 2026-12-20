# Compiles Model.java in the current folder with the checker, runs it, and draws the SVG chart:
# the PowerShell twin of run.sh, for Windows without going through Git Bash paths.
# Usage, from the scratch folder that holds Model.java:
#   & /path/to/check-state-flow/scripts/run.ps1 [-Dname=value ...] [-Xmx...] [--out chart] [checker options]
# PowerShell splits an argument at a colon or a dot ('-XX:+UseSerialGC', '-Dlimit.max=3'); the script puts the
# pieces back together, and with pwsh -File it reads each argument whole from the command line.
# Arguments starting with -D or -X go to java (sizes, -Dbreak, memory); the rest go to the checker.
# Uses javac and java from PATH when they are 17 or newer, else the JDK get-jdk.sh caches (only a first
# download needs bash, such as Git Bash). Exit codes: the checker's 0 to 4; 64 for a usage error,
# 65 when no JDK can be found or downloaded, 66 when Model.java does not compile. A chart that cannot be
# drawn as SVG is said on stderr and does not change the exit code.
# Continue, not Stop: Windows PowerShell 5.1 turns any stderr line of a native command (javac, java) into a
# terminating error under Stop. Every failure this script expects is checked and exits with its own code.
$ErrorActionPreference = 'Continue'
$here = $PSScriptRoot
$cache = if ($env:CHECK_STATE_FLOW_CACHE) { $env:CHECK_STATE_FLOW_CACHE }
    elseif ($env:XDG_CACHE_HOME) { Join-Path $env:XDG_CACHE_HOME 'check-state-flow' }
    else { Join-Path $HOME '.cache/check-state-flow' }
# get-jdk.sh and get-pele.sh, run through bash, must fill the same folder this script looks in.
$env:CHECK_STATE_FLOW_CACHE = $cache

function Say([string] $line) { [Console]::Error.WriteLine("run: $line") }

# Runs a program with each argument passed whole. pwsh on Linux and macOS expands a wildcard in an argument held in a
# variable or splatted ('c[1]' becomes 'c1' when that folder exists), but not in a quoted string, so the call is
# written with every argument quoted.
function Invoke-Program([string] $program, [string[]] $list) {
    $quoted = for ($index = 0; $index -lt $list.Count; $index++) { '"$($list[' + $index + '])"' }
    & ([scriptblock]::Create('param($program, $list) & $program ' + ($quoted -join ' '))) $program $list
}

# The pinned versions live in get-jdk.sh and get-pele.sh only, so the cache folders found here follow them.
function Get-PinnedVersion([string] $script) {
    $line = Get-Content -LiteralPath (Join-Path $here $script) | Where-Object { $_ -match '^version=(\S+)$' } | Select-Object -First 1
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
                if (Test-Path -LiteralPath $candidate) { return $candidate }
            }
        }
    }
    return $null
}
$bash = Find-Bash

if (-not (Test-Path -LiteralPath 'Model.java' -PathType Leaf)) {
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
    $found = Get-ChildItem -LiteralPath (Join-Path $cache $jdkFolder) -Recurse -File -ErrorAction SilentlyContinue |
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
    $javac = (Get-ChildItem -LiteralPath $bin | Where-Object { $_.Name -in 'javac', 'javac.exe' } | Select-Object -First 1).FullName
}
$jdkBin = Split-Path $javac
$java = (Get-ChildItem -LiteralPath $jdkBin | Where-Object { $_.Name -in 'java', 'java.exe' } | Select-Object -First 1).FullName

# pwsh -File splits '-XX:+UseSerialGC' into '-XX' and '+UseSerialGC' and drops the colon; the process command line
# still holds each argument whole, after this script's path.
$given = @($args | ForEach-Object { "$_" })
if (-not $MyInvocation.Line) {
    $line = [Environment]::GetCommandLineArgs()
    for ($index = 0; $index -lt $line.Count; $index++) {
        try { $full = [System.IO.Path]::GetFullPath($line[$index]) } catch { continue }
        if ($full -eq $PSCommandPath) {
            $given = @($line | Select-Object -Skip ($index + 1))
            break
        }
    }
}
# Called with & or -Command, PowerShell splits '-XX:+UseSerialGC' into '-XX:' and '+UseSerialGC', '-Dpath=C:\x' into
# '-Dpath=C:' and '\x', and '-Dlimit.max=3' into '-Dlimit' and '.max=3': join each such pair again.
$arguments = @()
for ($index = 0; $index -lt $given.Count; $index++) {
    $argument = $given[$index]
    while ($index + 1 -lt $given.Count -and $argument -cmatch '^-[DX]' -and
           ($argument.EndsWith(':') -or ($argument -cmatch '^-D[^=]*$' -and $given[$index + 1].StartsWith('.')))) {
        $argument += $given[++$index]
    }
    $arguments += $argument
}

$jvm = @()
$checker = @()
$out = ''
for ($index = 0; $index -lt $arguments.Count; $index++) {
    $argument = $arguments[$index]
    if ($argument -clike '-D*' -or $argument -clike '-X*') {
        $jvm += $argument
    } elseif ($argument -ceq '--out') {
        if ($index + 1 -ge $arguments.Count -or $arguments[$index + 1] -like '-*' -or $arguments[$index + 1] -eq '') {
            Say '--out needs a folder'
            exit 64
        }
        $out = $arguments[++$index]
        $checker += '--out', $out
    } elseif ($argument -clike '--out=*') {
        Say "write --out <folder>, not $argument"
        exit 64
    } else {
        $checker += $argument
    }
}

Remove-Item -LiteralPath classes -Recurse -Force -ErrorAction SilentlyContinue
& $javac -d classes (Join-Path $here 'ModelCheck.java') Model.java
if ($LASTEXITCODE -ne 0) { exit 66 }

# A -X or -D flag java rejects makes java exit 1, the code for a broken rule, and a flag such as -X or
# -Xinternalversion makes java print and exit 0 without running the checker: both are usage errors. The checker
# answers an unknown option with exit 64 and "unknown option", so that answer shows java runs it with these flags.
if ($jvm.Count -gt 0) {
    $probe = Invoke-Program $java ($jvm + @('-cp', 'classes', 'ModelCheck', '--run-probe')) 2>&1 | ForEach-Object { "$_" }
    if ($LASTEXITCODE -ne 64 -or -not ($probe -match 'unknown option: --run-probe')) {
        Say "java does not run the checker with $($jvm -join ' ')"
        exit 64
    }
}

# A run that stops early (exit 3 or 4) must not leave an older chart behind as if it were this run's.
if ($out) {
    foreach ($name in 'chart.mmd', 'chart.svg', 'report.md') {
        Remove-Item -LiteralPath (Join-Path $out $name) -Force -ErrorAction SilentlyContinue
    }
}

# Ctrl+C stops this script as well as java, so the lines after the call would never run and the caller would
# read the exit code of whatever ran last: say it here and exit 130, as bash does.
$status = $null
try {
    Invoke-Program $java ($jvm + @('-cp', 'classes', 'ModelCheck') + $checker)
    $status = $LASTEXITCODE
} finally {
    if ($null -eq $status) {
        Say 'stopped by Ctrl+C, so no rule result counts'
        exit 130
    }
}
if ($status -lt 0 -or $status -gt 128) {
    switch ($status) {
        137 { $why = 'the system ran out of memory and took it back: lower -Xmx or free memory, and run again' }
        143 { $why = 'it was stopped from outside: run again' }
        default { $why = 'it was stopped from outside, or the system ran out of memory: run again, with a lower -Xmx if memory was short' }
    }
    Say "java was killed (exit ${status}: $why), so no rule result counts"
} elseif ($out -and $status -le 2 -and -not (Test-Path -LiteralPath (Join-Path $out 'report.md'))) {
    # The checker writes report.md whenever it finishes with 0, 1 or 2. Without it, java was stopped from outside
    # (taskkill /F on Windows exits 1, as a broken rule does).
    Say "java stopped before it finished (exit ${status}, and no report.md): it was stopped from outside, so no rule result counts; run again"
    $status = 143
}

if ($out -and (Test-Path -LiteralPath (Join-Path $out 'chart.mmd'))) {
    $pele = Join-Path (Join-Path $cache $peleFolder) 'package'
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Say "no node, so no chart.svg; the Mermaid chart is in $out/chart.mmd"
    } else {
        if (-not (Test-Path -LiteralPath (Join-Path $pele 'dist/pele.js')) -and $bash) {
            & $bash (Join-Path $here 'get-pele.sh') | Out-Null
        }
        if (-not (Test-Path -LiteralPath (Join-Path $pele 'dist/pele.js'))) {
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
