'use client';

import React from 'react';
import { useViewerWebRTC } from '@/hooks/useViewerWebRTC';
import StatusBar from './StatusBar';

export default function VideoViewer() {
  const { videoRef, status, switchCamera, reconnect } = useViewerWebRTC();
  const isLive = status === 'live';

  return (
    <div className="viewer-wrapper">
      {/* ── Video Container ─────────────────────────────────────── */}
      <div className="video-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="video-element"
        />

        {/* Overlay when not streaming */}
        {!isLive && (
          <div className="video-overlay">
            <div className="overlay-content">
              <div className="overlay-icon">
                {status === 'connecting' || status === 'waiting_for_sender' ? (
                  <div className="spinner" />
                ) : (
                  <span className="camera-emoji">📡</span>
                )}
              </div>
              <p className="overlay-title">
                {status === 'idle' && 'Initializing...'}
                {status === 'connecting' && 'Connecting to backend...'}
                {status === 'waiting_for_sender' && 'Waiting for phone to connect'}
                {status === 'disconnected' && 'Phone disconnected'}
                {status === 'error' && 'Connection error'}
              </p>
              <p className="overlay-subtitle">
                {(status === 'waiting_for_sender') &&
                  'Open CameraStream app on your phone and tap "Start Streaming"'}
                {(status === 'disconnected' || status === 'error') &&
                  'Check that the backend is running and you are on the same WiFi'}
              </p>
            </div>
          </div>
        )}

        {/* Live badge */}
        {isLive && (
          <div className="live-badge-container">
            <div className="live-badge">
              <span className="live-dot-anim" />
              <span>LIVE</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Status Bar ──────────────────────────────────────────── */}
      <StatusBar
        status={status}
        onSwitchCamera={switchCamera}
        onReconnect={reconnect}
      />
    </div>
  );
}
