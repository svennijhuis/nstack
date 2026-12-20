#!/usr/bin/env bash
# Compiles Model.java in the current folder with the checker, runs it, and draws the SVG chart:
# one command for step 3 of Full, every rerun, and the regenerate command in notes.md.
# Exit codes: the checker's 0 to 4; 64 for a usage error (no Model.java, a bad option or java flag), 65 when no JDK
# can be found or downloaded, 66 when Model.java does not compile.
# Usage, from the scratch folder that holds Model.java:
#   bash /path/to/check-state-flow/scripts/run.sh [-Dname=value ...] [-Xmx...] [--out chart] [checker options]
# Arguments starting with -D or -X go to java (sizes, -Dbreak, memory); the rest go to the checker.
# Uses javac and java from PATH when they are 17 or newer, else the JDK get-jdk.sh caches (it downloads
# one only when none is cached yet). Exits with the checker's exit code; a chart that cannot be drawn
# as SVG is said on stderr and does not change it.
set -uo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ ! -f Model.java ]; then
    echo "run: no Model.java in $(pwd); run this from the scratch folder" >&2
    exit 64
fi

# A path Windows programs (java, node) can open, on Git Bash, MSYS, or Cygwin; unchanged elsewhere.
native() {
    if command -v cygpath >/dev/null 2>&1; then
        cygpath -w "$1"
    else
        echo "$1"
    fi
}

java_major() {
    "$1" -version 2>&1 | grep -v '^Picked up' | head -n 1 | sed -E 's/^javac ([0-9]+).*/\1/'
}

major=""
if command -v javac >/dev/null; then
    major="$(java_major javac)"
fi
if ! [[ "$major" =~ ^[0-9]+$ ]] || [ "$major" -lt 17 ]; then
    if ! bin="$(bash "$here/get-jdk.sh")"; then
        echo "run: no JDK 17 or newer, and get-jdk.sh failed" >&2
        exit 65
    fi
    PATH="$bin:$PATH"
    echo "run: using the JDK in $bin" >&2
fi

jvm=()
checker=()
out=""
while [ $# -gt 0 ]; do
    case "$1" in
        -D* | -X*) jvm+=("$1") ;;
        --out)
            if [ $# -lt 2 ] || [ -z "$2" ] || [[ "$2" == -* ]]; then
                echo "run: --out needs a folder" >&2
                exit 64
            fi
            checker+=("$1" "$2"); out="$2"; shift ;;
        --out=*) echo "run: write --out <folder>, not $1" >&2; exit 64 ;;
        *) checker+=("$1") ;;
    esac
    shift
done

# java from the same JDK as javac, so an older java earlier on PATH is not used.
jdk_bin="$(dirname "$(command -v javac)")"

rm -rf classes
"$jdk_bin/javac" -d classes "$(native "$here/ModelCheck.java")" Model.java || exit 66

# A -X or -D flag java rejects makes java exit 1, the code for a broken rule, and a flag such as -X or
# -Xinternalversion makes java print and exit 0 without running the checker: both are usage errors. The checker
# answers an unknown option with exit 64 and "unknown option", so that answer shows java runs it with these flags.
if [ ${#jvm[@]} -gt 0 ]; then
    probe="$("$jdk_bin/java" "${jvm[@]}" -cp classes ModelCheck --run-probe 2>&1)"
    if [ $? -ne 64 ] || [[ "$probe" != *"unknown option: --run-probe"* ]]; then
        echo "run: java does not run the checker with ${jvm[*]}" >&2
        exit 64
    fi
fi

# A run that stops early (exit 3 or 4) must not leave an older chart behind as if it were this run's.
if [ -n "$out" ]; then
    rm -f "$out/chart.mmd" "$out/chart.svg" "$out/report.md"
fi

"$jdk_bin/java" ${jvm[@]+"${jvm[@]}"} -cp classes ModelCheck ${checker[@]+"${checker[@]}"}
status=$?
if [ "$status" -gt 128 ]; then
    case "$status" in
        137) why="the system ran out of memory and took it back: lower -Xmx or free memory, and run again" ;;
        143) why="it was stopped from outside: run again" ;;
        *) why="signal $((status - 128)): run again" ;;
    esac
    echo "run: java was killed (exit $status: $why), so no rule result counts" >&2
elif [ -n "$out" ] && [ "$status" -le 2 ] && [ ! -f "$out/report.md" ]; then
    # The checker writes report.md whenever it finishes with 0, 1 or 2. Without it, java was stopped from outside
    # (taskkill /F on Windows exits 1, as a broken rule does).
    echo "run: java stopped before it finished (exit $status, and no report.md): it was stopped from outside, so no rule result counts; run again" >&2
    status=143
fi

if [ -n "$out" ] && [ -f "$out/chart.mmd" ]; then
    rm -f "$out/chart.svg"
    if ! command -v node >/dev/null; then
        echo "run: no node, so no chart.svg; the Mermaid chart is in $out/chart.mmd" >&2
    elif ! pele="$(bash "$here/get-pele.sh")" || ! node "$(native "$here/render-svg.mjs")" "$(native "$out/chart.mmd")" "$pele"; then
        echo "run: drawing chart.svg failed; the Mermaid chart is in $out/chart.mmd" >&2
    fi
fi

exit $status
