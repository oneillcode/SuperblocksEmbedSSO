# Setting up Microsoft Entra ID (Azure AD) SSO

This guide walks through configuring Microsoft Entra ID as the identity provider for the Superblocks embed shell.

## Prerequisites

- Access to the [Azure Portal](https://portal.azure.com) with permission to create app registrations
- A Superblocks organization with admin access to create embed tokens

## 1. Register an app in Entra ID

1. Go to the [Azure Portal](https://portal.azure.com)
2. Search for **Microsoft Entra ID** in the top search bar
3. In the left sidebar, click **App registrations**
4. Click **+ New registration**
5. Fill in:
   - **Name**: e.g. "Superblocks Shell"
   - **Supported account types**: choose based on your needs (single tenant for internal apps, multi-tenant for external)
   - **Redirect URI**: select **Single-page application (SPA)** and enter `http://localhost:5174` for local dev
6. Click **Register**

## 2. Get your Entra IDs

On the app registration **Overview** page, copy these two values:

| Value | Location | `.env` variable |
|-------|----------|-----------------|
| **Application (client) ID** | Overview page, top section | `VITE_ENTRA_CLIENT_ID` |
| **Directory (tenant) ID** | Overview page, top section | `VITE_ENTRA_TENANT_ID` |

## 3. Add redirect URIs

1. In the left sidebar, click **Authentication**
2. Under **Single-page application** redirect URIs, add:
   - `http://localhost:5174` (local development)
   - Your production domain, e.g. `https://your-app.example.com` (when deploying)
3. Click **Save**

> **Important**: The redirect URI must be registered as a **Single-page application** platform, not "Web". The SPA platform uses PKCE auth which doesn't require a client secret.

## 4. Create a Superblocks embed token

1. Log into [Superblocks](https://app.superblocks.com)
2. Click your avatar (top-left) → **Organization Settings**
3. In the left sidebar, click **Access Tokens**
4. Click **+ Create token**
5. Give it a name, set an expiration, and select **Embed** as the token type
6. Click **Create**
7. **Copy the token immediately** — it's only shown once

This goes in `VITE_SUPERBLOCKS_EMBED_TOKEN`.

## 5. Get your Superblocks app ID

1. In Superblocks, open the app you want to embed
2. The app ID is in the URL: `https://app.superblocks.com/applications/<APP_ID>/...`
3. Copy the ID

This goes in `VITE_SUPERBLOCKS_APP_ID`.

## 6. Configure .env

Create a `.env` file in the project root:

```
# Microsoft Entra ID (Azure AD)
VITE_ENTRA_CLIENT_ID=your-client-id-here
VITE_ENTRA_TENANT_ID=your-tenant-id-here
VITE_ENTRA_REDIRECT_URI=http://localhost:5174

# Superblocks Embed
VITE_SUPERBLOCKS_APP_ID=your-superblocks-app-id
VITE_SUPERBLOCKS_EMBED_TOKEN=your-embed-token-here
# Set to "true" to load the deployed app instead of the preview version
VITE_SUPERBLOCKS_USE_PRODUCTION_URL=
```

## 7. Manage user access in Superblocks

Users who log in via Entra are identified by their email address in Superblocks. To control what they can access:

1. In Superblocks, go to **Organization Settings** → **Groups**
2. Create or select a group
3. On the **Permissions** tab, enable **View** access for the app(s) you want users to see
4. Users are automatically associated with groups based on their Superblocks org membership

No `groupIds` are hardcoded in the shell — access is managed entirely through Superblocks group settings.

## 8. Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5174`. You'll be redirected to Microsoft login, then back to the app with the Superblocks embed loaded.

## How it works

1. User visits the shell → MSAL redirects to Microsoft Entra login
2. User authenticates with their Microsoft account
3. MSAL receives the user's identity (email, name) from the Entra token
4. The shell calls the Superblocks token API with the user's email/name to get a session token
5. The session token is passed to the `<SuperblocksEmbed>` component
6. The embedded app loads with the user's identity and permissions

## Production deployment

When deploying to production:

1. Add your production URL as a redirect URI in Entra (Authentication → + Add URI)
2. Update `VITE_ENTRA_REDIRECT_URI` to your production URL
3. Set `VITE_SUPERBLOCKS_USE_PRODUCTION_URL=true` to use the deployed app URL
4. Make sure the app is deployed (not just committed) in Superblocks

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Invalid organization API key" | Your `VITE_SUPERBLOCKS_EMBED_TOKEN` is expired or wrong. Create a new one in Superblocks. |
| Redirect loop after clearing session | Open in an incognito window, or close and reopen the browser tab (MSAL uses sessionStorage). |
| "Application not found" in embed | Check `VITE_SUPERBLOCKS_APP_ID` is correct and the app is deployed in Superblocks. |
| AADSTS50011 redirect URI error | The redirect URI in `.env` doesn't match what's registered in Entra. Must be an exact match. |
| Login works but embed shows nothing | Ensure the user's email has `apps:view` permission in Superblocks (via group membership). |
