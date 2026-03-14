(function () {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get('session');
  const messageEl = document.getElementById('overlay-message');
  const captionEl = document.getElementById('overlay-caption');
  const previousEl = document.getElementById('overlay-previous');

  function renderMessage(text) {
    if (messageEl) {
      messageEl.textContent = text;
    }
  }

  function renderCaption(session) {
    if (!captionEl || !session) {
      return;
    }
    const displayText = session.latest_caption || session.original_text || 'Waiting for captions';
    captionEl.textContent = displayText;
    previousEl.textContent = session.previous_caption || '';
    captionEl.classList.add('caption-transition');
  }

  function fetchSession() {
    if (!sessionId) {
      return null;
    }
    return window.CaptionSession.loadSession(sessionId);
  }

  function refresh() {
    const session = fetchSession();
    if (!session) {
      renderMessage('Session not found or expired. Start a new stream.');
      if (captionEl) {
        captionEl.textContent = '';
        captionEl.classList.remove('caption-transition');
      }
      return;
    }
    renderMessage(`Session ${session.session_id}`);
    renderCaption(session);
  }

  if (!sessionId) {
    renderMessage('Missing session identifier. Append ?session=<UUID>');
  } else {
    refresh();
    const poller = setInterval(refresh, 400);
    window.addEventListener('storage', (event) => {
      if (event.key && event.key.includes(sessionId)) {
        refresh();
      }
    });
    window.addEventListener('beforeunload', () => clearInterval(poller));
  }
})();
