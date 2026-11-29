#!/bin/bash
# Removes the last EF Core migration (and rewinds the model snapshot).
#
# Usage (from the solution root, in Git Bash):
#   ./scripts/remove-migration.sh          # remove the last migration
#   ./scripts/remove-migration.sh --force  # also revert it in the DB if it was applied
#
# Only the most recent migration can be removed. Run it again to remove the one before.

set -e
cd "$(dirname "$0")/.."

dotnet ef migrations remove \
  --project Ecomm.Infrastructure \
  --startup-project Ecomm.API \
  "$@"