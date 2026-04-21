import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RTCView } from 'react-native-webrtc';
import { useWebRTC, ConnectionStatus } from '../hooks/useWebRTC';

const { width: W, height: H } = Dimensions.get('window');

// ── Theme ────────────────────────────────────────────────────────────────────
const C = {
  bg:         '#0C0C12',
  surface:    '#13131C',
  border:     '#1E1E2C',
  purple:     '#7C3AED',
  purpleLight:'#A78BFA',
  purpleDim:  'rgba(124,58,237,0.15)',
  purpleBorder:'rgba(124,58,237,0.35)',
  green:      '#10B981',
  red:        '#EF4444',
  textPrimary:'#F1F0FF',
  textMuted:  '#6E6E8A',
  textDim:    '#3A3A55',
  white:      '#FFFFFF',
};

// ── Pulsing dot for LIVE indicator ───────────────────────────────────────────
function LiveDot() {
  const ring = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={{ width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{
        position: 'absolute',
        width: 10, height: 10, borderRadius: 5,
        backgroundColor: C.red,
        opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0.2] }),
        transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] }) }],
      }} />
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.red }} />
    </View>
  );
}

const STATUS: Record<ConnectionStatus, { label: string; color: string }> = {
  idle:               { label: 'Ready',               color: C.textMuted },
  connecting:         { label: 'Connecting…',         color: '#F59E0B' },
  waiting_for_viewer: { label: 'Waiting for viewer',  color: C.purpleLight },
  live:               { label: 'Live',                color: C.green },
  disconnected:       { label: 'Disconnected',        color: C.red },
  error:              { label: 'Error',               color: C.red },
};

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { localStream, connectionStatus, isFrontCamera, startStreaming, stopStreaming, switchCamera } = useWebRTC();
  const isStreaming = !['idle', 'disconnected', 'error'].includes(connectionStatus);
  const isLive = connectionStatus === 'live';
  const st = STATUS[connectionStatus];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* ── Top Bar ──────────────────────────────────────────── */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <View style={styles.brand}>
          <View style={styles.brandDot} />
          <Text style={styles.brandText}>CameraStream</Text>
        </View>
        {isLive && (
          <View style={styles.livePill}>
            <LiveDot />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
      </View>

      {/* ── Camera Preview ────────────────────────────────────── */}
      <View style={styles.cameraArea}>
        {localStream ? (
          <RTCView
            streamURL={localStream.toURL()}
            style={StyleSheet.absoluteFill}
            objectFit="cover"
            mirror={isFrontCamera}
          />
        ) : (
          <View style={styles.emptyCamera}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyEmoji}>◉</Text>
            </View>
            <Text style={styles.emptyTitle}>No Camera</Text>
            <Text style={styles.emptySub}>Press start to begin streaming</Text>
          </View>
        )}

        {/* Camera mode tag */}
        {isStreaming && (
          <View style={styles.cameraTag}>
            <Text style={styles.cameraTagText}>{isFrontCamera ? 'FRONT' : 'REAR'}</Text>
          </View>
        )}
      </View>

      {/* ── Bottom Controls ───────────────────────────────────── */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
        {/* Status */}
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: st.color }]} />
          <Text style={[styles.statusLabel, { color: st.color }]}>{st.label}</Text>
        </View>

        {/* Camera Toggle */}
        <View style={styles.pillToggleContainer}>
          <TouchableOpacity
            style={[styles.pillOption, !isFrontCamera && styles.pillOptionActive]}
            activeOpacity={0.8}
            disabled={!isStreaming || !isFrontCamera}
            onPress={switchCamera}
          >
            <Text style={[styles.pillText, !isFrontCamera && styles.pillTextActive]}>Rear Camera</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.pillOption, isFrontCamera && styles.pillOptionActive]}
            activeOpacity={0.8}
            disabled={!isStreaming || isFrontCamera}
            onPress={switchCamera}
          >
            <Text style={[styles.pillText, isFrontCamera && styles.pillTextActive]}>Front Camera</Text>
          </TouchableOpacity>
        </View>

        {/* Buttons */}
        <View style={styles.btnRow}>
          {/* Main button centered */}
          <TouchableOpacity
            style={[styles.mainBtn, isStreaming ? styles.mainBtnActive : styles.mainBtnIdle]}
            onPress={isStreaming ? stopStreaming : startStreaming}
            activeOpacity={0.75}
          >
            <View style={[styles.mainBtnCore, isStreaming ? styles.mainBtnCoreActive : styles.mainBtnCoreIdle]}>
              {isStreaming
                ? <View style={styles.stopSquare} />
                : <View style={styles.playTriangle} />
              }
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.hint}>
          {isStreaming ? 'Open web viewer on your computer' : 'Tap to start streaming'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },

  // ── Top Bar ──────────────────────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: C.bg,
    zIndex: 10,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.purple,
  },
  brandText: {
    color: C.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  liveText: {
    color: C.red,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  // ── Camera ───────────────────────────────────────────────────────────────
  cameraArea: {
    flex: 1,
    backgroundColor: C.surface,
    position: 'relative',
    overflow: 'hidden',
  },
  emptyCamera: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyEmoji: {
    fontSize: 32,
    color: C.textDim,
  },
  emptyTitle: {
    color: C.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
  emptySub: {
    color: C.textDim,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 48,
    lineHeight: 19,
  },
  cameraTag: {
    position: 'absolute',
    top: 14,
    right: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cameraTagText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },

  // ── Bottom Bar ───────────────────────────────────────────────────────────
  bottomBar: {
    backgroundColor: C.bg,
    paddingTop: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 10,
  },

  // Pill Toggle ──────────────────────────────
  pillToggleContainer: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: 30,
    padding: 4,
    borderWidth: 1,
    borderColor: C.border,
    alignSelf: 'center',
    width: 240,
  },
  pillOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillOptionActive: {
    backgroundColor: C.purpleDim,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textMuted,
  },
  pillTextActive: {
    color: C.purpleLight,
    fontWeight: '700',
  },

  // Main Button ──────────────────────────────
  mainBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  mainBtnIdle: {
    borderColor: C.purpleBorder,
    backgroundColor: C.purpleDim,
  },
  mainBtnActive: {
    borderColor: 'rgba(239,68,68,0.4)',
    backgroundColor: 'rgba(239,68,68,0.1)',
  },
  mainBtnCore: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBtnCoreIdle: {
    backgroundColor: C.purple,
  },
  mainBtnCoreActive: {
    backgroundColor: C.red,
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderTopWidth: 11,
    borderBottomWidth: 11,
    borderLeftWidth: 18,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: C.white,
    marginLeft: 4,
  },
  stopSquare: {
    width: 18,
    height: 18,
    borderRadius: 3,
    backgroundColor: C.white,
  },

  hint: {
    color: C.textDim,
    fontSize: 11,
    fontWeight: '500',
    marginTop: -4,
    textAlign: 'center',
  },
});
