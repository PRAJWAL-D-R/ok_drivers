import { useEffect, useRef, useState, useCallback } from 'react';
import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  MediaStream,
  mediaDevices,
} from 'react-native-webrtc';
import { BACKEND_WS_URL } from '../config';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'waiting_for_viewer'
  | 'live'
  | 'disconnected'
  | 'error';

interface UseWebRTCReturn {
  localStream: MediaStream | null;
  connectionStatus: ConnectionStatus;
  isFrontCamera: boolean;
  startStreaming: () => Promise<void>;
  stopStreaming: () => void;
  switchCamera: () => void;
}

const ICE_SERVERS = {
  // Empty — LAN peers exchange candidates directly without STUN servers
  iceServers: [],
};

export function useWebRTC(): UseWebRTCReturn {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // ── Cleanup ──────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setLocalStream(null);
    pendingCandidatesRef.current = [];
  }, []);

  // ── Send message via WebSocket ───────────────────────────────────────────
  const sendMessage = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  // ── Start Streaming ──────────────────────────────────────────────────────
  const startStreaming = useCallback(async () => {
    try {
      setConnectionStatus('connecting');

      // 1. Get camera stream
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: isFrontCamera ? 'user' : 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
      });

      streamRef.current = stream;
      setLocalStream(stream);

      // 2. Connect WebSocket to backend
      const ws = new WebSocket(BACKEND_WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WebRTC] WebSocket connected to backend');
        sendMessage({ type: 'register', role: 'sender' });
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        console.log('[WebRTC] Received:', msg.type);

        switch (msg.type) {
          case 'registered':
            setConnectionStatus('waiting_for_viewer');
            break;

          case 'status':
            if (msg.viewerConnected && pcRef.current) {
              // Viewer just joined — create and send offer
              await createAndSendOffer();
            }
            break;

          case 'answer':
            if (pcRef.current && msg.sdp) {
              await pcRef.current.setRemoteDescription(
                new RTCSessionDescription(msg.sdp)
              );
              // Flush pending ICE candidates
              for (const c of pendingCandidatesRef.current) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(c));
              }
              pendingCandidatesRef.current = [];
              setConnectionStatus('live');
            }
            break;

          case 'ice-candidate':
            if (msg.candidate) {
              if (pcRef.current?.remoteDescription) {
                await pcRef.current.addIceCandidate(
                  new RTCIceCandidate(msg.candidate)
                );
              } else {
                pendingCandidatesRef.current.push(msg.candidate);
              }
            }
            break;

          case 'switch-camera':
            switchCamera();
            break;

          case 'peer-disconnected':
            console.log('[WebRTC] Viewer disconnected');
            setConnectionStatus('waiting_for_viewer');
            // Close old peer connection, ready for new viewer
            if (pcRef.current) {
              pcRef.current.close();
              pcRef.current = null;
            }
            break;

          default:
            break;
        }
      };

      ws.onerror = (err) => {
        console.error('[WebRTC] WebSocket error:', err);
        setConnectionStatus('error');
      };

      ws.onclose = () => {
        console.log('[WebRTC] WebSocket closed');
        if (connectionStatus !== 'idle') {
          setConnectionStatus('disconnected');
        }
      };

      // 3. Create RTCPeerConnection
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      // Add local tracks to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Send ICE candidates to backend as they are discovered
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendMessage({ type: 'ice-candidate', candidate: event.candidate });
        }
      };

      pc.onconnectionstatechange = () => {
        console.log('[WebRTC] Connection state:', pc.connectionState);
        if (pc.connectionState === 'connected') {
          setConnectionStatus('live');
        } else if (
          pc.connectionState === 'failed' ||
          pc.connectionState === 'disconnected'
        ) {
          setConnectionStatus('disconnected');
        }
      };
    } catch (err) {
      console.error('[WebRTC] startStreaming error:', err);
      setConnectionStatus('error');
      cleanup();
    }
  }, [isFrontCamera, sendMessage, cleanup]);

  // ── Create and Send Offer ────────────────────────────────────────────────
  const createAndSendOffer = useCallback(async () => {
    if (!pcRef.current) return;
    try {
      const offer = await pcRef.current.createOffer({});
      await pcRef.current.setLocalDescription(offer);
      sendMessage({ type: 'offer', sdp: pcRef.current.localDescription });
      console.log('[WebRTC] Offer sent');
    } catch (err) {
      console.error('[WebRTC] createOffer error:', err);
    }
  }, [sendMessage]);

  // ── Stop Streaming ───────────────────────────────────────────────────────
  const stopStreaming = useCallback(() => {
    cleanup();
    setConnectionStatus('idle');
  }, [cleanup]);

  // ── Switch Camera ────────────────────────────────────────────────────────
  const switchCamera = useCallback(() => {
    if (streamRef.current) {
      const videoTrack = streamRef.current
        .getVideoTracks()
        .find((t) => t.kind === 'video');
      if (videoTrack && typeof (videoTrack as any)._switchCamera === 'function') {
        (videoTrack as any)._switchCamera();
        setIsFrontCamera((prev) => !prev);
      }
    }
  }, []);

  // ── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    localStream,
    connectionStatus,
    isFrontCamera,
    startStreaming,
    stopStreaming,
    switchCamera,
  };
}
