import { useState, useCallback, useRef } from 'react';
import TranscriptPanel from './components/TranscriptPanel';
import SuggestionsPanel from './components/SuggestionsPanel';
import ChatPanel from './components/ChatPanel';
import SettingsModal, { DEFAULT_SETTINGS } from './components/SettingsModal';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { useGroqApi } from './hooks/useGroqApi';
import { exportSession } from './utils/export';

const SUGGESTION_INTERVAL_MS = 30000;

function parseSSEStream(stream, onToken) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  async function pump() {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep incomplete line in buffer

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const payload = line.slice(6).trim();
      if (payload === '[DONE]') return;
      try {
        const json = JSON.parse(payload);
        const token = json.choices?.[0]?.delta?.content;
        if (token) onToken(token);
      } catch {
        // ignore malformed chunks
      }
    }
    await pump();
  }

  return pump();
}

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('groq_api_key') || '');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(!localStorage.getItem('groq_api_key'));

  const [transcript, setTranscript] = useState('');
  const [suggestionBatches, setSuggestionBatches] = useState([]);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [chatMessages, setChatMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const transcriptRef = useRef('');
  const suggestionTimerRef = useRef(null);

  const { transcribeAudio, fetchSuggestions, sendChatMessage } = useGroqApi();

  // --- Suggestions ---
  const triggerSuggestions = useCallback(async (currentTranscript) => {
    if (!apiKey || !currentTranscript.trim()) return;
    setIsSuggestionsLoading(true);
    try {
      const suggestions = await fetchSuggestions(currentTranscript, apiKey, settings);
      if (suggestions.length > 0) {
        const batch = {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          suggestions,
        };
        setSuggestionBatches((prev) => [batch, ...prev]);
      }
    } catch (err) {
      console.error('[Suggestions] error:', err);
    } finally {
      setIsSuggestionsLoading(false);
    }
  }, [apiKey, settings, fetchSuggestions]);

  // --- Audio chunk handler ---
  const handleAudioChunk = useCallback(async (blob) => {
    if (!apiKey) return;
    try {
      const text = await transcribeAudio(blob, apiKey);
      if (text.trim()) {
        const updated = transcriptRef.current
          ? `${transcriptRef.current} ${text}`
          : text;
        transcriptRef.current = updated;
        setTranscript(updated);
      }
    } catch (err) {
      console.error('[Transcribe] error:', err);
    }
  }, [apiKey, transcribeAudio]);

  const { isRecording, error: recorderError, startRecording, stopRecording, forceFlush } = useAudioRecorder({
    onChunk: handleAudioChunk,
  });

  // --- Start / stop recording + suggestion timer ---
  const handleToggleRecording = useCallback(() => {
    if (!apiKey) {
      setShowSettings(true);
      return;
    }
    if (isRecording) {
      stopRecording();
      clearInterval(suggestionTimerRef.current);
    } else {
      startRecording();
      // Fire first suggestion batch after 30s, then every 30s
      suggestionTimerRef.current = setInterval(() => {
        triggerSuggestions(transcriptRef.current);
      }, SUGGESTION_INTERVAL_MS);
    }
  }, [apiKey, isRecording, startRecording, stopRecording, triggerSuggestions]);

  // --- Manual refresh ---
  const handleForceRefresh = useCallback(async () => {
    setIsRefreshing(true);
    if (isRecording) forceFlush();
    // Small delay to let transcription land
    await new Promise((r) => setTimeout(r, 1200));
    await triggerSuggestions(transcriptRef.current);
    setIsRefreshing(false);
  }, [isRecording, forceFlush, triggerSuggestions]);

  // --- Chat: send message or expand suggestion ---
  const handleSendChat = useCallback(async (text, isDetailExpand = false) => {
    if (!apiKey) return;

    const userMsg = {
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    setChatMessages((prev) => [...prev, userMsg]);

    const assistantMsg = {
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString(),
    };
    setChatMessages((prev) => [...prev, assistantMsg]);
    setIsStreaming(true);

    try {
      const history = [...chatMessages, userMsg].map(({ role, content }) => ({ role, content }));
      const stream = await sendChatMessage(history, transcriptRef.current, apiKey, settings, isDetailExpand);

      await parseSSEStream(stream, (token) => {
        setChatMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          updated[updated.length - 1] = { ...last, content: last.content + token };
          return updated;
        });
      });
    } catch (err) {
      console.error('[Chat] error:', err);
      setChatMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: `Error: ${err.message}`,
        };
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  }, [apiKey, chatMessages, sendChatMessage, settings]);

  // --- Card click: expand into chat ---
  const handleCardClick = useCallback((suggestion) => {
    const prompt = `[${suggestion.type}] ${suggestion.preview}\n\n${suggestion.detail}`;
    handleSendChat(prompt, true);
  }, [handleSendChat]);

  // --- Settings save ---
  const handleSaveSettings = useCallback(({ settings: newSettings, apiKey: newKey }) => {
    setSettings(newSettings);
    setApiKey(newKey);
    if (newKey) localStorage.setItem('groq_api_key', newKey);
  }, []);

  // --- Export ---
  const handleExport = useCallback(() => {
    exportSession({ transcript, suggestionBatches, chatHistory: chatMessages });
  }, [transcript, suggestionBatches, chatMessages]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <span className="logo">⬡ TwinMind</span>
        </div>
        <div className="topbar-right">
          <button className="topbar-btn" onClick={handleExport} title="Export session">
            ↓ Export
          </button>
          <button className="topbar-btn" onClick={() => setShowSettings(true)} title="Settings">
            ⚙ Settings
          </button>
        </div>
      </header>

      {!apiKey && (
        <div className="api-key-banner">
          No API key set.{' '}
          <button onClick={() => setShowSettings(true)}>Open Settings →</button>
        </div>
      )}

      <main className="columns">
        <TranscriptPanel
          transcript={transcript}
          isRecording={isRecording}
          error={recorderError}
          onToggleRecording={handleToggleRecording}
          onForceRefresh={handleForceRefresh}
          isRefreshing={isRefreshing}
        />
        <SuggestionsPanel
          batches={suggestionBatches}
          isLoading={isSuggestionsLoading}
          onCardClick={handleCardClick}
        />
        <ChatPanel
          messages={chatMessages}
          isStreaming={isStreaming}
          onSend={handleSendChat}
        />
      </main>

      {showSettings && (
        <SettingsModal
          settings={settings}
          apiKey={apiKey}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
