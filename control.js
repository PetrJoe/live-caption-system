(function () {
  const sessionIdEl = document.getElementById('session-id');
  const expiresEl = document.getElementById('session-expires');
  const statusEl = document.getElementById('status-text');
  const previewEl = document.getElementById('preview-caption');
  const previousEl = document.getElementById('preview-previous');
  const sessionIdCopyEl = document.getElementById('session-id-copy');
  const regenBtn = document.getElementById('regen-session');
  const startBtn = document.getElementById('start-listen');
  const stopBtn = document.getElementById('stop-listen');
  const manualInput = document.getElementById('manual-caption');
  const manualBtn = document.getElementById('apply-manual');
  const manualNotice = document.getElementById('manual-status');
  const overlayLinkCode = document.getElementById('overlay-link');
  const overlayLinkAnchor = document.getElementById('overlay-link-anchor');

  if (!sessionIdEl || !previewEl) {
    return;
  }

  let session = initializeSession();
  let listening = false;

  function initializeSession(forceNew = false) {
    const active = CaptionSession.loadActiveSession();
    if (forceNew && active) {
      CaptionSession.removeSession(active.session_id);
    }

    if (forceNew || !active || CaptionSession.isExpired(active)) {
      if (active && CaptionSession.isExpired(active)) {
        CaptionSession.removeSession(active.session_id);
      }
      return CaptionSession.createSession();
    }

    return active;
  }

  function persistSession(updatedSession) {
    session = updatedSession;
    CaptionSession.saveSession(session);
    updateDisplay();
  }

  function updateDisplay() {
    if (!session) {
      return;
    }
    sessionIdEl.textContent = session.session_id;
    if (sessionIdCopyEl) {
      sessionIdCopyEl.textContent = session.session_id;
    }
    if (overlayLinkCode) {
      const url = `${window.location.origin}/overlay.html?session=${session.session_id}`;
      overlayLinkCode.textContent = url;
      if (overlayLinkAnchor) {
        overlayLinkAnchor.href = url;
      }
    }
    expiresEl.textContent = new Date(session.expires_at).toLocaleString();
    previewEl.textContent = session.latest_caption || 'Waiting for the first caption...';
    previousEl.textContent = session.previous_caption || '';
    statusEl.textContent = listening ? 'Listening...' : 'Idle';
    startBtn.disabled = listening;
    stopBtn.disabled = !listening;
  }

  function applyCaption(value) {
    if (!session) {
      return;
    }
    const updated = {
      ...session,
      previous_caption: session.latest_caption,
      latest_caption: value.trim(),
      status: 'active'
    };
    persistSession(updated);
  }

  regenBtn?.addEventListener('click', () => {
    session = initializeSession(true);
    updateDisplay();
  });

  startBtn?.addEventListener('click', () => {
    if (!CaptionSpeech.supported) {
      statusEl.textContent = 'Speech recognition not supported.';
      return;
    }
    CaptionSpeech.start((value) => {
      if (value) {
        applyCaption(value);
      }
    }, {
      onError(error) {
        statusEl.textContent = `Speech error: ${error}`;
      },
      onStatus(state) {
        if (state === 'started') {
          listening = true;
        }
        if (state === 'stopped' || state === 'error') {
          listening = false;
        }
        updateDisplay();
      }
    });
  });

  stopBtn?.addEventListener('click', () => {
    CaptionSpeech.stop();
  });

  manualBtn?.addEventListener('click', () => {
    const value = manualInput?.value || '';
    if (!value.trim()) {
      manualNotice.textContent = 'Type a caption before submitting.';
      return;
    }
    manualNotice.textContent = 'Caption applied.';
    applyCaption(value);
    manualInput.value = '';
  });

  updateDisplay();
})();
