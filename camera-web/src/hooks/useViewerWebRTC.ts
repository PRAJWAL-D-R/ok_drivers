'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { BACKEND_WS_URL } from '@/config';

export type ViewerStatus =
  | 'idle'
  | 'connecting'
  | 'waiting_for_sender'
  | 'live'
  | 'disconnected'
  | 'error';

interface UseViewerWebRTCReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: ViewerStatus;
  switchCamera: () => void;
  reconnect: () => void;
}

const ICE_SERVERS = {
  iceServers: [], // LAN-only — no STUN needed
};

export function useViewerWebRTC(): UseViewerWebRTCReturn {
  const [status, setStatus] = useState<ViewerStatus>('idle');
  const videoRef = useRef<HTMLVideoElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  // ── Send via WS ──────────────────────────────────────────────────────────
  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  // ── Cleanup ──────────────────────────────────────────────────────────────
  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    wsRef.current?.close();
    wsRef.current = null;
    pendingCandidatesRef.current = [];
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  // ── Connect ──────────────────────────────────────────────────────────────
  const connect = useCallback(() => {
    cleanup();
    setStatus('connecting');

    const ws = new WebSocket(BACKEND_WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[Viewer] WebSocket connected');
      send({ type: 'register', role: 'viewer' });
    };

    ws.onmessage = async (event) => {
      const msg = JSON.parse(event.data);
      console.log('[Viewer] Received:', msg.type);

      switch (msg.type) {
        case 'registered':
          setStatus('waiting_for_sender');
          break;

        case 'status':
          if (!msg.senderConnected) {
            setStatus('waiting_for_sender');
          }
          break;

        case 'offer': {
          // Create peer connection
          const pc = new RTCPeerConnection(ICE_SERVERS);
          pcRef.current = pc;

          // Received remote tracks → attach to video element
          pc.ontrack = (event) => {
            console.log('[Viewer] Got remote track');
            if (videoRef.current && event.streams[0]) {
              videoRef.current.srcObject = event.streams[0];
              setStatus('live');
            }
          };

          pc.onicecandidate = (event) => {
            if (event.candidate) {
              send({ type: 'ice-candidate', candidate: event.candidate });
            }
          };

          pc.onconnectionstatechange = () => {
            console.log('[Viewer] Peer state:', pc.connectionState);
            if (pc.connectionState === 'connected') {
              setStatus('live');
            } else if (
              pc.connectionState === 'failed' ||
              pc.connectionState === 'disconnected'
            ) {
              setStatus('disconnected');
            }
          };

          // Set remote SDP, create answer
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));

          // Flush pending ICE candidates
          for (const c of pendingCandidatesRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(c));
          }
          pendingCandidatesRef.current = [];

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          send({ type: 'answer', sdp: pc.localDescription });
          console.log('[Viewer] Answer sent');
          break;
        }

        case 'ice-candidate':
          if (msg.candidate) {
            if (pcRef.current?.remoteDescription) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } else {
              pendingCandidatesRef.current.push(msg.candidate);
            }
          }
          break;

        case 'peer-disconnected':
          console.log('[Viewer] Sender disconnected');
          setStatus('waiting_for_sender');
          pcRef.current?.close();
          pcRef.current = null;
          if (videoRef.current) videoRef.current.srcObject = null;
          break;

        default:
          break;
      }
    };

    ws.onerror = () => {
      console.error('[Viewer] WebSocket error');
      setStatus('error');
    };

    ws.onclose = () => {
      console.log('[Viewer] WebSocket closed');
    };
  }, [send, cleanup]);

  // ── Switch Camera (sends command to phone via backend) ───────────────────
  const switchCamera = useCallback(() => {
    send({ type: 'switch-camera' });
  }, [send]);

  // ── Reconnect ────────────────────────────────────────────────────────────
  const reconnect = useCallback(() => {
    connect();
  }, [connect]);

  // ── Auto-connect on mount ────────────────────────────────────────────────
  useEffect(() => {
    connect();
    return () => cleanup();
  }, [connect, cleanup]);

  return { videoRef, status, switchCamera, reconnect };
}
