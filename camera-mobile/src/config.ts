/**
 * config.ts
 *
 * ⚠️  IMPORTANT: Update BACKEND_IP to match your computer's LAN IP.
 * The backend server prints this IP when it starts:
 *   ║  WS    : ws://192.168.x.x:4000
 *
 * How to find your IP:
 *   macOS:   System Settings → Wi-Fi → Details → IP Address
 *   Windows: ipconfig → IPv4 Address
 *   Linux:   ip addr show
 */

// ── Use ONE of these two IPs depending on your setup ──────────────────────
// 🖥️  Android EMULATOR  → use 10.0.2.2 (emulator's alias for host Mac)
// 📱  Physical DEVICE   → use your Mac's LAN/hotspot IP (10.199.214.253)

export const BACKEND_IP = '192.168.1.246'; // ← Physical device IP
// export const BACKEND_IP = '10.0.2.2';   // ← Emulator only

export const BACKEND_PORT = 4000;
export const BACKEND_WS_URL = `ws://${BACKEND_IP}:${BACKEND_PORT}`;
export const BACKEND_HTTP_URL = `http://${BACKEND_IP}:${BACKEND_PORT}`;
