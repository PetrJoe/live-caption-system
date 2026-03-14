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
  const languageSelect = document.getElementById('language-select');
  const languageDisplayEl = document.getElementById('language-display');
  const LANGUAGE_PREFERENCE_KEY = 'caption_language_preference';
  const DEFAULT_LANGUAGE = 'en-US';
  const languageNames = {
    'en-US': 'English (US)',
    'es-ES': 'Español (España)',
    'fr-FR': 'Français (France)',
    'pt-BR': 'Português (Brasil)',
    'de-DE': 'Deutsch (Deutschland)'
  };

  if (!sessionIdEl || !previewEl) {
    return;
  }

  let session = initializeSession();
  let preferredLanguage = DEFAULT_LANGUAGE;
  let listening = false;

  function initLanguageSelection() {
    const saved = localStorage.getItem(LANGUAGE_PREFERENCE_KEY);
    if (saved) {
      preferredLanguage = saved;
    }
    if (languageSelect) {
      languageSelect.value = preferredLanguage;
      languageSelect.addEventListener('change', () => {
        preferredLanguage = languageSelect.value || DEFAULT_LANGUAGE;
        localStorage.setItem(LANGUAGE_PREFERENCE_KEY, preferredLanguage);
        updateDisplay();
      });
    }
  }

  initLanguageSelection();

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
    const activeLanguage = languageSelect?.value || preferredLanguage;
    const languageLabel = languageNames[activeLanguage] || activeLanguage;
    preferredLanguage = activeLanguage;
    statusEl.textContent = listening
      ? `Status: Listening (${languageLabel})`
      : `Status: Idle (${languageLabel})`;
    if (languageDisplayEl) {
      languageDisplayEl.textContent = languageLabel;
    }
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
    const selectedLanguage = languageSelect?.value || preferredLanguage;
    preferredLanguage = selectedLanguage;
    localStorage.setItem(LANGUAGE_PREFERENCE_KEY, selectedLanguage);
    CaptionSpeech.start((value) => {
      if (value) {
        applyCaption(value);
      }
    }, {
      language: selectedLanguage,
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
