/**
 * config.ts (web)
 *
 * ⚠️  Update BACKEND_IP to match your computer's LAN IP.
 * The backend server prints this when it starts.
 */
export const BACKEND_IP =
  typeof window !== 'undefined'
    ? window.location.hostname // If opened via LAN IP, auto-use that host
    : '192.168.1.246';         // fallback for SSR

export const BACKEND_PORT = 4000;
export const BACKEND_WS_URL = `ws://${BACKEND_IP}:${BACKEND_PORT}`;
