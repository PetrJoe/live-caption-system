(function () {
  // Translation cache (LRU with 100-entry limit)
  const cache = new Map();
  const MAX_CACHE_SIZE = 100;
  let cacheHits = 0;
  let cacheMisses = 0;

  // Circuit breaker state
  let consecutiveFailures = 0;
  const CIRCUIT_BREAKER_THRESHOLD = 5;
  let circuitOpen = false;

  // Request batching
  let batchQueue = [];
  let batchTimeout = null;
  const BATCH_WINDOW_MS = 500;
  const MAX_BATCH_SIZE = 5;

  // MyMemory API endpoint
  const API_ENDPOINT = 'https://api.mymemory.translated.net/get';

  /**
   * Normalize text for cache key generation
   */
  function normalizeText(text) {
    return text.toLowerCase().trim().replace(/\s+/g, ' ');
  }

  /**
   * Generate cache key
   */
  function getCacheKey(text, sourceLang, targetLang) {
    const normalized = normalizeText(text);
    return `${sourceLang}:${targetLang}:${normalized}`;
  }

  /**
   * Add to cache with LRU eviction
   */
  function addToCache(key, value) {
    // If cache is full, remove oldest entry
    if (cache.size >= MAX_CACHE_SIZE) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    cache.set(key, value);
  }

  /**
   * Get from cache
   */
  function getFromCache(key) {
    if (cache.has(key)) {
      cacheHits++;
      // Move to end (LRU)
      const value = cache.get(key);
      cache.delete(key);
      cache.set(key, value);
      return value;
    }
    cacheMisses++;
    return null;
  }

  /**
   * Sleep utility for retry delays
   */
  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Call MyMemory Translation API
   */
  async function callTranslationAPI(text, sourceLang, targetLang) {
    // Convert language codes to MyMemory format (remove region)
    const sourceCode = sourceLang.split('-')[0];
    const targetCode = targetLang.split('-')[0];
    
    // Special handling for Yoruba
    const langPair = sourceLang === 'yo-NG' 
      ? `yo|${targetCode}`
      : `${sourceCode}|${targetCode}`;

    const url = `${API_ENDPOINT}?q=${encodeURIComponent(text)}&langpair=${langPair}`;

    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.responseStatus !== 200) {
      throw new Error(`Translation failed: ${data.responseDetails || 'Unknown error'}`);
    }

    return data.responseData.translatedText;
  }

  /**
   * Translate with retry logic and exponential backoff
   */
  async function translateWithRetry(text, sourceLang, targetLang, attempt = 1) {
    try {
      const translated = await callTranslationAPI(text, sourceLang, targetLang);
      
      // Reset circuit breaker on success
      consecutiveFailures = 0;
      circuitOpen = false;
      
      return translated;
    } catch (error) {
      console.error(`Translation attempt ${attempt} failed:`, error);
      
      // Retry with exponential backoff (1s, 2s, 4s)
      if (attempt < 3) {
        const delay = Math.pow(2, attempt - 1) * 1000;
        await sleep(delay);
        return translateWithRetry(text, sourceLang, targetLang, attempt + 1);
      }
      
      // All retries failed
      consecutiveFailures++;
      
      // Open circuit breaker after threshold
      if (consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD) {
        circuitOpen = true;
        console.error('Circuit breaker opened: too many consecutive translation failures');
      }
      
      throw error;
    }
  }

  /**
   * Process batch of translation requests
   */
  async function processBatch() {
    if (batchQueue.length === 0) return;

    const batch = batchQueue.splice(0, MAX_BATCH_SIZE);
    
    // Process each request in the batch
    for (const request of batch) {
      try {
        const translated = await translateWithRetry(
          request.text,
          request.sourceLang,
          request.targetLang
        );
        
        // Cache the result
        const cacheKey = getCacheKey(request.text, request.sourceLang, request.targetLang);
        addToCache(cacheKey, translated);
        
        request.resolve(translated);
      } catch (error) {
        request.reject(error);
      }
    }

    // Process remaining items in queue
    if (batchQueue.length > 0) {
      processBatch();
    }
  }

  /**
   * Add translation request to batch queue
   */
  function queueTranslation(text, sourceLang, targetLang) {
    return new Promise((resolve, reject) => {
      batchQueue.push({ text, sourceLang, targetLang, resolve, reject });

      // Clear existing timeout
      if (batchTimeout) {
        clearTimeout(batchTimeout);
      }

      // Set new timeout to process batch
      batchTimeout = setTimeout(() => {
        batchTimeout = null;
        processBatch();
      }, BATCH_WINDOW_MS);
    });
  }

  /**
   * Main translation function
   * @param {string} text - Text to translate
   * @param {string} sourceLang - Source language code (e.g., 'es-ES', 'yo-NG')
   * @param {string} targetLang - Target language code (e.g., 'en')
   * @returns {Promise<string>} - Translated text
   */
  async function translate(text, sourceLang, targetLang) {
    // Check if circuit breaker is open
    if (circuitOpen) {
      console.warn('Circuit breaker is open, returning original text');
      return text;
    }

    // Check cache first
    const cacheKey = getCacheKey(text, sourceLang, targetLang);
    const cached = getFromCache(cacheKey);
    
    if (cached) {
      return cached;
    }

    // If source is English, no translation needed
    if (sourceLang === 'en-US' || sourceLang === 'en') {
      return text;
    }

    try {
      // Queue for batching
      const translated = await queueTranslation(text, sourceLang, targetLang);
      return translated;
    } catch (error) {
      console.error('Translation failed, returning original text:', error);
      return text;
    }
  }

  /**
   * Check if translation service is available
   */
  async function isAvailable() {
    try {
      const response = await fetch(API_ENDPOINT + '?q=test&langpair=en|es', {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      });
      return response.ok;
    } catch (error) {
      console.error('Translation service availability check failed:', error);
      return false;
    }
  }

  /**
   * Clear translation cache
   */
  function clearCache() {
    cache.clear();
    cacheHits = 0;
    cacheMisses = 0;
  }

  /**
   * Get cache statistics
   */
  function getCacheStats() {
    return {
      size: cache.size,
      hits: cacheHits,
      misses: cacheMisses,
      hitRate: cacheHits + cacheMisses > 0 
        ? (cacheHits / (cacheHits + cacheMisses)).toFixed(2)
        : 0
    };
  }

  /**
   * Reset circuit breaker manually
   */
  function resetCircuitBreaker() {
    consecutiveFailures = 0;
    circuitOpen = false;
    console.log('Circuit breaker manually reset');
  }

  // Export public API
  window.CaptionTranslator = {
    translate,
    isAvailable,
    clearCache,
    getCacheStats,
    resetCircuitBreaker
  };
})();
