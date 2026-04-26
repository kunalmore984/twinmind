import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';

function ChatMessage({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`chat-message ${isUser ? 'msg-user' : 'msg-assistant'}`}>
      <div className="msg-role">{isUser ? 'You' : 'Copilot'}</div>
      <div className="msg-content">
        {isUser ? (
          <p>{msg.content}</p>
        ) : (
          <ReactMarkdown>{msg.content || '…'}</ReactMarkdown>
        )}
      </div>
      {msg.timestamp && (
        <div className="msg-time">{msg.timestamp}</div>
      )}
    </div>
  );
}

export default function ChatPanel({ messages, isStreaming, onSend }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    onSend(text);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="panel chat-panel">
      <div className="panel-header">
        <h2>Chat</h2>
        {isStreaming && <span className="loading-badge">Responding…</span>}
      </div>

      <div className="chat-body">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <p>Click a suggestion card or type a question.</p>
            <p className="hint">Full transcript context is included automatically.</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessage key={i} msg={msg} />
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <textarea
          ref={inputRef}
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask anything about the conversation…"
          rows={2}
          disabled={isStreaming}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim() || isStreaming}
        >
          ↑
        </button>
      </div>
    </div>
  );
}
