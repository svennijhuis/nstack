#!/usr/bin/env bash
# Downloads a pinned Eclipse Temurin JDK 21 into a cache folder outside any repo,
# checks it against the sha256 written below, and prints its bin folder.
# Usage: PATH="$(bash get-jdk.sh):$PATH"
# Installs nothing system-wide; delete the cache folder to remove it.
set -euo pipefail

version=21.0.11_10
tag="jdk-21.0.11%2B10"
cache="${CHECK_STATE_FLOW_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/check-state-flow}"
# A Windows path (D:\a\cache, from PowerShell) becomes a POSIX one, so every tool below reads it the same way.
if command -v cygpath >/dev/null 2>&1; then
    cache="$(cygpath -u "$cache")"
fi
home="$cache/temurin-$version"

case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=mac ;;
    MINGW* | MSYS* | CYGWIN*) os=windows ;;
    *) echo "get-jdk: unsupported system $(uname -s)" >&2; exit 1 ;;
esac
case "$(uname -m)" in
    x86_64 | amd64) arch=x64 ;;
    arm64 | aarch64) arch=aarch64 ;;
    *) echo "get-jdk: unsupported machine $(uname -m)" >&2; exit 1 ;;
esac

case "${arch}_$os" in
    x64_linux) sum=4b2220e232a97997b436ca6ab15cbf70171ecff52958a46159dfa5a8c44ca4de ;;
    aarch64_linux) sum=8d498ec88e1c1989fab95c6784240ab92d011e29c54d20a3f9c324b13476f9ad ;;
    x64_mac) sum=34180eb03e6d207c388cce3da668f6cc7cd7508c185c24782fadac2c9c0e66f9 ;;
    aarch64_mac) sum=6ebcf221c9b41507b14c098e93c6ead6440b8d9bd154f8ec666c4c73abbdb201 ;;
    x64_windows) sum=d3625e7cadf23787ea540229544b6e2ab494b3b54da1801879e583e1dfee0a64 ;;
    *) echo "get-jdk: no JDK pinned for ${arch}_$os" >&2; exit 1 ;;
esac

find_bin() {
    local javac
    javac="$(find "$home" -path '*/bin/javac' -o -path '*/bin/javac.exe' 2>/dev/null | head -n 1)"
    [ -n "$javac" ] && dirname "$javac"
}

if bin="$(find_bin)" && [ -n "$bin" ]; then
    echo "$bin"
    exit 0
fi

if [ "$os" = windows ]; then ext=zip; else ext=tar.gz; fi
file="OpenJDK21U-jdk_${arch}_${os}_hotspot_$version.$ext"
url="https://github.com/adoptium/temurin21-binaries/releases/download/$tag/$file"

mkdir -p "$cache"
work="$(mktemp -d "$cache/download.XXXXXX")"
trap 'rm -rf "$work"' EXIT

echo "get-jdk: downloading $file (about 200 MB)" >&2
curl -fsSL --retry 3 -o "$work/$file" "$url"

if command -v sha256sum >/dev/null; then
    got="$(sha256sum < "$work/$file" | cut -d ' ' -f 1)"
else
    got="$(shasum -a 256 < "$work/$file" | cut -d ' ' -f 1)"
fi
if [ "$got" != "$sum" ]; then
    echo "get-jdk: checksum mismatch for $file, not using it" >&2
    exit 1
fi

mkdir -p "$work/unpacked"
if [ "$ext" = zip ]; then
    if command -v unzip >/dev/null; then
        unzip -q "$work/$file" -d "$work/unpacked"
    elif command -v powershell.exe >/dev/null; then
        # Git Bash on Windows has no unzip by default; Windows PowerShell can unpack a zip.
        # .NET directly, not Expand-Archive: started from PowerShell 7, powershell.exe loads 7's Archive module and fails.
        powershell.exe -NoProfile -NonInteractive -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('$(cygpath -w "$work/$file")', '$(cygpath -w "$work/unpacked")')"
    else
        echo "get-jdk: no unzip and no powershell.exe to unpack $file" >&2
        exit 1
    fi
else
    tar -xzf "$work/$file" -C "$work/unpacked"
fi
rm -rf "$home"
mv "$work/unpacked" "$home"

bin="$(find_bin)"
"$bin/javac" -version >&2
echo "$bin"
