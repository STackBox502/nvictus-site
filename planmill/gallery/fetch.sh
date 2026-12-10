#!/bin/bash
# usage: dl_gallery.sh ID PATH  -> raw/ID__basename
id="$1"; p="$2"; b=$(basename "$p" | sed 's/%20/_/g')
out="raw/${id}__${b}"
[ -s "$out" ] && exit 0
case "$p" in *.gif) url="https://assets.architecturaldesigns.com/plan_assets/$p";;
  *) url="https://assets.architecturaldesigns.com/cdn-cgi/image/width=1600,quality=80,format=jpeg/plan_assets/$p";; esac
code=$(curl -s -m 60 -o "$out" -w '%{http_code}' "$url")
[ "$code" = 200 ] || { echo "FAIL $code $id $p"; rm -f "$out"; }
