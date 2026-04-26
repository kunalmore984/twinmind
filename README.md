# TwinMind Live Suggestions

An always-on AI meeting copilot that listens to live audio and surfaces real-time suggestions.

## Stack

- **Frontend**: React + Vite (deployed on Vercel/Netlify)
- **Backend**: Node.js + Express (deployed on Render/Railway)
- **Transcription**: Groq Whisper Large V3
- **AI**: Groq `moonshotai/kimi-k1.5-32k` (GPT-OSS 120B) for suggestions & chat

## Project Structure

```
twinmind-app/
├── frontend/          # React + Vite app
│   ├── src/
│   │   ├── components/
│   │   │   ├── TranscriptPanel.jsx
│   │   │   ├── SuggestionsPanel.jsx
│   │   │   ├── ChatPanel.jsx
│   │   │   └── SettingsModal.jsx
│   │   ├── hooks/
│   │   │   ├── useAudioRecorder.js
│   │   │   └── useGroqApi.js
│   │   ├── utils/
│   │   │   └── export.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
└── backend/           # Express API server
    ├── routes/
    │   ├── transcribe.js
    │   ├── suggestions.js
    │   └── chat.js
    ├── server.js
    └── package.json
```

## Setup

### Backend
```bash
cd backend
npm install
npm start   # runs on port 3001
```

### Frontend
```bash
cd frontend
npm install
npm run dev  # runs on port 5173
```

Set `VITE_API_URL` in `frontend/.env` to your backend URL.

## Prompt Strategy

### Live Suggestions
The suggestions prompt receives the last N words of transcript (configurable, default 800 words) and produces exactly 3 suggestions. The model is instructed to vary suggestion *types* based on context:

- **Question to ask**: When the conversation hits a decision point or knowledge gap
- **Talking point**: When related context would add value
- **Answer/clarification**: When a question was just asked by someone
- **Fact-check**: When a specific claim or statistic is made
- **Action item**: When a task or commitment is mentioned

The system prompt explicitly scores each suggestion type's relevance based on recent turns, so the 3 suggestions are never all the same type. Preview text (shown on card) is kept to 1 punchy sentence that delivers standalone value.

### Detailed Answer (on click)
Uses the full available transcript context (configurable, default 2000 words) for richer, more accurate responses. Formatted with structure (bullets, headers) for scannability.

### Chat
Maintains the full session transcript as system context. Responds conversationally but grounded in what was said.

## Tradeoffs

- **Backend proxy vs direct API calls**: Backend proxy keeps the API key off the client and lets us control rate limiting. Slight latency cost (~50ms) is worth the security.
- **30s audio chunks**: Balances transcription accuracy (shorter = worse Whisper accuracy) vs latency. Configurable.
- **Context window**: 800 words for suggestions (fast, focused) vs 2000 for detailed answers (thorough). Both configurable in Settings.
- **No streaming on suggestions**: Suggestions arrive all at once to avoid partial card renders. Chat uses streaming for responsiveness.
