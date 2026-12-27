# Web deployment

Build the web workspace with `pnpm build:worker` from the repository root. The root configuration points to the OpenNext entry and the assets built with it.

For local checks run `pnpm worker:config local`. Use the generated `wrangler.bound.jsonc` for Wrangler commands. For a preview, provide the verified directory ID in `MCP_DIRECTORY_D1_ID` and the distinct test ID in `MCP_PREVIEW_D1_ID`, then run `pnpm worker:config preview`. For a release, verify the live directory and run `pnpm worker:config production` with its ID. The generated configuration stays outside Git.

Check the homepage, search, detail, tools, playground, and sitemap on the exact candidate. Keep the existing variables and secrets. Stop if the live version, bindings, repository head, or target changed during verification.

The old proxy in this directory only handled API traffic and its upstream has retired. It has no web assets or service directory. Its configuration is retained here as a historical example only.
