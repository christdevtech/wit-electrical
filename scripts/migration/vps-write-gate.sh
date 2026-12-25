#!/bin/sh
set -eu

site=/opt/reverse-proxy/sites/witelectrical.com.caddy
backup=/opt/wit-electrical/cloudflare-cutover.vps.caddy
proxy=shared-proxy-caddy-1
marker=wit_electrical_cutover_writes

reload_proxy() {
  docker exec "$proxy" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
  docker exec "$proxy" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
}

case "${1:-status}" in
  status)
    if grep -q "$marker" "$site"; then
      printf '%s\n' 'VPS writes paused'
    else
      printf '%s\n' 'VPS writes enabled'
    fi
    ;;
  close)
    if grep -q "$marker" "$site"; then
      test -s "$backup"
      exit 0
    fi
    test "$(grep -c 'reverse_proxy wit-electrical-app:3000' "$site")" -eq 1
    if test -e "$backup"; then
      cmp -s "$site" "$backup"
    else
      install -m 0600 "$site" "$backup"
    fi
    temp=$(mktemp /opt/reverse-proxy/sites/.witelectrical-cutover.XXXXXX)
    trap 'rm -f "$temp"' EXIT
    awk -v marker="$marker" '
      /reverse_proxy wit-electrical-app:3000/ {
        print "  @" marker " not method GET HEAD OPTIONS"
        print "  respond @" marker " \"Publishing and submissions will resume shortly.\" 503"
        print "  @wit_electrical_cutover_jobs path /api/payload-jobs/run /api/payload-jobs/handle-schedules"
        print "  respond @wit_electrical_cutover_jobs 503"
        print ""
      }
      { print }
    ' "$backup" > "$temp"
    chmod --reference="$site" "$temp"
    mv "$temp" "$site"
    if ! reload_proxy; then
      cp "$backup" "$site"
      reload_proxy
      exit 1
    fi
    ;;
  open)
    grep -q "$marker" "$site"
    test -s "$backup"
    temp=$(mktemp /opt/reverse-proxy/sites/.witelectrical-cutover.XXXXXX)
    trap 'rm -f "$temp"' EXIT
    cp "$backup" "$temp"
    chmod --reference="$site" "$temp"
    cp "$temp" "$site"
    reload_proxy
    ;;
  *) printf '%s\n' 'Use status, close or open.' >&2; exit 2 ;;
esac
