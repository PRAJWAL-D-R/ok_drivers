'use client';

import React from 'react';
import { ViewerStatus } from '@/hooks/useViewerWebRTC';

interface StatusBarProps {
  status: ViewerStatus;
  onSwitchCamera: () => void;
  onReconnect: () => void;
}

const STATUS_CONFIG: Record<ViewerStatus, { label: string; color: string; bg: string }> = {
  idle:               { label: 'Initializing...',     color: '#9CA3AF', bg: '#1F2937' },
  connecting:         { label: 'Connecting...',        color: '#F59E0B', bg: '#1F1A0D' },
  waiting_for_sender: { label: 'Waiting for Phone...', color: '#3B82F6', bg: '#0D1626' },
  live:               { label: 'LIVE',                 color: '#10B981', bg: '#0D1F19' },
  disconnected:       { label: 'Disconnected',         color: '#EF4444', bg: '#1F0D0D' },
  error:              { label: 'Connection Error',     color: '#EF4444', bg: '#1F0D0D' },
};

export default function StatusBar({ status, onSwitchCamera, onReconnect }: StatusBarProps) {
  const cfg = STATUS_CONFIG[status];
  const isLive = status === 'live';
  const canReconnect = status === 'disconnected' || status === 'error';

  return (
    <div
      style={{ backgroundColor: cfg.bg }}
      className="status-bar"
    >
      {/* Left: Status indicator */}
      <div className="status-indicator">
        <span className={`status-dot ${isLive ? 'status-dot-live' : ''}`} style={{ backgroundColor: cfg.color }} />
        <span className="status-label" style={{ color: cfg.color }}>
          {cfg.label}
        </span>
      </div>

      {/* Right: Action buttons */}
      <div className="status-actions">
        {isLive && (
          <button
            onClick={onSwitchCamera}
            className="action-btn switch-btn"
            title="Switch camera on phone"
          >
            🔄 Flip Camera
          </button>
        )}
        {canReconnect && (
          <button
            onClick={onReconnect}
            className="action-btn reconnect-btn"
          >
            ↻ Reconnect
          </button>
        )}
      </div>
    </div>
  );
}
