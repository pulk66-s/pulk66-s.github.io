#!/usr/bin/env bash
# List the links a visitor cannot open yet (private repositories answer 404).
cd "$(dirname "$0")"
grep -ohE 'https://(github\.com|skalable)[^"]+' index.html projets.html | sort -u | while read -r u; do
  c=$(curl -s -o /dev/null -L -m 15 -w '%{http_code}' "$u"); [ "$c" = 200 ] || echo "$c $u"
done
