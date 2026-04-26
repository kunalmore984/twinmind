export function exportSession({ transcript, suggestionBatches, chatHistory }) {
  const timestamp = new Date().toISOString();

  const session = {
    exportedAt: timestamp,
    transcript: {
      fullText: transcript,
      wordCount: transcript.split(/\s+/).filter(Boolean).length,
    },
    suggestionBatches: suggestionBatches.map((batch, i) => ({
      batchNumber: i + 1,
      timestamp: batch.timestamp,
      suggestions: batch.suggestions,
    })),
    chatHistory: chatHistory.map((msg) => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
    })),
  };

  const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `twinmind-session-${timestamp.slice(0, 19).replace(/:/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportSessionText({ transcript, suggestionBatches, chatHistory }) {
  const lines = [];
  const timestamp = new Date().toISOString();

  lines.push(`TWINMIND SESSION EXPORT`);
  lines.push(`Exported: ${timestamp}`);
  lines.push('');
  lines.push('='.repeat(60));
  lines.push('TRANSCRIPT');
  lines.push('='.repeat(60));
  lines.push(transcript || '(no transcript)');
  lines.push('');

  lines.push('='.repeat(60));
  lines.push('SUGGESTION BATCHES');
  lines.push('='.repeat(60));
  suggestionBatches.forEach((batch, i) => {
    lines.push(`\n--- Batch ${i + 1} | ${batch.timestamp} ---`);
    batch.suggestions.forEach((s, j) => {
      lines.push(`\n${j + 1}. [${s.type}] ${s.preview}`);
      lines.push(`   ${s.detail}`);
    });
  });

  lines.push('');
  lines.push('='.repeat(60));
  lines.push('CHAT HISTORY');
  lines.push('='.repeat(60));
  chatHistory.forEach((msg) => {
    lines.push(`\n[${msg.timestamp}] ${msg.role.toUpperCase()}:`);
    lines.push(msg.content);
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `twinmind-session-${timestamp.slice(0, 19).replace(/:/g, '-')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
