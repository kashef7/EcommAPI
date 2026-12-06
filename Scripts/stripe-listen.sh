#!/bin/bash
# Forwards Stripe test events to the local API so paid orders get confirmed.
#
# Usage (from the solution root, in Git Bash):
#   ./scripts/stripe-listen.sh          # API on port 5126
#   ./scripts/stripe-listen.sh 7001     # API on another port
#
# Keep this terminal open while you test payments.
# Run the API and the frontend in other terminals.

set -e
cd "$(dirname "$0")/.."

PORT="${1:-5126}"
ENDPOINT="http://localhost:$PORT/api/payments/stripe-events"
EVENTS="payment_intent.succeeded,payment_intent.canceled,payment_intent.payment_failed"

if command -v stripe >/dev/null 2>&1; then
  STRIPE="stripe"
elif [ -x "$HOME/scoop/shims/stripe.exe" ]; then
  STRIPE="$HOME/scoop/shims/stripe.exe"
else
  echo "Error: Stripe CLI not found."
  echo "Install it in PowerShell:"
  echo "  scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli.git"
  echo "  scoop install stripe"
  exit 1
fi

CLI_SECRET=$("$STRIPE" listen --print-secret 2>/dev/null | tr -d '\r' || true)
if [ -z "$CLI_SECRET" ]; then
  echo "Error: could not read the Stripe signing secret."
  echo "Log in first: $STRIPE login"
  exit 1
fi

ENV_SECRET=""
if [ -f .env ]; then
  ENV_SECRET=$(grep '^Stripe__WebhookSecret=' .env | head -n 1 | cut -d= -f2- | tr -d '\r' || true)
fi

if [ "$CLI_SECRET" != "$ENV_SECRET" ]; then
  echo "Warning: Stripe__WebhookSecret in .env does not match the CLI signing secret."
  echo "Webhook calls will fail with 400 until you copy the whsec_ value printed below into .env"
  echo "and restart the API."
  echo
fi

echo "Forwarding Stripe events to $ENDPOINT"
echo "Press Ctrl+C to stop."
echo

exec "$STRIPE" listen --events "$EVENTS" --forward-to "$ENDPOINT"