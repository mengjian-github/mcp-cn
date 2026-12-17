#!/bin/bash
set -eu

# The shared preview and the merged production version are managed by Shipsite.
# Never publish both environments from an unversioned local checkout.
echo "Direct Worker deployment is disabled. Shipsite manages candidate previews and deploys the merge." >&2
echo "Run the offline routing checks with: node --test packages/web/cloudflare-workers/api-cache.test.mjs" >&2
exit 1
