import { useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '';

function headers(apiKey) {
  return { 'x-groq-api-key': apiKey, 'Content-Type': 'application/json' };
}

export function useGroqApi() {
  const transcribeAudio = useCallback(async (audioBlob, apiKey) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'audio.webm');

    const res = await fetch(`${API_BASE}/api/transcribe`, {
      method: 'POST',
      headers: { 'x-groq-api-key': apiKey },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Transcription failed');
    }

    const data = await res.json();
    return data.text || '';
  }, []);

  const fetchSuggestions = useCallback(async (transcript, apiKey, settings = {}) => {
    const res = await fetch(`${API_BASE}/api/suggestions`, {
      method: 'POST',
      headers: headers(apiKey),
      body: JSON.stringify({
        transcript,
        systemPrompt: settings.suggestionPrompt,
        contextWords: settings.suggestionContextWords,
        model: settings.model,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Suggestions failed');
    }

    const data = await res.json();
    return data.suggestions || [];
  }, []);

  // Returns a ReadableStream for streaming chat
  const sendChatMessage = useCallback(async (messages, transcript, apiKey, settings = {}, isDetailExpand = false) => {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: headers(apiKey),
      body: JSON.stringify({
        messages,
        transcript,
        systemPrompt: isDetailExpand ? settings.detailPrompt : settings.chatPrompt,
        contextWords: isDetailExpand ? settings.detailContextWords : settings.chatContextWords,
        model: settings.model,
        isDetailExpand,
        stream: true,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Chat failed');
    }

    return res.body; // SSE stream
  }, []);

  return { transcribeAudio, fetchSuggestions, sendChatMessage };
}
