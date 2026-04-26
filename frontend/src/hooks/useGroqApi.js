const GROQ_API = 'https://api.groq.com/openai/v1';

const DEFAULT_SUGGESTION_PROMPT = `You are an expert meeting copilot. You analyze live conversation transcripts and surface the 3 most useful, timely suggestions for the listener right now.

SUGGESTION TYPES — choose the best mix based on what just happened:
- QUESTION: A sharp question to ask that would move the conversation forward or clarify something unclear
- TALKING_POINT: A relevant fact, context, or angle the speaker should bring up
- ANSWER: A direct answer to a question that was just asked in the conversation
- FACT_CHECK: Flag a claim or statistic that seems off and provide the correct info
- ACTION_ITEM: A concrete next step or commitment that should be captured

RULES:
1. Return EXACTLY 3 suggestions as a JSON array. No more, no less.
2. Never repeat suggestion types across the 3 unless the transcript strongly demands it.
3. Read the last few lines most carefully — suggest what is useful RIGHT NOW, not generally.
4. Each preview must be a single punchy sentence (max 15 words) that delivers standalone value.
5. Each detail expands with 2-4 sentences of useful context, framing, or supporting info.
6. If a question was just asked, prioritize an ANSWER suggestion.
7. If a specific number or claim was stated, consider a FACT_CHECK.
8. Never suggest something already clearly resolved in the transcript.

OUTPUT FORMAT - return only valid JSON, no markdown fences:
[
  {
    "type": "QUESTION|TALKING_POINT|ANSWER|FACT_CHECK|ACTION_ITEM",
    "preview": "Single punchy sentence that stands alone",
    "detail": "2-4 sentences with useful depth, context, or supporting evidence."
  }
]`;

const DEFAULT_CHAT_PROMPT = `You are an expert meeting assistant with full context of the ongoing conversation.
When answering questions:
- Ground your answers in what was actually said in the transcript
- Be direct and specific, not generic
- Use bullet points or short paragraphs for readability
- If the answer is not in the transcript, say so and offer what you know generally
- Keep answers focused and comprehensive but not padded`;

const DEFAULT_DETAIL_PROMPT = `You are an expert meeting copilot. A user clicked a suggestion card during a live meeting.
Provide a detailed, well-structured response that:
- Directly addresses the suggestion topic
- References specific things said in the transcript where relevant
- Is organized with clear structure using bullet points or numbered lists where appropriate
- Provides genuinely useful depth, not just restating the suggestion
- Ends with 1-2 actionable takeaways if applicable`;

function trimToWords(text, maxWords) {
  const words = text.trim().split(/\s+/);
  return words.slice(-maxWords).join(' ');
}

export function useGroqApi() {
  const transcribeAudio = async (audioBlob, apiKey) => {
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');
    formData.append('language', 'en');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error('Transcription failed: ' + err);
    }

    const data = await res.json();
    return data.text || '';
  };

  const fetchSuggestions = async (transcript, apiKey, settings = {}) => {
    const contextWords = settings.suggestionContextWords || 800;
    const model = settings.model || 'moonshotai/kimi-k1.5-32k';
    const systemPrompt = settings.suggestionPrompt || DEFAULT_SUGGESTION_PROMPT;
    const contextText = trimToWords(transcript, contextWords);

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: 'Here is the recent conversation transcript:\n\n"""\n' + contextText + '\n"""\n\nGenerate exactly 3 suggestions based on what was most recently said.',
          },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error('Suggestions failed: ' + err);
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '[]';

    try {
      return JSON.parse(raw).slice(0, 3);
    } catch {
      const match = raw.match(/\[[\s\S]*\]/);
      return match ? JSON.parse(match[0]).slice(0, 3) : [];
    }
  };

  const sendChatMessage = async (messages, transcript, apiKey, settings = {}, isDetailExpand = false) => {
    const contextWords = isDetailExpand
      ? (settings.detailContextWords || 2000)
      : (settings.chatContextWords || 2000);
    const model = settings.model || 'moonshotai/kimi-k1.5-32k';
    const basePrompt = isDetailExpand
      ? (settings.detailPrompt || DEFAULT_DETAIL_PROMPT)
      : (settings.chatPrompt || DEFAULT_CHAT_PROMPT);

    const contextText = trimToWords(transcript || '', contextWords);
    const systemPrompt = contextText.length > 10
      ? basePrompt + '\n\n---\nCURRENT MEETING TRANSCRIPT (last ' + contextWords + ' words):\n"""\n' + contextText + '\n"""'
      : basePrompt;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        temperature: 0.5,
        max_tokens: 1500,
        stream: true,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error('Chat failed: ' + err);
    }

    return res.body;
  };

  return { transcribeAudio, fetchSuggestions, sendChatMessage };
}