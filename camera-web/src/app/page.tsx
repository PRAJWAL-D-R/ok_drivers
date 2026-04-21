import VideoViewer from './components/VideoViewer';

export default function Home() {
  return (
    <main className="app-root">
      {/* ── Header (floats over the video) ────────────────────── */}
      <header className="app-header">
        <div className="header-brand">
          <span className="header-icon">📡</span>
          <h1 className="header-title">CameraStream</h1>
        </div>
        <span className="header-badge">Local WiFi</span>
      </header>

      {/* ── Full-screen Viewer ────────────────────────────────── */}
      <div className="viewer-area">
        <VideoViewer />
      </div>

      {/* ── Instructions Footer ─────────────────────────────────── */}
      <footer className="app-footer">
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-num">1</div>
            <div>
              <p className="step-title">Connect to WiFi</p>
              <p className="step-desc">Phone and computer must be on the same network.</p>
            </div>
          </div>
          <div className="step-card">
            <div className="step-num">2</div>
            <div>
              <p className="step-title">Open App</p>
              <p className="step-desc">Launch CameraStream on your phone.</p>
            </div>
          </div>
          <div className="step-card">
            <div className="step-num">3</div>
            <div>
              <p className="step-title">Start Stream</p>
              <p className="step-desc">Tap the play button to link devices.</p>
            </div>
          </div>
          <div className="step-card">
            <div className="step-num">4</div>
            <div>
              <p className="step-title">Keep Active</p>
              <p className="step-desc">Keep screen unlocked while streaming.</p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
