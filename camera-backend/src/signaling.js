/**
 * signaling.js
 * Manages WebRTC signaling between the mobile sender and web viewer.
 *
 * Roles:
 *  - "sender"  → React Native phone (sends offer, streams camera)
 *  - "viewer"  → Next.js browser (receives offer, displays stream)
 *
 * Message Protocol:
 *  { type: "register",       role: "sender" | "viewer" }
 *  { type: "offer",          sdp: RTCSessionDescriptionInit }
 *  { type: "answer",         sdp: RTCSessionDescriptionInit }
 *  { type: "ice-candidate",  candidate: RTCIceCandidateInit }
 *  { type: "switch-camera" }
 *  { type: "peer-disconnected" }
 */

const peers = {
  sender: null,  // WebSocket of the phone
  viewer: null,  // WebSocket of the browser
};

/**
 * Send a JSON message to a WebSocket client safely.
 */
function send(ws, message) {
  if (ws && ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

/**
 * Notify both peers of current connection status.
 */
function broadcastStatus() {
  const status = {
    type: 'status',
    senderConnected: peers.sender !== null,
    viewerConnected: peers.viewer !== null,
  };
  send(peers.sender, status);
  send(peers.viewer, status);
}

/**
 * Attach signaling handlers to the WebSocket server.
 * @param {import('ws').WebSocketServer} wss
 */
function setupSignaling(wss) {
  wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log(`[Signaling] New connection from ${clientIp}`);

    // Each connection starts without a role
    let role = null;

    ws.on('message', (raw) => {
      let message;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        console.warn('[Signaling] Invalid JSON received, ignoring.');
        return;
      }

      const { type } = message;

      // ── REGISTER ──────────────────────────────────────────────────────────
      if (type === 'register') {
        if (!['sender', 'viewer'].includes(message.role)) {
          send(ws, { type: 'error', message: 'Invalid role. Use "sender" or "viewer".' });
          return;
        }

        role = message.role;

        // Disconnect previous peer of same role if one exists
        if (peers[role]) {
          send(peers[role], { type: 'peer-disconnected' });
          peers[role].close();
        }

        peers[role] = ws;
        console.log(`[Signaling] Registered as "${role}" from ${clientIp}`);

        send(ws, { type: 'registered', role });
        broadcastStatus();
        return;
      }

      // All other messages require a registered role
      if (!role) {
        send(ws, { type: 'error', message: 'Not registered. Send a "register" message first.' });
        return;
      }

      // ── OFFER (sender → viewer) ───────────────────────────────────────────
      if (type === 'offer') {
        console.log('[Signaling] Relaying offer: sender → viewer');
        send(peers.viewer, { type: 'offer', sdp: message.sdp });
        return;
      }

      // ── ANSWER (viewer → sender) ──────────────────────────────────────────
      if (type === 'answer') {
        console.log('[Signaling] Relaying answer: viewer → sender');
        send(peers.sender, { type: 'answer', sdp: message.sdp });
        return;
      }

      // ── ICE CANDIDATE (either direction) ─────────────────────────────────
      if (type === 'ice-candidate') {
        const target = role === 'sender' ? peers.viewer : peers.sender;
        console.log(`[Signaling] Relaying ICE candidate: ${role} → ${role === 'sender' ? 'viewer' : 'sender'}`);
        send(target, { type: 'ice-candidate', candidate: message.candidate });
        return;
      }

      // ── SWITCH CAMERA (viewer → sender) ──────────────────────────────────
      if (type === 'switch-camera') {
        console.log('[Signaling] Relaying switch-camera: viewer → sender');
        send(peers.sender, { type: 'switch-camera' });
        return;
      }

      console.warn(`[Signaling] Unknown message type: "${type}"`);
    });

    // ── DISCONNECT ──────────────────────────────────────────────────────────
    ws.on('close', () => {
      if (role && peers[role] === ws) {
        peers[role] = null;
        const otherRole = role === 'sender' ? 'viewer' : 'sender';
        console.log(`[Signaling] "${role}" disconnected`);
        send(peers[otherRole], { type: 'peer-disconnected' });
        broadcastStatus();
      }
    });

    ws.on('error', (err) => {
      console.error(`[Signaling] WebSocket error for "${role}":`, err.message);
    });
  });
}

module.exports = { setupSignaling };
