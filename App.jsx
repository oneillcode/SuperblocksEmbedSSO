import { useRef, useCallback, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import { SuperblocksEmbed } from "@superblocksteam/embed-react";
import { loginRequest } from "./auth.js";

const SB_REGION = import.meta.env.VITE_SUPERBLOCKS_REGION || "app";
const SB_TOKEN_API = `https://${SB_REGION}.superblocks.com/api/v1/public/token`;
const EMBED_BASE = `https://${SB_REGION}.superblocks.com/code-mode/embed/applications`;
const EMBED_PREVIEW_PREFIX = `${EMBED_BASE}/preview`;

function getEmbedUrl() {
  const appId = import.meta.env.VITE_SUPERBLOCKS_APP_ID;
  if (!appId) return null;

  const useProduction =
    import.meta.env.VITE_SUPERBLOCKS_USE_PRODUCTION_URL === "true";
  return useProduction
    ? `${EMBED_BASE}/${appId}`
    : `${EMBED_PREVIEW_PREFIX}/${appId}`;
}

async function fetchSuperblocksToken(email, name) {
  const embedToken = import.meta.env.VITE_SUPERBLOCKS_EMBED_TOKEN;
  if (!embedToken) return null;

  const res = await fetch(SB_TOKEN_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${embedToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, name }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Superblocks token API returned ${res.status}: ${text}`);
  }
  const data = await res.json();
  return data.access_token ?? null;
}

export default function App() {
  const { instance, inProgress, accounts } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const navigate = useNavigate();
  const location = useLocation();
  const embedRef = useRef(null);

  const [sbToken, setSbToken] = useState(null);
  const [sbTokenError, setSbTokenError] = useState(null);
  const [embedReady, setEmbedReady] = useState(false);

  // Trigger Entra login if not authenticated
  useEffect(() => {
    if (!isAuthenticated && inProgress === InteractionStatus.None) {
      instance.loginRedirect(loginRequest).catch((err) => {
        console.error("Entra login failed:", err);
      });
    }
  }, [isAuthenticated, inProgress, instance]);

  // Once authenticated, fetch Superblocks session token
  useEffect(() => {
    if (!isAuthenticated || accounts.length === 0) return;
    if (sbToken) return;

    const account = accounts[0];
    const email = account.username;
    const name = account.name || email;

    fetchSuperblocksToken(email, name)
      .then((token) => {
        if (token) setSbToken(token);
        else setSbTokenError("No token returned from Superblocks");
      })
      .catch((err) => {
        console.error("Superblocks token fetch failed:", err);
        setSbTokenError(err.message);
      });
  }, [isAuthenticated, accounts, sbToken]);

  const handleNavigation = useCallback(
    (event) => {
      if (event?.path) navigate(event.path);
    },
    [navigate],
  );

  useEffect(() => {
    if (!embedReady || !embedRef.current) return;
    if (typeof embedRef.current.navigateTo !== "function") return;
    const path = location.pathname + location.search + location.hash;
    embedRef.current.navigateTo(path);
  }, [location, embedReady]);

  const handleAppLoaded = useCallback(() => setEmbedReady(true), []);

  const embedUrl = getEmbedUrl();

  if (!embedUrl) {
    return (
      <CenteredMessage>
        Set VITE_SUPERBLOCKS_APP_ID in .env to get started.
      </CenteredMessage>
    );
  }

  if (!isAuthenticated || inProgress !== InteractionStatus.None) {
    return <CenteredMessage>Signing in...</CenteredMessage>;
  }

  if (sbTokenError) {
    return (
      <CenteredMessage>
        <p style={{ fontWeight: 600, marginBottom: 8 }}>
          Failed to load application
        </p>
        <p style={{ fontSize: 13, color: "#666" }}>{sbTokenError}</p>
      </CenteredMessage>
    );
  }

  if (!sbToken) {
    return <CenteredMessage>Loading...</CenteredMessage>;
  }

  return (
    <SuperblocksEmbed
      ref={embedRef}
      src={embedUrl}
      token={sbToken}
      onNavigation={handleNavigation}
      onAppLoaded={handleAppLoaded}
      style={{ width: "100vw", height: "100vh", border: "none" }}
    />
  );
}

function CenteredMessage({ children }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        color: "#999",
        fontSize: 14,
        textAlign: "center",
        padding: 24,
      }}
    >
      {children}
    </div>
  );
}
