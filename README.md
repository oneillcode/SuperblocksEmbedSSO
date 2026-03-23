# Superblocks Shell

Minimal React + Vite shell that embeds a Superblocks app. Users log in via Superblocks directly (Private embed mode).

## Setup

1. `npm install`
2. Set `VITE_SUPERBLOCKS_APP_ID` in `.env` to your Superblocks application ID
3. `npm run dev`

Users must have `apps:view` permission in your Superblocks organization to access the embedded app. Manage access via Organization Settings > Groups.
