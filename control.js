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
  const languageDetectionEl = document.getElementById('language-detection-status');
  const languageConfidenceEl = document.getElementById('language-confidence');
  const translationStatusEl = document.getElementById('translation-status');
  const translationDirectionEl = document.getElementById('translation-direction');
  const previewOriginalEl = document.getElementById('preview-original');
  const previewTranslatedEl = document.getElementById('preview-translated');
  const translationErrorEl = document.getElementById('translation-error');
  const languageOverrideSelect = document.getElementById('language-override');
  const languageOverrideIndicator = document.getElementById('override-indicator');
  const previewOriginalContainer = document.getElementById('preview-original-container');
  const previewTranslatedContainer = document.getElementById('preview-translated-container');
  const compatibilityWarningEl = document.getElementById('compatibility-warning');
  const translationUnavailableEl = document.getElementById('translation-unavailable');
  const LANGUAGE_PREFERENCE_KEY = 'caption_language_preference';
  const LANGUAGE_OVERRIDE_KEY = 'caption_language_override';
  const DEFAULT_LANGUAGE = 'en-US';

  const languageNames = {
    'en-US': 'English (US)',
    'es-ES': 'Español (España)',
    'fr-FR': 'Français (France)',
    'pt-BR': 'Português (Brasil)',
    'de-DE': 'Deutsch (Deutschland)',
    'yo-NG': 'Yoruba (Nigeria)'
  };

  let translationAvailable = true;
  let translationUnavailableMessage = '';

  function checkBrowserCompatibility() {
    const issues = [];

    if (!window.fetch) {
      issues.push('Fetch API');
    }

    if (!window.localStorage) {
      issues.push('localStorage');
    }

    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      issues.push('Speech Recognition');
    }

    if (issues.length > 0) {
      if (compatibilityWarningEl) {
        compatibilityWarningEl.textContent = `Not supported: ${issues.join(', ')}. Some features may not work.`;
        compatibilityWarningEl.style.display = 'block';
      }
      return false;
    }

    return true;
  }

  async function checkTranslationService() {
    if (!window.fetch) {
      translationAvailable = false;
      translationUnavailableMessage = 'Translation unavailable: Fetch API not supported';
      return false;
    }

    try {
      const available = await CaptionTranslator.isAvailable();
      if (!available) {
        translationAvailable = false;
        translationUnavailableMessage = 'Translation service is currently unavailable';
      }
      return available;
    } catch (error) {
      translationAvailable = false;
      translationUnavailableMessage = 'Translation service unavailable';
      return false;
    }
  }

  function updateTranslationUnavailableDisplay() {
    if (translationUnavailableEl) {
      if (!translationAvailable) {
        translationUnavailableEl.textContent = translationUnavailableMessage;
        translationUnavailableEl.style.display = 'inline';
      } else {
        translationUnavailableEl.style.display = 'none';
      }
    }
  }

  const isCompatible = checkBrowserCompatibility();
  if (isCompatible) {
    checkTranslationService().then(() => {
      updateTranslationUnavailableDisplay();
    });
  }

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

  function initLanguageOverride() {
    const saved = localStorage.getItem(LANGUAGE_OVERRIDE_KEY);
    if (saved && saved !== 'auto') {
      CaptionLanguageDetector.setManualOverride(saved);
    }
    if (languageOverrideSelect) {
      languageOverrideSelect.value = saved || 'auto';
      languageOverrideSelect.addEventListener('change', () => {
        const value = languageOverrideSelect.value;
        if (value === 'auto') {
          CaptionLanguageDetector.clearManualOverride();
          localStorage.setItem(LANGUAGE_OVERRIDE_KEY, 'auto');
        } else {
          CaptionLanguageDetector.setManualOverride(value);
          localStorage.setItem(LANGUAGE_OVERRIDE_KEY, value);
        }
        updateDisplay();
      });
    }
  }

  initLanguageOverride();

  async function processTranslation(text) {
    if (!translationAvailable) {
      const detection = CaptionLanguageDetector.detect(text);
      const sessionWithLang = CaptionSession.addLanguageHistoryEntry(session, detection);
      const updatedSession = CaptionSession.updateLanguageMetadata(sessionWithLang, {
        detected_language: detection.language,
        translation_confidence: detection.confidence,
        original_text: text
      });
      session = updatedSession;
      CaptionSession.saveSession(session);
      updateDisplay();
      return { translated: text, detection, skipped: true, reason: 'unavailable' };
    }

    const detection = CaptionLanguageDetector.detect(text);
    
    const sessionWithLang = CaptionSession.addLanguageHistoryEntry(session, detection);
    const updatedSession = CaptionSession.updateLanguageMetadata(sessionWithLang, {
      detected_language: detection.language,
      translation_confidence: detection.confidence,
      original_text: text,
      manual_override: CaptionLanguageDetector.getManualOverride()
    });
    
    session = updatedSession;
    CaptionSession.saveSession(session);
    updateDisplay();

    const isEnglish = detection.language === 'en-US' || detection.language === 'en';
    const shouldTranslate = !isEnglish && detection.confidence >= 0.7;

    if (shouldTranslate) {
      const sessionWithActive = CaptionSession.updateLanguageMetadata(session, {
        translation_active: true
      });
      session = sessionWithActive;
      CaptionSession.saveSession(session);
      updateDisplay();

      try {
        const translated = await CaptionTranslator.translate(text, detection.language, 'en-US');
        
        const finalSession = CaptionSession.updateLanguageMetadata(session, {
          translation_active: false,
          latest_caption: translated,
          original_text: text
        });
        session = finalSession;
        CaptionSession.saveSession(session);
        updateDisplay();
        return { translated, detection };
      } catch (error) {
        console.error('Translation error:', error);
        const errorSession = CaptionSession.updateLanguageMetadata(session, {
          translation_active: false,
          translation_errors: (session.translation_errors || 0) + 1
        });
        session = errorSession;
        CaptionSession.saveSession(session);
        updateDisplay();
        return { translated: text, detection, error };
      }
    } else {
      return { translated: text, detection, skipped: true };
    }
  }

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

    if (languageDetectionEl && session.detected_language) {
      const detectedLabel = languageNames[session.detected_language] || session.detected_language;
      languageDetectionEl.textContent = detectedLabel;
      languageDetectionEl.style.display = 'inline';
    }

    if (languageConfidenceEl && session.translation_confidence !== undefined) {
      const confidencePercent = Math.round(session.translation_confidence * 100);
      languageConfidenceEl.textContent = `${confidencePercent}%`;
      if (session.translation_confidence > 0.9) {
        languageConfidenceEl.className = 'confidence-high';
      } else if (session.translation_confidence >= 0.7) {
        languageConfidenceEl.className = 'confidence-medium';
      } else {
        languageConfidenceEl.className = 'confidence-low';
      }
    }

    if (translationStatusEl) {
      translationStatusEl.style.display = session.translation_active ? 'inline' : 'none';
    }

    if (translationDirectionEl && session.detected_language) {
      if (session.detected_language !== 'en-US' && session.translation_active) {
        const source = languageNames[session.detected_language] || session.detected_language;
        translationDirectionEl.textContent = `${source} → English`;
        translationDirectionEl.style.display = 'inline';
      } else {
        translationDirectionEl.style.display = 'none';
      }
    }

    if (previewOriginalEl && session.original_text) {
      previewOriginalEl.textContent = session.original_text;
      const showOriginal = session.original_text !== session.latest_caption && session.original_text.length > 0;
      previewOriginalContainer.style.display = showOriginal ? 'block' : 'none';
      previewOriginalEl.style.display = showOriginal ? 'block' : 'none';
    }

    if (previewTranslatedEl && session.original_text) {
      previewTranslatedEl.textContent = session.latest_caption;
      const showTranslated = session.original_text !== session.latest_caption && session.original_text.length > 0;
      previewTranslatedContainer.style.display = showTranslated ? 'block' : 'none';
      previewTranslatedEl.style.display = showTranslated ? 'block' : 'none';
    }

    if (translationErrorEl && session.translation_errors > 0) {
      translationErrorEl.textContent = `Translation errors: ${session.translation_errors}`;
      translationErrorEl.style.display = 'inline';
    } else if (translationErrorEl) {
      translationErrorEl.style.display = 'none';
    }

    const override = CaptionLanguageDetector.getManualOverride();
    if (languageOverrideIndicator) {
      languageOverrideIndicator.style.display = override ? 'inline' : 'none';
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
    processTranslation(value.trim());
  }

  function applyManualCaption(value) {
    if (!session) {
      return;
    }
    const updated = {
      ...session,
      previous_caption: session.latest_caption,
      latest_caption: value.trim(),
      status: 'active',
      original_text: value.trim()
    };
    persistSession(updated);
    processTranslation(value.trim());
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
    applyManualCaption(value);
    manualInput.value = '';
  });

  updateDisplay();
})();
