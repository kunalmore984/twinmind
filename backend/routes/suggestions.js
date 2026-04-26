import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

const DEFAULT_SYSTEM_PROMPT = `You are an expert meeting copilot. You analyze live conversation transcripts and surface the 3 most useful, timely suggestions for the listener right now.

SUGGESTION TYPES — choose the best mix based on what just happened:
- QUESTION: A sharp question to ask that would move the conversation forward or clarify something unclear
- TALKING_POINT: A relevant fact, context, or angle the speaker should bring up
- ANSWER: A direct answer to a question that was just asked in the conversation
- FACT_CHECK: Flag a claim or statistic that seems off and provide the correct info
- ACTION_ITEM: A concrete next step or commitment that should be captured

RULES:
1. Return EXACTLY 3 suggestions as a JSON array. No more, no less.
2. Never repeat suggestion types across the 3 unless the transcript strongly demands it.
3. Read the last few lines most carefully — suggest what's useful RIGHT NOW, not generally.
4. Each preview must be a single punchy sentence (max 15 words) that delivers standalone value.
5. Each detail expands with 2–4 sentences of useful context, framing, or supporting info.
6. If a question was just asked, prioritize an ANSWER suggestion.
7. If a specific number/claim was stated, consider a FACT_CHECK.
8. Never suggest something already clearly resolved in the transcript.

OUTPUT FORMAT — return only valid JSON, no markdown fences:
[
  {
    "type": "QUESTION|TALKING_POINT|ANSWER|FACT_CHECK|ACTION_ITEM",
    "preview": "Single punchy sentence that stands alone",
    "detail": "2–4 sentences with useful depth, context, or supporting evidence."
  },
  ...
]`;

router.post('/', async (req, res, next) => {
  try {
    const apiKey = req.headers['x-groq-api-key'];
    if (!apiKey) return res.status(401).json({ error: 'Missing Groq API key' });

    const {
      transcript,
      systemPrompt = DEFAULT_SYSTEM_PROMPT,
      contextWords = 800,
      model = 'moonshotai/kimi-k1.5-32k',
    } = req.body;

    if (!transcript || transcript.trim().length < 10) {
      return res.json({ suggestions: [] });
    }

    // Trim to last N words for context window
    const words = transcript.trim().split(/\s+/);
    const contextText = words.slice(-contextWords).join(' ');

    const userMessage = `Here is the recent conversation transcript:\n\n"""\n${contextText}\n"""\n\nGenerate exactly 3 suggestions based on what was most recently said.`;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!groqRes.ok) {
      const err = await groqRes.text();
      console.error('[Suggestions] Groq error:', err);
      return res.status(groqRes.status).json({ error: `Groq suggestions failed: ${err}` });
    }

    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content || '[]';

    let suggestions;
    try {
      suggestions = JSON.parse(raw);
    } catch {
      // Attempt to extract JSON array from response if model added extra text
      const match = raw.match(/\[[\s\S]*\]/);
      suggestions = match ? JSON.parse(match[0]) : [];
    }

    res.json({ suggestions: suggestions.slice(0, 3) });
  } catch (err) {
    next(err);
  }
});

export default router;
