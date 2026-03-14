(function () {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;

  function createRecognition(onResult, onError, onStatus, language) {
    const instance = new SpeechRecognition();
    if (language) {
      instance.lang = language;
    }
    instance.continuous = true;
    instance.interimResults = true;
    instance.maxAlternatives = 1;

    instance.onstart = () => {
      listening = true;
      onStatus?.('started');
    };

    instance.onend = () => {
      listening = false;
      recognition = null;
      onStatus?.('stopped');
    };

    instance.onerror = (event) => {
      onError?.(event.error || 'unknown');
      onStatus?.('error');
    };

    instance.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      onResult?.(transcript.trim());
    };

    return instance;
  }

  function start(onResult, handlers = {}) {
    if (!SpeechRecognition) {
      handlers.onError?.('SpeechRecognition not supported');
      return;
    }
    if (listening && recognition) {
      return;
    }
    const { language } = handlers;
    recognition = createRecognition(onResult, handlers.onError, handlers.onStatus, language);
    recognition.start();
  }

  function stop() {
    if (recognition) {
      recognition.stop();
    }
  }

  window.CaptionSpeech = {
    start,
    stop,
    isListening: () => listening,
    supported: Boolean(SpeechRecognition)
  };
})();
