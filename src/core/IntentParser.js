import '../env.js';
import axios from 'axios';

/**
 * @module IntentParser
 * @description Parses natural language intents into structured API calls
 *
 * This module provides intelligent parsing using:
 * 1. DeepSeek AI for complex intents (API integrations)
 * 2. Regex patterns for common intents (faster, no API cost)
 * 3. LRU caching for repeated intents (prevents memory leaks)
 *
 * @example
 * const parser = new IntentParser();
 * const result = await parser.parse("get weather in Tokyo");
 * // Returns: { action: 'GET', service: 'weather', resource: 'forecast', parameters: { location: 'Tokyo' } }
 */
export class IntentParser {
  /**
   * Creates a new IntentParser instance
   * @constructor
   */
  constructor() {
    // Now use process.env directly (already loaded by env.js)
    this.apiKey = process.env.DEEPSEEK_API_KEY;
    this.baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1';

    console.log('🔧 IntentParser initializing...');

    if (!this.apiKey) {
      console.warn('⚠️ DeepSeek API key not found - using fallback parser');
      console.log('   This is OK for demo! Pattern matching still works perfectly.');
      this.useAI = false;
    } else {
      console.log('✅ DeepSeek API configured');
      console.log('   Key:', this.apiKey.substring(0, 15) + '...');
      console.log('   URL:', this.baseUrl);
      this.useAI = true;
    }

    // LRU cache with max 1000 entries to prevent memory leaks
    this.cache = new Map();
    this.maxCacheSize = 1000;
  }

