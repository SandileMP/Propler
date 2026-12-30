#!/usr/bin/env bash
# Run once inside the hq container (ECS Exec), after Google Ads access is connected.
set -euo pipefail
haiku=amazon-bedrock/global.anthropic.claude-haiku-5-5
openclaw cron add --name "Daily Google Ads check" --agent marketing --session isolated \
  --announce --channel telegram --account marketing --to "${TELEGRAM_GROUP_ID:?set TELEGRAM_GROUP_ID}" \
  --cron "30 8 * * *" --tz "${ADS_TZ:-Europe/Rome}" --model "$haiku" \
  --message "Run daily check on Google Ads account 506-136-5129, campaign search_reg_jan27 (24676772579). Check policy status (GOVERNMENT_DOCUMENTS_AND_OFFICIAL_SERVICES), add clearly irrelevant search terms as phrase negatives to list 12411006808 or ad groups, report spend and conversions (excluding the Dec 28 test lead), and flag, never pause, any keyword >R100 without a registration start or campaign >R500 without a purchase. Never change bids, budgets, or campaign status. Reply with the summary."
