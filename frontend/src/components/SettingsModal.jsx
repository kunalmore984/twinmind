import { useState } from 'react';

const DEFAULT_SETTINGS = {
  model: 'moonshotai/kimi-k1.5-32k',
  suggestionContextWords: 800,
  detailContextWords: 2000,
  chatContextWords: 2000,
  suggestionPrompt: '',   // empty = backend default
  detailPrompt: '',
  chatPrompt: '',
};

export { DEFAULT_SETTINGS };

export default function SettingsModal({ settings, apiKey, onSave, onClose }) {
  const [local, setLocal] = useState(settings);
  const [localKey, setLocalKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  const set = (key, val) => setLocal((prev) => ({ ...prev, [key]: val }));

  const handleSave = () => {
    onSave({ settings: local, apiKey: localKey });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* API Key */}
          <section className="settings-section">
            <h3>Groq API Key</h3>
            <div className="key-input-row">
              <input
                type={showKey ? 'text' : 'password'}
                value={localKey}
                onChange={(e) => setLocalKey(e.target.value)}
                placeholder="gsk_..."
                className="settings-input"
              />
              <button className="toggle-key-btn" onClick={() => setShowKey((v) => !v)}>
                {showKey ? '🙈' : '👁'}
              </button>
            </div>
            <p className="settings-hint">
              Your key is never stored — it lives in memory only.{' '}
              <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Get a key →</a>
            </p>
          </section>

          {/* Model */}
          <section className="settings-section">
            <h3>Model</h3>
            <input
              type="text"
              value={local.model}
              onChange={(e) => set('model', e.target.value)}
              className="settings-input"
            />
          </section>

          {/* Context windows */}
          <section className="settings-section">
            <h3>Context Windows (words)</h3>
            <div className="settings-row">
              <label>Suggestions context</label>
              <input
                type="number"
                value={local.suggestionContextWords}
                onChange={(e) => set('suggestionContextWords', Number(e.target.value))}
                className="settings-input-sm"
                min={100}
                max={4000}
              />
            </div>
            <div className="settings-row">
              <label>Detail expand context</label>
              <input
                type="number"
                value={local.detailContextWords}
                onChange={(e) => set('detailContextWords', Number(e.target.value))}
                className="settings-input-sm"
                min={100}
                max={8000}
              />
            </div>
            <div className="settings-row">
              <label>Chat context</label>
              <input
                type="number"
                value={local.chatContextWords}
                onChange={(e) => set('chatContextWords', Number(e.target.value))}
                className="settings-input-sm"
                min={100}
                max={8000}
              />
            </div>
          </section>

          {/* Prompts */}
          <section className="settings-section">
            <h3>Live Suggestions Prompt</h3>
            <p className="settings-hint">Leave blank to use the optimized default.</p>
            <textarea
              value={local.suggestionPrompt}
              onChange={(e) => set('suggestionPrompt', e.target.value)}
              className="settings-textarea"
              rows={6}
              placeholder="Leave blank for default..."
            />
          </section>

          <section className="settings-section">
            <h3>Detail Expand Prompt (on card click)</h3>
            <textarea
              value={local.detailPrompt}
              onChange={(e) => set('detailPrompt', e.target.value)}
              className="settings-textarea"
              rows={6}
              placeholder="Leave blank for default..."
            />
          </section>

          <section className="settings-section">
            <h3>Chat Prompt</h3>
            <textarea
              value={local.chatPrompt}
              onChange={(e) => set('chatPrompt', e.target.value)}
              className="settings-textarea"
              rows={6}
              placeholder="Leave blank for default..."
            />
          </section>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSave}>Save Settings</button>
        </div>
      </div>
    </div>
  );
}
