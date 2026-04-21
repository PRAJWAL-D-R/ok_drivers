const express = require('express');
const router = express.Router();

// In-memory peer state reference (injected from index.js)
let getPeerStatus = () => ({ senderConnected: false, viewerConnected: false });

router.get('/', (req, res) => {
  const { senderConnected, viewerConnected } = getPeerStatus();
  res.json({
    status: 'ok',
    service: 'camera-streaming-backend',
    timestamp: new Date().toISOString(),
    peers: {
      sender: senderConnected ? 'connected' : 'disconnected',
      viewer: viewerConnected ? 'connected' : 'disconnected',
    },
  });
});

// Allow index.js to inject peer status checker
router.setPeerStatusFn = (fn) => {
  getPeerStatus = fn;
};

module.exports = router;