  /**
   * Parses a natural language intent into a structured API call
   * @param {string} intent - The natural language command to parse
   * @returns {Promise<Object>} Parsed intent with action, service, resource, and parameters
   * @example
   * await parser.parse("get weather in Tokyo")
   * // Returns: { action: 'GET', service: 'weather', resource: 'forecast', parameters: { location: 'Tokyo' } }
   */
  async parse(intent) {
    const cacheKey = intent.toLowerCase();

    // Check cache (LRU: accessing an item makes it most recently used)
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      // Move to end (most recently used) by deleting and re-inserting
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, cached);
      console.log('📚 Using cached result');
      return cached;
    }

    let parsed;

    // Use DeepSeek for API integration intents, regex for others
    const isAPIIntegration = intent.toLowerCase().includes('integrate') ||
                            (intent.toLowerCase().includes('add') && intent.toLowerCase().includes('api'));

    if (isAPIIntegration && this.useAI) {
      try {
        parsed = await this.parseWithDeepSeek(intent);
      } catch (error) {
        console.error('DeepSeek failed for API integration, using fallback:', error.message);
        parsed = this.parseWithRegex(intent);
      }
    } else {
      // Use regex for regular intents (more reliable for demo)
      parsed = this.parseWithRegex(intent);
    }

    // Cache result with LRU eviction
    if (this.cache.size >= this.maxCacheSize) {
      // Remove least recently used (first item in Map)
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
      console.log(`🗑️  LRU cache full, evicted: ${firstKey}`);
    }
    this.cache.set(cacheKey, parsed);

    return parsed;
  }

  /**
   * Parses intent using DeepSeek AI for complex intents
   * @param {string} intent - The natural language command to parse
   * @returns {Promise<Object>} Parsed intent object
   * @throws {Error} If API key is not configured or API call fails
   * @private
   */
  async parseWithDeepSeek(intent) {
    if (!this.apiKey) {
      throw new Error(
        'DeepSeek API key not configured. ' +
        'Set DEEPSEEK_API_KEY in .env file. ' +
        'Get your key from https://platform.deepseek.com'
      );
    }

    console.log('🤖 Calling DeepSeek API...');

    const messages = [
      {
        role: 'system',
        content: 'You are an intent parser. Extract: action (GET/POST/CREATE/SEND/CHARGE), service (weather/stripe/twilio/etc), resource, and parameters. Return only valid JSON.'
      },
      {
        role: 'user',
        content: `Parse: "${intent}"`
      }
    ];

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: 'deepseek-chat',
          messages: messages,
          temperature: 0.1,
          max_tokens: 200
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      if (response.data && response.data.choices && response.data.choices[0]) {
        const content = response.data.choices[0].message.content;
        console.log('DeepSeek response:', content);

        try {
          return JSON.parse(content);
        } catch (parseError) {
          console.error('Failed to parse DeepSeek response:', parseError);
          throw parseError;
        }
      } else {
        throw new Error('Invalid DeepSeek response structure');
      }
    } catch (error) {
      console.error('DeepSeek API error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Parses intent using regex patterns for common intents
   * Faster and more reliable than AI for well-known patterns
   * @param {string} intent - The natural language command to parse
   * @returns {Object} Parsed intent object
   * @private
   */
  parseWithRegex(intent) {
    const lower = intent.toLowerCase();
    console.log('📝 Using pattern matching for:', lower);

    // Pattern: "integrate/add [service] [key: xxx]"
    // Examples: "integrate stripe", "add twilio key: abc123"
    if (lower.includes('integrate') || lower.includes('add')) {
      // Extract service name after "integrate" or "add"
      const nameMatch = lower.match(/(?:integrate|add)\s+(\w+)/);
      // Extract API key after "key:" or "key "
      const keyMatch = lower.match(/key[:\s]+([^\s]+)/);

      return {
        action: 'INTEGRATE',
        service: 'system',
        resource: 'api',
        parameters: {
          name: nameMatch ? nameMatch[1] : 'unknown',
          apiKey: keyMatch ? keyMatch[1] : null
        }
      };
    }

    // Pattern: "weather [in/for/at] [location]"
    // Examples: "weather in Tokyo", "get weather for Paris", "weather London"
    if (lower.includes('weather')) {
      // Extract location after optional prepositions (in/for/at)
      // (.+?) captures everything until next space or end of string
      const locationMatch = lower.match(/weather\s+(?:in|for|at)?\s*(.+?)(?:\s|$)/);
      return {
        action: 'GET',
        service: 'weather',
        resource: 'forecast',
        parameters: {
          location: locationMatch ? locationMatch[1].trim() : 'London'
        }
      };
    }

    // Pattern: "charge/pay [$]amount [using/via/with service]"
    // Examples: "charge $50 using stripe", "pay 100", "charge 25 on paypal"
    if (lower.includes('charge') || lower.includes('pay')) {
      // Extract numeric amount, with optional $ prefix
      const amountMatch = lower.match(/\$?(\d+)/);
      // Extract service name after prepositions (using/via/with/on)
      const serviceMatch = lower.match(/(?:using|via|with|on)\s+(\w+)/);

      return {
        action: 'CHARGE',
        service: serviceMatch ? serviceMatch[1] : 'stripe',
        resource: 'payment',
        parameters: {
          amount: amountMatch ? parseInt(amountMatch[1]) : 50,
          currency: 'USD'
        }
      };
    }

    // Pattern: "send sms [saying/with message/text] 'message' [to phone]"
    // Examples: "send sms saying Hello to +1234567890", "text message 'Hi' to +15551234567"
    if (lower.includes('sms') || lower.includes('text message')) {
      // Extract message text after keywords, with optional quotes
      // (.+?) captures everything until "to", "using", or end of string
      const messageMatch = lower.match(/(?:saying|with message|text)\s+["']?(.+?)["']?(?:\s+to|\s+using|$)/);
      // Extract phone number (optional + prefix, 10+ digits)
      const phoneMatch = lower.match(/to\s+(\+?\d{10,})/);

      return {
        action: 'SEND',
        service: 'twilio',
        resource: 'sms',
        parameters: {
          message: messageMatch ? messageMatch[1] : 'Hello',
          to: phoneMatch ? phoneMatch[1] : '+1234567890'
        }
      };
    }

    // Pattern: "news [about/on/for] [topic]"
    // Examples: "get news about AI", "news on technology", "latest news"
    if (lower.includes('news')) {
      // Extract topic after optional prepositions (about/on/for)
      const topicMatch = lower.match(/news\s+(?:about|on|for)?\s*(.+?)(?:\s|$)/);
      return {
        action: 'GET',
        service: 'news',
        resource: 'headlines',
        parameters: {
          topic: topicMatch ? topicMatch[1] : 'technology'
        }
      };
    }

    // Pattern: "joke" or "tell me a joke"
    // Simple keyword match for joke requests
    if (lower.includes('joke')) {
      return {
        action: 'GET',
        service: 'joke',
        resource: 'joke',
        parameters: { type: 'programming' }
      };
    }

    // Default fallback for unrecognized patterns
    // Passes the original intent as a query parameter
    return {
      action: 'GET',
      service: 'unknown',
      resource: 'data',
      parameters: { query: intent }
    };
  }
}