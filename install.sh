#!/bin/sh
# Installs Wilds on a Mac or Linux, or updates it.
#
#   curl -fsSL https://raw.githubusercontent.com/nuance-dev/wilds/main/install.sh | sh
#
# It downloads one file from this repository's releases, checks it, and puts everything in
# ~/.wilds, plus an icon to open it with. No admin password, no change to your shell or your
# agent apps. To take it all away again: ~/.wilds/bin/wilds uninstall
#
#   --no-open          don't open it at the end
#   WILDS_VERSION=v1   a certain version instead of the newest
set -eu

main() {
  open=yes
  for word in "$@"; do [ "$word" = "--no-open" ] && open=no; done
  stop() { printf '%s\n' "$*" >&2; exit 1; }

  case "$(uname -s)" in
    Darwin) system=mac ;;
    Linux) system=linux ;;
    *) stop "This installer is for Mac and Linux. On Windows use install.ps1." ;;
  esac
  case "$(uname -m)" in
    arm64 | aarch64) chip=arm64 ;;
    x86_64 | amd64) chip=x64 ;;
    *) stop "Wilds has no build for this processor yet." ;;
  esac
  # An Intel terminal on an Apple chip still gets the Apple build.
  if [ "$system" = mac ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || true)" = 1 ]; then chip=arm64; fi

  home="${WILDS_HOME:-$HOME/.wilds}"
  file="wilds-$system-$chip.tar.gz"
  releases="https://github.com/nuance-dev/wilds/releases"
  if [ -n "${WILDS_FROM:-}" ]; then from="$WILDS_FROM"
  elif [ -n "${WILDS_VERSION:-}" ]; then from="$releases/download/$WILDS_VERSION"
  else from="$releases/latest/download"; fi

  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
  get() {
    case "$from" in
      http*) if command -v curl >/dev/null 2>&1; then curl -fL --retry 3 --progress-bar -o "$work/$1" "$from/$1"; else wget -qO "$work/$1" "$from/$1"; fi ;;
      *) cp "$from/$1" "$work/$1" ;;
    esac
  }
  echo "Getting Wilds"
  get "$file" || stop "The download did not work. Try again in a moment."
  get "$file.sha256" || stop "The download did not work. Try again in a moment."
  if command -v sha256sum >/dev/null 2>&1; then sum="$(sha256sum "$work/$file")"; else sum="$(shasum -a 256 "$work/$file")"; fi
  [ "${sum%% *}" = "$(cut -d ' ' -f 1 "$work/$file.sha256")" ] || stop "The download is damaged, so nothing was installed."

  mkdir -p "$home"
  chmod 700 "$home"
  rm -rf "$home/app.new"
  mkdir "$home/app.new"
  tar -xzf "$work/$file" -C "$home/app.new" --strip-components 1
  "$home/app.new/wilds" --version >/dev/null || { rm -rf "$home/app.new"; stop "Wilds can't run on this system."; }

  if [ -x "$home/app/wilds" ]; then "$home/app/wilds" quit >/dev/null 2>&1 || true; fi
  rm -rf "$home/app"
  mv "$home/app.new" "$home/app"
  "$home/app/wilds" icons
  case "$home" in "$HOME"/*) shown="~${home#"$HOME"}" ;; *) shown="$home" ;; esac
  echo "Installed. Open it from its icon, or with: $shown/bin/wilds"
  if [ "$open" = yes ]; then "$home/bin/wilds"; fi
}

main "$@"
