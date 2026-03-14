/**
 * Unit tests for CaptionTranslator module
 */

// Mock fetch for testing
global.fetch = jest.fn();

// Load the translator module
require('./translator.js');

describe('CaptionTranslator', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    
    // Clear cache before each test
    if (window.CaptionTranslator) {
      window.CaptionTranslator.clearCache();
    }
  });

  describe('translate()', () => {
    test('translates Spanish text to English', async () => {
      // Mock successful API response
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: {
            translatedText: 'Hello world'
          }
        })
      });

      const result = await window.CaptionTranslator.translate(
        'Hola mundo',
        'es-ES',
        'en'
      );

      expect(result).toBe('Hello world');
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('api.mymemory.translated.net')
      );
    });

    test('returns original text when source is English', async () => {
      const result = await window.CaptionTranslator.translate(
        'Hello world',
        'en-US',
        'en'
      );

      expect(result).toBe('Hello world');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    test('returns original text on API failure', async () => {
      // Mock API failure
      global.fetch.mockRejectedValue(new Error('Network error'));

      const result = await window.CaptionTranslator.translate(
        'Hola mundo',
        'es-ES',
        'en'
      );

      expect(result).toBe('Hola mundo');
    });

    test('uses cache for repeated translations', async () => {
      // Mock successful API response
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: {
            translatedText: 'Hello world'
          }
        })
      });

      // First call - should hit API
      await window.CaptionTranslator.translate('Hola mundo', 'es-ES', 'en');
      
      // Wait for batch processing
      await new Promise(resolve => setTimeout(resolve, 600));

      // Second call - should use cache
      const result = await window.CaptionTranslator.translate('Hola mundo', 'es-ES', 'en');

      expect(result).toBe('Hello world');
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    test('handles API response with error status', async () => {
      // Mock API response with error
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          responseStatus: 403,
          responseDetails: 'Invalid language pair'
        })
      });

      const result = await window.CaptionTranslator.translate(
        'Hola mundo',
        'es-ES',
        'en'
      );

      expect(result).toBe('Hola mundo');
    });
  });

  describe('isAvailable()', () => {
    test('returns true when API is reachable', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true
      });

      const available = await window.CaptionTranslator.isAvailable();
      expect(available).toBe(true);
    });

    test('returns false when API is unreachable', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      const available = await window.CaptionTranslator.isAvailable();
      expect(available).toBe(false);
    });
  });

  describe('cache management', () => {
    test('clearCache() clears the cache', async () => {
      // Mock successful API response
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: {
            translatedText: 'Hello world'
          }
        })
      });

      // Add item to cache
      await window.CaptionTranslator.translate('Hola mundo', 'es-ES', 'en');
      await new Promise(resolve => setTimeout(resolve, 600));

      // Clear cache
      window.CaptionTranslator.clearCache();

      // Get stats
      const stats = window.CaptionTranslator.getCacheStats();
      expect(stats.size).toBe(0);
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
    });

    test('getCacheStats() returns cache statistics', async () => {
      // Mock successful API response
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          responseStatus: 200,
          responseData: {
            translatedText: 'Hello world'
          }
        })
      });

      // First call - cache miss
      await window.CaptionTranslator.translate('Hola mundo', 'es-ES', 'en');
      await new Promise(resolve => setTimeout(resolve, 600));

      // Second call - cache hit
      await window.CaptionTranslator.translate('Hola mundo', 'es-ES', 'en');

      const stats = window.CaptionTranslator.getCacheStats();
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('hitRate');
    });
  });
});
