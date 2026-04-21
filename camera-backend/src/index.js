require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { setupSignaling } = require('./signaling');
const healthRouter = require('./routes/health');

const PORT = process.env.PORT || 4000;

// ── Express App ──────────────────────────────────────────────────────────────
const app = express();

app.use(cors());
app.use(express.json());

// Health route
app.use('/health', healthRouter);

// 404 fallback for unknown HTTP routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── HTTP Server ──────────────────────────────────────────────────────────────
const server = http.createServer(app);

// ── WebSocket Server (attached to same HTTP server) ──────────────────────────
const wss = new WebSocketServer({ server });
setupSignaling(wss);

// ── Peer Status for Health Route ─────────────────────────────────────────────
// Expose live peer state to the health router
const peers = { sender: null, viewer: null };

healthRouter.setPeerStatusFn(() => ({
  senderConnected: peers.sender !== null,
  viewerConnected: peers.viewer !== null,
}));

// Patch signaling to update local peers reference for health checks
wss.on('connection', (ws) => {
  ws._peerRole = null;

  const origOnMessage = ws.listeners('message')[0];

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'register' && (msg.role === 'sender' || msg.role === 'viewer')) {
        ws._peerRole = msg.role;
        peers[msg.role] = ws;
      }
    } catch {
      // Ignore parse errors here — signaling.js handles them
    }
  });

  ws.on('close', () => {
    if (ws._peerRole) {
      if (peers[ws._peerRole] === ws) {
        peers[ws._peerRole] = null;
      }
    }
  });
});

// ── Start ────────────────────────────────────────────────────────────────────
server.listen(PORT, '0.0.0.0', () => {
  // Get local IP for display
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  let localIp = 'localhost';

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        localIp = net.address;
        break;
      }
    }
    if (localIp !== 'localhost') break;
  }

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║       Camera Streaming Backend — RUNNING          ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  HTTP  : http://${localIp}:${PORT}              `);
  console.log(`║  WS    : ws://${localIp}:${PORT}               `);
  console.log(`║  Health: http://${localIp}:${PORT}/health       `);
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  👆 Use this IP in your mobile app config!        ║`);
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use. Run: lsof -i :${PORT}`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});
