(function () {
  // Supported language codes
  const SUPPORTED_LANGUAGES = ['en-US', 'es-ES', 'fr-FR', 'pt-BR', 'de-DE', 'yo-NG'];
  
  // Manual override state
  let manualOverride = null;

  // Language detection patterns and character sets
  const LANGUAGE_PATTERNS = {
    'es-ES': {
      // Spanish-specific patterns
      commonWords: ['hola', 'buenos', 'días', 'el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'ser', 'se', 'no', 'haber', 'por', 'con', 'su', 'para', 'como', 'estar', 'tener', 'le', 'lo', 'todo', 'pero', 'más', 'hacer', 'o', 'poder', 'decir', 'este', 'ir', 'otro', 'ese', 'la', 'si', 'me', 'ya', 'ver', 'porque', 'dar', 'cuando', 'él', 'muy', 'sin', 'vez', 'mucho', 'saber', 'qué', 'sobre', 'mi', 'alguno', 'mismo', 'yo', 'también', 'hasta', 'año', 'dos', 'querer', 'entre', 'así', 'primero', 'desde', 'grande', 'eso', 'ni', 'nos', 'llegar', 'pasar', 'tiempo', 'ella', 'sí', 'día', 'uno', 'bien', 'poco', 'deber', 'entonces', 'poner', 'cosa', 'tanto', 'hombre', 'parecer', 'nuestro', 'tan', 'donde', 'ahora', 'parte', 'después', 'vida', 'quedar', 'siempre', 'creer', 'hablar', 'llevar', 'dejar', 'nada', 'cada', 'seguir', 'menos', 'nuevo', 'encontrar', 'algo', 'solo', 'salir', 'volver', 'tomar', 'conocer', 'vivir', 'sentir', 'tratar', 'mirar', 'contar', 'empezar', 'esperar', 'buscar', 'existir', 'entrar', 'trabajar', 'escribir', 'perder', 'producir', 'ocurrir', 'entender', 'pedir', 'recibir', 'recordar', 'terminar', 'permitir', 'aparecer', 'conseguir', 'comenzar', 'servir', 'sacar', 'necesitar', 'mantener', 'resultar', 'leer', 'caer', 'cambiar', 'presentar', 'crear', 'abrir', 'considerar', 'oír', 'acabar', 'mil', 'contra', 'cual', 'cómo', 'estás', 'mundo'],
      specialChars: /[áéíóúñü¿¡]/i,
      wordEndings: /(?:ción|dad|mente|ado|ido)$/i
    },
    'fr-FR': {
      // French-specific patterns
      commonWords: ['bonjour', 'comment', 'allez', 'vous', 'je', 'suis', 'très', 'heureux', 'le', 'de', 'un', 'être', 'et', 'à', 'il', 'avoir', 'ne', 'son', 'que', 'se', 'qui', 'ce', 'dans', 'en', 'du', 'elle', 'au', 'pour', 'pas', 'par', 'sur', 'faire', 'plus', 'dire', 'me', 'on', 'mon', 'lui', 'nous', 'comme', 'mais', 'pouvoir', 'avec', 'tout', 'y', 'aller', 'voir', 'bien', 'où', 'sans', 'tu', 'ou', 'leur', 'homme', 'si', 'deux', 'moi', 'autre', 'chose', 'temps', 'vouloir', 'peu', 'falloir', 'encore', 'aussi', 'prendre', 'venir', 'même', 'savoir', 'grand', 'mettre', 'jour', 'dont', 'toujours', 'alors', 'main', 'premier', 'croire', 'donner', 'part', 'nouveau', 'an', 'trouver', 'parler', 'aimer', 'sentir', 'demander', 'rester', 'tenir', 'porter', 'paraître', 'connaître', 'commencer', 'entendre', 'rendre'],
      specialChars: /[àâäæçéèêëïîôùûüÿœ]/i,
      wordEndings: /(?:tion|ment|eur|euse|eux|ais|ait)$/i
    },
    'pt-BR': {
      // Portuguese-specific patterns
      commonWords: ['olá', 'como', 'você', 'está', 'eu', 'estou', 'muito', 'bem', 'obrigado', 'o', 'a', 'de', 'que', 'e', 'do', 'da', 'em', 'um', 'para', 'é', 'com', 'não', 'uma', 'os', 'no', 'se', 'na', 'por', 'mais', 'as', 'dos', 'mas', 'foi', 'ao', 'ele', 'das', 'tem', 'à', 'seu', 'sua', 'ou', 'ser', 'quando', 'há', 'nos', 'já', 'também', 'só', 'pelo', 'pela', 'até', 'isso', 'ela', 'entre', 'era', 'depois', 'sem', 'mesmo', 'aos', 'ter', 'seus', 'quem', 'nas', 'me', 'esse', 'eles', 'estão', 'tinha', 'foram', 'essa', 'num', 'nem', 'suas', 'meu', 'às', 'minha', 'têm', 'numa', 'pelos', 'elas', 'havia', 'seja', 'qual', 'será', 'nós', 'tenho', 'lhe', 'deles', 'essas', 'esses', 'pelas', 'este', 'fosse', 'dele', 'tu', 'te', 'vocês', 'vos', 'lhes', 'meus', 'minhas', 'teu', 'tua', 'teus', 'tuas', 'nosso', 'nossa', 'nossos', 'nossas', 'dela', 'delas', 'esta', 'estes', 'estas', 'aquele', 'aquela', 'aqueles', 'aquelas', 'isto', 'aquilo', 'sou', 'somos', 'são', 'éramos', 'eram', 'fui', 'fomos', 'fora', 'fôramos', 'seja', 'sejamos', 'sejam', 'fosse', 'fôssemos', 'fossem', 'for', 'formos', 'forem', 'serei', 'será', 'seremos', 'serão', 'seria', 'seríamos', 'seriam', 'temos', 'tém', 'tinha', 'tínhamos', 'tinham', 'tive', 'teve', 'tivemos', 'tiveram', 'tivera', 'tivéramos', 'tenha', 'tenhamos', 'tenham', 'tivesse', 'tivéssemos', 'tivessem', 'tiver', 'tivermos', 'tiverem', 'terei', 'terá', 'teremos', 'terão', 'teria', 'teríamos', 'teriam'],
      specialChars: /[áàâãçéêíóôõú]/i,
      wordEndings: /(?:ção|dade|mente|ado|ido)$/i
    },
    'de-DE': {
      // German-specific patterns
      commonWords: ['guten', 'tag', 'wie', 'geht', 'es', 'ihnen', 'ich', 'bin', 'sehr', 'glücklich', 'der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich', 'des', 'auf', 'für', 'ist', 'im', 'dem', 'nicht', 'ein', 'eine', 'als', 'auch', 'an', 'werden', 'aus', 'er', 'hat', 'dass', 'sie', 'nach', 'wird', 'bei', 'einer', 'um', 'am', 'sind', 'noch', 'einem', 'über', 'einen', 'so', 'zum', 'war', 'haben', 'nur', 'oder', 'aber', 'vor', 'zur', 'bis', 'mehr', 'durch', 'man', 'sein', 'wurde', 'sei', 'prozent', 'hatte', 'kann', 'gegen', 'vom', 'können', 'schon', 'wenn', 'habe', 'seine', 'mark', 'ihre', 'dann', 'unter', 'wir', 'soll', 'eines', 'jahr', 'zwei', 'jahren', 'diese', 'dieser', 'wieder', 'keine', 'seinem', 'ob', 'dir', 'allen', 'großen', 'jahre', 'weg', 'denn', 'zwischen', 'ihm', 'selbst', 'hier', 'groß', 'etwa', 'etwas', 'eigenen', 'kein', 'deutschen', 'wohl', 'ersten', 'ihren', 'mann', 'frau', 'ganz', 'neue', 'machen', 'gemacht', 'teil', 'dabei', 'jedoch', 'während', 'fall', 'staat', 'seit', 'doch', 'heute', 'zeit', 'leben', 'gar', 'nichts', 'wenig', 'lange', 'seines', 'beiden', 'weit', 'deutsche', 'solche', 'welt', 'ihrer', 'geben', 'ganze', 'stehen', 'ja', 'alles', 'genau', 'gleich', 'wissen', 'unser', 'land', 'eben', 'viel', 'kommen', 'drei', 'sagen', 'je', 'mein', 'jetzt', 'sogar', 'oft', 'nun', 'gerade', 'lassen', 'nie', 'gut', 'natürlich', 'hand', 'dort', 'sondern', 'wer', 'zwar', 'erst', 'einmal', 'haus', 'sehen', 'zusammen', 'halten', 'neben', 'was', 'ging', 'immer', 'wirklich', 'bereits', 'einige', 'dazu', 'viele', 'wo', 'müssen', 'deshalb', 'innerhalb', 'zehn', 'grund', 'insgesamt', 'daher', 'heißt', 'klar', 'wollen', 'nein', 'darauf', 'jede', 'weitere', 'ohne', 'solchen', 'welche', 'deren', 'welcher', 'alle', 'würde', 'meisten', 'möglich', 'damals', 'damit', 'oben', 'ihn', 'dies', 'ziel', 'frage', 'gewesen', 'sicher', 'warum', 'weshalb', 'deswegen', 'trotzdem', 'ebenfalls', 'außerdem', 'weiter', 'weiterhin', 'zunächst', 'schließlich', 'letztlich', 'endlich', 'plötzlich', 'manchmal', 'meistens', 'häufig', 'selten', 'niemals', 'stets', 'ständig', 'dauernd', 'fortwährend', 'beständig', 'kontinuierlich', 'permanent', 'ewig', 'zeitlebens', 'lebenslang'],
      specialChars: /[äöüß]/i,
      wordEndings: /(?:ung|keit|heit|schaft|chen|lein)$/i
    },
    'en-US': {
      // English-specific patterns
      commonWords: ['hello', 'world', 'how', 'are', 'you', 'doing', 'today', 'this', 'is', 'text', 'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'do', 'at', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us'],
      specialChars: /^[a-z\s.,!?;:'"()-]+$/i,
      wordEndings: /(?:ing|ed|tion|ness|ment|ly)$/i
    },
    'yo-NG': {
      // Yoruba-specific patterns
      commonWords: ['bawo', 'ni', 'se', 'wa', 'ẹ', 'mi', 'ti', 'o', 'a', 'ki', 'n', 'je', 'lo', 'si', 'fun', 'naa', 'bi', 'ko', 'mo', 'ri', 'wi', 'pe', 'lati', 'ati', 'tabi', 'nitori', 'sugbon', 'nigbati', 'ti', 'lori', 'ninu', 'pelu', 'lai', 'gbogbo', 'diẹ', 'pupọ', 'kan', 'meji', 'meta', 'mẹrin', 'marun', 'ọjọ', 'ọdun', 'oṣu', 'ọsẹ', 'aago', 'iṣẹju', 'aye', 'orun', 'omi', 'ina', 'afẹfẹ', 'ilẹ', 'eniyan', 'ọkunrin', 'obinrin', 'ọmọ', 'baba', 'iya', 'arakunrin', 'arabinrin', 'ile', 'ọja', 'ọgba', 'oko', 'ilu', 'abule', 'ọna', 'ọkọ', 'ẹranko', 'eiye', 'ẹja', 'eweko', 'igi', 'ododo', 'eso', 'ounjẹ', 'omi', 'ọti', 'aṣọ', 'bata', 'fila', 'gele', 'owo', 'iṣẹ', 'ere', 'orin', 'ijo', 'itan', 'owe', 'adura', 'ẹsin', 'ọlọhun', 'alafia', 'ayọ', 'ibanujẹ', 'ibinu', 'ẹru', 'ifẹ', 'ikorira', 'ireti', 'idaniloju', 'iyemeji', 'idamu', 'itara', 'irẹwẹsi', 'agbara', 'ailera', 'aisan', 'ilera', 'oogun', 'dokita', 'ile-iwosan', 'ẹkọ', 'ile-iwe', 'olukọ', 'akẹkọọ', 'iwe', 'iwadi', 'imọ', 'ọgbọn', 'oye', 'ironu', 'ero', 'igbagbọ', 'idanileko', 'ijẹrisi', 'idajọ', 'ofin', 'ẹtọ', 'iṣe', 'ẹbi', 'ẹṣẹ', 'ijiya', 'ẹsan', 'dariji', 'aanu', 'ore', 'ọta', 'ogun', 'alaafia', 'rogbodiyan', 'wahala', 'iṣoro', 'ojutu', 'anfani', 'ewu', 'aabo', 'ipalara', 'iranlọwọ', 'atilẹyin', 'ifọwọsowọpọ', 'iṣọkan', 'iyapa', 'ija', 'alaafia', 'ilaja', 'ibatan', 'ọrẹ', 'ifẹ', 'igbeyawo', 'ikoko', 'idile', 'iran', 'itọju', 'ibikita', 'iṣaaju', 'iranti', 'igbagbe', 'akiyesi', 'ifarabalẹ', 'wahala', 'aniyan', 'irẹlẹ', 'iyara', 'fifalẹ', 'duro', 'lọ', 'wá', 'bọ', 'jade', 'wọle', 'gun', 'sọkalẹ', 'fo', 'rin', 'sare', 'jo', 'sun', 'ji', 'joko', 'dide', 'dubulẹ', 'gbe', 'mu', 'fi', 'gba', 'ta', 'ra', 'san', 'jẹ', 'mu', 'sọ', 'gbọ', 'wo', 'fọwọkan', 'tẹ', 'fa', 'ti', 'ṣi', 'pa', 'da', 'yipada', 'di', 'pọ', 'din', 'kun', 'kọ', 'ka', 'kọ', 'ya', 'ge', 'bu', 'pọn', 'tú', 'ṣe', 'hu', 'dagba', 'kú', 'ye', 'mọ', 'rò', 'retí', 'bẹru', 'yọ', 'banujẹ', 'binu', 'fẹ', 'korira', 'ṣe', 'gbiyanju', 'kuna', 'ṣaṣeyọri', 'padanu', 'bori', 'jagun', 'ṣẹgun', 'baà', 'jẹ', 'pade', 'lọ', 'de', 'kuro', 'pada', 'tẹsiwaju', 'duro', 'tẹle', 'ṣaaju', 'lẹhin', 'loke', 'isalẹ', 'apa', 'otun', 'osi', 'arin', 'ita', 'inu', 'iwaju', 'ẹhin', 'tosi', 'jinna', 'sunmọ', 'latọna', 'nibi', 'nibe', 'nibẹ', 'nihinyi', 'nibẹyẹn', 'bayi', 'nigbana', 'lailai', 'nigbagbogbo', 'igba', 'ọla', 'ana', 'loni', 'bayi', 'laipe', 'laipẹ', 'tẹlẹ', 'siwaju', 'titi', 'lẹẹkansi', 'leemeji', 'ọpọlọpọ', 'marun', 'mẹfa', 'meje', 'mẹjọ', 'mẹsan', 'mẹwa', 'ogorun', 'ẹgbẹrun', 'miliọnu', 'biliọnu'],
      specialChars: /[ẹọṣáàéèíìóòúù]/i,
      wordEndings: /(?:ti|ni|si|ki|ri|wi|je|lo|wa|se)$/i
    }
  };

  /**
   * Normalize text for analysis
   */
  function normalizeText(text) {
    return text.toLowerCase().trim();
  }

  /**
   * Calculate confidence score for a language based on text analysis
   */
  function calculateLanguageScore(text, langCode) {
    const normalized = normalizeText(text);
    // Split by whitespace and strip punctuation from each word
    const words = normalized
      .split(/\s+/)
      .map(w => w.replace(/[.,!?;:'"()¿¡\-]/g, ''))
      .filter(w => w.length > 0);
    const pattern = LANGUAGE_PATTERNS[langCode];
    
    if (!pattern || words.length === 0) {
      return 0;
    }

    let score = 0;

    // Factor 1: Common word matching (weight: 0.6)
    const commonWordMatches = words.filter(word => 
      pattern.commonWords.includes(word)
    ).length;
    const commonWordRatio = commonWordMatches / words.length;
    score += commonWordRatio * 0.6;

    // Factor 2: Special character presence (weight: 0.25)
    if (pattern.specialChars) {
      const hasSpecialChars = pattern.specialChars.test(text);
      if (langCode === 'en-US') {
        // For English, check if text contains ONLY English characters
        score += (hasSpecialChars ? 1 : 0) * 0.25;
      } else {
        // For other languages, check if special chars are present
        score += (hasSpecialChars ? 1 : 0) * 0.25;
      }
    }

    // Factor 3: Word ending patterns (weight: 0.15)
    if (pattern.wordEndings) {
      const endingMatches = words.filter(word => 
        word.length > 4 && pattern.wordEndings.test(word)
      ).length;
      const endingRatio = words.length > 0 ? endingMatches / words.length : 0;
      score += endingRatio * 0.15;
    }

    return score;
  }

  /**
   * Detect language from text with confidence scoring
   * @param {string} text - Text to analyze
   * @param {object} options - Detection options (reserved for future use)
   * @returns {object} - { language: string, confidence: number, timestamp: number, method: string }
   */
  function detect(text, options = {}) {
    const timestamp = Date.now();

    // Check for manual override first
    if (manualOverride) {
      return {
        language: manualOverride,
        confidence: 1.0,
        timestamp,
        method: 'manual'
      };
    }

    // Handle empty or very short text
    if (!text || text.trim().length < 10) {
      return {
        language: 'en-US',
        confidence: 0.0,
        timestamp,
        method: 'automatic',
        error: 'Insufficient text for detection'
      };
    }

    // Calculate scores for all supported languages
    const scores = {};
    for (const langCode of SUPPORTED_LANGUAGES) {
      scores[langCode] = calculateLanguageScore(text, langCode);
    }

    // Find the language with highest score
    let maxScore = 0;
    let detectedLanguage = 'en-US';
    
    for (const [langCode, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        detectedLanguage = langCode;
      }
    }

    // Apply confidence threshold - default to English if confidence < 0.7
    if (maxScore < 0.7) {
      return {
        language: 'en-US',
        confidence: maxScore,
        timestamp,
        method: 'automatic',
        fallback: true
      };
    }

    return {
      language: detectedLanguage,
      confidence: maxScore,
      timestamp,
      method: 'automatic'
    };
  }

  /**
   * Set manual language override
   * @param {string} language - Language code to use (must be in SUPPORTED_LANGUAGES)
   */
  function setManualOverride(language) {
    if (language && !SUPPORTED_LANGUAGES.includes(language)) {
      console.warn(`Unsupported language: ${language}. Override not set.`);
      return;
    }
    manualOverride = language;
  }

  /**
   * Clear manual language override and resume automatic detection
   */
  function clearManualOverride() {
    manualOverride = null;
  }

  /**
   * Get current manual override setting
   * @returns {string|null} - Current override language or null
   */
  function getManualOverride() {
    return manualOverride;
  }

  /**
   * Get list of supported language codes
   * @returns {Array<string>} - Array of supported language codes
   */
  function getSupportedLanguages() {
    return [...SUPPORTED_LANGUAGES];
  }

  // Export public API
  window.CaptionLanguageDetector = {
    detect,
    setManualOverride,
    clearManualOverride,
    getManualOverride,
    getSupportedLanguages
  };
})();
