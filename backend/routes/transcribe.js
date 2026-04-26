import express from 'express';
import multer from 'multer';
import FormData from 'form-data';
import fetch from 'node-fetch';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

router.post('/', upload.single('audio'), async (req, res, next) => {
  try {
    const apiKey = req.headers['x-groq-api-key'];
    if (!apiKey) return res.status(401).json({ error: 'Missing Groq API key' });
    if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

    const form = new FormData();
    form.append('file', req.file.buffer, {
      filename: 'audio.webm',
      contentType: req.file.mimetype || 'audio/webm',
    });
    form.append('model', 'whisper-large-v3');
    form.append('response_format', 'json');
    form.append('language', 'en');

    const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...form.getHeaders(),
      },
      body: form,
    });

    if (!groqRes.ok) {
      const err = await groqRes.text();
      console.error('[Transcribe] Groq error:', err);
      return res.status(groqRes.status).json({ error: `Groq transcription failed: ${err}` });
    }

    const data = await groqRes.json();
    res.json({ text: data.text || '' });
  } catch (err) {
    next(err);
  }
});

export default router;
