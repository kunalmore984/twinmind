const TYPE_META = {
  QUESTION: { label: 'Ask', color: '#6ee7f7', bg: 'rgba(110,231,247,0.12)', icon: '❓' },
  TALKING_POINT: { label: 'Point', color: '#a5f3c0', bg: 'rgba(165,243,192,0.12)', icon: '💡' },
  ANSWER: { label: 'Answer', color: '#fcd68a', bg: 'rgba(252,214,138,0.12)', icon: '✅' },
  FACT_CHECK: { label: 'Fact', color: '#fca5a5', bg: 'rgba(252,165,165,0.12)', icon: '🔍' },
  ACTION_ITEM: { label: 'Action', color: '#c4b5fd', bg: 'rgba(196,181,253,0.12)', icon: '📌' },
};

function SuggestionCard({ suggestion, onClick }) {
  const meta = TYPE_META[suggestion.type] || TYPE_META['TALKING_POINT'];
  return (
    <button
      className="suggestion-card"
      onClick={() => onClick(suggestion)}
      style={{ '--card-color': meta.color, '--card-bg': meta.bg }}
    >
      <div className="card-badge">
        <span className="badge-icon">{meta.icon}</span>
        <span className="badge-label" style={{ color: meta.color }}>{meta.label}</span>
      </div>
      <p className="card-preview">{suggestion.preview}</p>
    </button>
  );
}

function SuggestionBatch({ batch, index, total, onCardClick }) {
  const isLatest = index === 0;
  return (
    <div className={`suggestion-batch ${isLatest ? 'batch-latest' : 'batch-old'}`}>
      <div className="batch-header">
        <span className="batch-label">{isLatest ? '● Now' : `↑ ${batch.timestamp}`}</span>
      </div>
      <div className="batch-cards">
        {batch.suggestions.map((s, i) => (
          <SuggestionCard key={i} suggestion={s} onClick={onCardClick} />
        ))}
      </div>
    </div>
  );
}

export default function SuggestionsPanel({ batches, isLoading, onCardClick }) {
  return (
    <div className="panel suggestions-panel">
      <div className="panel-header">
        <h2>Live Suggestions</h2>
        {isLoading && <span className="loading-badge">Thinking…</span>}
      </div>

      <div className="suggestions-body">
        {batches.length === 0 && !isLoading && (
          <div className="empty-state">
            <div className="empty-icon">✨</div>
            <p>Suggestions appear here as you speak.</p>
            <p className="hint">3 new suggestions every 30 seconds.</p>
          </div>
        )}

        {batches.map((batch, i) => (
          <SuggestionBatch
            key={batch.id}
            batch={batch}
            index={i}
            total={batches.length}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </div>
  );
}
