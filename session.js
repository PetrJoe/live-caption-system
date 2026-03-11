(function () {
  const SESSION_PREFIX = 'caption_session_';
  const ACTIVE_SESSION_KEY = 'active_caption_session';
  const EXPIRATION_MS = 24 * 60 * 60 * 1000; // 24 hours

  function generateUuid() {
    // RFC4122 version 4 compliant random UUID
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const rand = (crypto.getRandomValues(new Uint8Array(1))[0] & 15) >> 0;
      const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
      return value.toString(16);
    });
  }

  function getSessionKey(sessionId) {
    return `${SESSION_PREFIX}${sessionId}`;
  }

  function saveSession(session) {
    localStorage.setItem(getSessionKey(session.session_id), JSON.stringify(session));
  }

  function loadSession(sessionId) {
    try {
      const raw = localStorage.getItem(getSessionKey(sessionId));
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('Unable to parse session from localStorage', error);
      return null;
    }
  }

  function removeSession(sessionId) {
    localStorage.removeItem(getSessionKey(sessionId));
    if (localStorage.getItem(ACTIVE_SESSION_KEY) === sessionId) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  }

  function createSession(sessionId) {
    const now = Date.now();
    const id = sessionId || generateUuid();
    const session = {
      session_id: id,
      created_at: now,
      expires_at: now + EXPIRATION_MS,
      latest_caption: '',
      previous_caption: '',
      status: 'active'
    };
    saveSession(session);
    localStorage.setItem(ACTIVE_SESSION_KEY, id);
    return session;
  }

  function getActiveSessionId() {
    return localStorage.getItem(ACTIVE_SESSION_KEY);
  }

  function setActiveSessionId(sessionId) {
    if (sessionId) {
      localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
    } else {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    }
  }

  function loadActiveSession() {
    const sessionId = getActiveSessionId();
    if (!sessionId) {
      return null;
    }
    const session = loadSession(sessionId);
    if (!session) {
      setActiveSessionId(null);
    }
    return session;
  }

  function isExpired(session) {
    if (!session) {
      return true;
    }
    return Date.now() >= session.expires_at;
  }

  window.CaptionSession = {
    createSession,
    loadSession,
    loadActiveSession,
    saveSession,
    removeSession,
    isExpired
  };
})();
