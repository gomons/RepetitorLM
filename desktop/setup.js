const download = document.querySelector('#download');
const cancel = document.querySelector('#cancel');
const progress = document.querySelector('#progress');
const message = document.querySelector('#message');

async function refresh() {
  try {
    const response = await fetch('/download/status');
    if (!response.ok) throw Error('Could not get download status.');
    const state = await response.json();
    if (state.ready) return location.reload();
    download.hidden = state.downloading;
    cancel.hidden = progress.hidden = !state.downloading;
    const percent = Math.floor(100 * state.received / state.size);
    progress.value = percent;
    message.textContent = state.downloading
      ? (percent === 100 ? 'Verifying the model…' : 'Downloading… ' + percent + '%')
      : state.error;
    message.hidden = !message.textContent;
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
  }
  setTimeout(refresh, 500);
}

for (const [button, action] of [[download, 'start'], [cancel, 'cancel']]) {
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const response = await fetch('/download/' + action, { method: 'POST' });
      if (!response.ok) throw Error('Could not ' + action + ' the download.');
    } catch (error) {
      message.textContent = error.message;
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}
const useOllama = document.querySelector('#useOllama');
useOllama.onclick = async () => {
  useOllama.disabled = true;
  try {
    const response = await fetch('/desktop/backend', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: 'ollama' })
    });
    if (!response.ok) throw Error('Could not switch to Ollama.');
    location.reload();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    useOllama.disabled = false;
  }
};
refresh();
