// Ollama sends newline-delimited JSON; network chunks may split any character.
async function readTranslationStream(response, onText) {
  if (!response.ok) {
    let detail;
    try { detail = (await response.json())?.error; } catch {}
    const status = 'HTTP ' + response.status;
    throw Error(detail ? status + ': ' + detail : status);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '', text = '', done = false, reason;
  function consume(line) {
    if (!line.trim()) return;
    const data = JSON.parse(line);
    if (data.error) throw Error(data.error);
    if (data.message?.content) {
      text += data.message.content;
      onText(text);
    }
    if (data.done) { done = true; reason = data.done_reason; }
  }
  try {
    while (true) {
      const chunk = await reader.read();
      pending += decoder.decode(chunk.value, {stream: !chunk.done});
      let newline;
      while ((newline = pending.indexOf('\n')) !== -1) {
        consume(pending.slice(0, newline));
        pending = pending.slice(newline + 1);
      }
      if (chunk.done) break;
    }
    consume(pending);
    if (!done) throw Error('Connection ended before translation completed.');
    if (reason === 'length') throw Error('Translation incomplete: token limit reached.');
    if (!text.trim()) throw Error('The model returned no answer.');
    return text;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
