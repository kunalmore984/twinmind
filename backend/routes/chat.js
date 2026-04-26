import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

const DEFAULT_CHAT_SYSTEM_PROMPT = `You are an expert meeting assistant with full context of the ongoing conversation. 
When answering questions:
- Ground your answers in what was actually said in the transcript
- Be direct and specific, not generic
- Use bullet points or short paragraphs for readability
- If the answer isn't in the transcript, say so and offer what you know generally
- Keep answers focused — comprehensive but not padded`;

const DEFAULT_DETAIL_SYSTEM_PROMPT = `You are an expert meeting copilot. A user clicked a suggestion card during a live meeting. 
Provide a detailed, well-structured response that:
- Directly addresses the suggestion topic
- References specific things said in the transcript where relevant  
- Is organized with clear structure (use bullet points or numbered lists where appropriate)
- Provides genuinely useful depth — not just restating the suggestion
- Ends with 1–2 actionable takeaways if applicable`;

router.post('/', async (req, res, next) => {
  try {
    const apiKey = req.headers['x-groq-api-key'];
    if (!apiKey) return res.status(401).json({ error: 'Missing Groq API key' });

    const {
      messages,
      transcript,
      systemPrompt,
      contextWords = 2000,
      model = 'moonshotai/kimi-k1.5-32k',
      isDetailExpand = false,
      stream = true,
    } = req.body;

    const words = (transcript || '').trim().split(/\s+/);
    const contextText = words.slice(-contextWords).join(' ');

    const basePrompt = systemPrompt || (isDetailExpand ? DEFAULT_DETAIL_SYSTEM_PROMPT : DEFAULT_CHAT_SYSTEM_PROMPT);
    const fullSystemPrompt = contextText.length > 10
      ? `${basePrompt}\n\n---\nCURRENT MEETING TRANSCRIPT (last ${contextWords} words):\n"""\n${contextText}\n"""`
      : basePrompt;

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: fullSystemPrompt }, ...messages],
        temperature: 0.5,
        max_tokens: 1500,
        stream,
      }),
    });

    if (!groqRes.ok) {
      const err = await groqRes.text();
      console.error('[Chat] Groq error:', err);
      return res.status(groqRes.status).json({ error: `Groq chat failed: ${err}` });
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      groqRes.body.pipe(res);
    } else {
      const data = await groqRes.json();
      const content = data.choices?.[0]?.message?.content || '';
      res.json({ content });
    }
  } catch (err) {
    next(err);
  }
});

export default router;
