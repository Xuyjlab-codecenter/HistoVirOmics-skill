#!/usr/bin/env bash
set -euo pipefail
REPO="${HISTOVIRIOMICS_REPO:-Xuyjlab-codecenter/HistoVirOmics-skill}"
NAME="${HISTOVIRIOMICS_PLUGIN:-histoviriomics}"
REF="${HISTOVIRIOMICS_REF:-}"
DRY=0
for a in "$@"; do case "$a" in --dry-run) DRY=1;; --ref=*) REF="${a#*=}";; esac; done
command -v claude >/dev/null || { echo "claude not on PATH" >&2; exit 3; }
src="$REPO"; [ -n "$REF" ] && src="$REPO#$REF"
if [ "$DRY" = 1 ]; then
  printf 'claude plugin marketplace add %s\n' "$src"
  printf 'claude plugin install %s@%s\n' "$NAME" "$NAME"
  exit 0
fi
claude plugin marketplace add "$src"
claude plugin install "$NAME@$NAME" --scope user
claude plugin details "$NAME" >/dev/null
echo "Installed $NAME@$NAME. Run /$NAME:run"
