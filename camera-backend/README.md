# Camera Backend

WebRTC signaling server for local WiFi camera streaming.

## Setup

```bash
cd camera-backend
npm install
npm run dev      # development (nodemon auto-reload)
# or
npm start        # production
```

## How it works

- Runs on port **4000** (HTTP + WebSocket on the same port)
- Mobile phone connects as **`sender`** role via WebSocket
- Browser (Next.js viewer) connects as **`viewer`** role via WebSocket
- Backend relays WebRTC signaling messages (offer/answer/ICE) between them
- Once WebRTC handshake completes, video flows **peer-to-peer** (phone → browser directly)

## Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Server status + peer connection state |
| `ws://HOST:4000` | WS | WebSocket signaling |

## WebSocket Message Types

| From → To | Type | Payload |
|---|---|---|
| Any → Server | `register` | `{ role: "sender" \| "viewer" }` |
| Sender → Viewer | `offer` | `{ sdp: RTCSessionDescriptionInit }` |
| Viewer → Sender | `answer` | `{ sdp: RTCSessionDescriptionInit }` |
| Either → Other | `ice-candidate` | `{ candidate: RTCIceCandidateInit }` |
| Viewer → Sender | `switch-camera` | _(no payload)_ |
| Server → Either | `peer-disconnected` | _(no payload)_ |
| Server → Either | `status` | `{ senderConnected, viewerConnected }` |

## Finding your LAN IP

When the server starts, it prints your LAN IP automatically:
```
║  WS    : ws://192.168.1.10:4000
║  👆 Use this IP in your mobile app config!
```

Copy that IP into `camera-mobile/src/config.ts`.
