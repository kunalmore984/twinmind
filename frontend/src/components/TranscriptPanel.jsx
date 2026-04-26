import { useEffect, useRef } from 'react';

const TYPE_COLORS = {
  QUESTION: '#6ee7f7',
  TALKING_POINT: '#a5f3c0',
  ANSWER: '#fcd68a',
  FACT_CHECK: '#fca5a5',
  ACTION_ITEM: '#c4b5fd',
};

export default function TranscriptPanel({ transcript, isRecording, error, onToggleRecording, onForceRefresh, isRefreshing }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  return (
    <div className="panel transcript-panel">
      <div className="panel-header">
        <h2>Transcript</h2>
        <div className="header-actions">
          <button
            className={`refresh-btn ${isRefreshing ? 'spinning' : ''}`}
            onClick={onForceRefresh}
            disabled={isRefreshing || !transcript}
            title="Refresh suggestions now"
          >
            ↻
          </button>
          <button
            className={`mic-btn ${isRecording ? 'recording' : ''}`}
            onClick={onToggleRecording}
          >
            {isRecording ? (
              <>
                <span className="pulse-dot" />
                Stop
              </>
            ) : (
              <>🎙 Start</>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">{error}</div>
      )}

      <div className="transcript-body">
        {transcript ? (
          <p className="transcript-text">{transcript}</p>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🎙</div>
            <p>Click <strong>Start</strong> to begin recording.</p>
            <p className="hint">Transcript appears here as you speak.</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {isRecording && (
        <div className="recording-indicator">
          <span className="pulse-dot" /> Recording — refreshes every 30s
        </div>
      )}
    </div>
  );
}
