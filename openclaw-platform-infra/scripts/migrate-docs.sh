#!/usr/bin/env bash
# Copy only the approved project files from a workspace folder into ./propler-docs.
set -euo pipefail
src="${1:?usage: migrate-docs.sh /path/to/workspace}"
out="${2:-propler-docs}"
mkdir -p "$out/brand"
for f in brand-brief.md logo-600-1.png header-ref-1.png; do cp "$src/propler-brand/$f" "$out/brand/"; done
for d in marketing seo briefs sa-business sa-marketing; do
  rsync -a --no-links --exclude 'hi-1.png' --exclude 'propler-branding.pdf' --exclude '*.env' \
    --exclude '*.tfstate*' --exclude '*.csv' --exclude node_modules --exclude .git "$src/$d/" "$out/$d/"
done
cp "$src/propler-claude-handoff.md" "$out/"
echo "Review $out before copying it anywhere."
