#!/usr/bin/env bash
# Downloads the pinned Mermaid renderer pele into a cache folder outside any repo,
# checks it against the sha256 written below, and prints the folder that holds it.
# Usage: node render-svg.mjs chart/chart.mmd "$(bash get-pele.sh)"
# Installs nothing system-wide; delete the cache folder to remove it.
set -euo pipefail

version=1.9.0
sum=d9dd5bc81e8d4d5747a2af07d54e2b8b9e897bff49cc4af7612d219c3d70ba33
cache="${CHECK_STATE_FLOW_CACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/check-state-flow}"
# A Windows path (D:\a\cache, from PowerShell) becomes a POSIX one, so every tool below reads it the same way.
if command -v cygpath >/dev/null 2>&1; then
    cache="$(cygpath -u "$cache")"
fi
home="$cache/pele-$version"

# Prints a folder node can open: on Windows (Git Bash, MSYS, Cygwin), a Windows path, since
# Windows node reads /c/Users/... as C:\c\Users\...
print_home() {
    if command -v cygpath >/dev/null 2>&1; then
        cygpath -w "$home/package"
    else
        echo "$home/package"
    fi
}

if [ -f "$home/package/dist/pele.js" ]; then
    print_home
    exit 0
fi

file="pele-$version.tgz"
url="https://registry.npmjs.org/pele/-/$file"

mkdir -p "$cache"
work="$(mktemp -d "$cache/download.XXXXXX")"
trap 'rm -rf "$work"' EXIT

echo "get-pele: downloading $file" >&2
curl -fsSL --retry 3 -o "$work/$file" "$url"

if command -v sha256sum >/dev/null; then
    got="$(sha256sum < "$work/$file" | cut -d ' ' -f 1)"
else
    got="$(shasum -a 256 < "$work/$file" | cut -d ' ' -f 1)"
fi
if [ "$got" != "$sum" ]; then
    echo "get-pele: checksum mismatch for $file, not using it" >&2
    exit 1
fi

mkdir -p "$work/unpacked"
tar -xzf "$work/$file" -C "$work/unpacked"
rm -rf "$home"
mv "$work/unpacked" "$home"
print_home
