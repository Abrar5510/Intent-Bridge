// src/core/LearningEngine.js

/**
 * @module LearningEngine
 * @description Manages learning patterns and execution statistics with optimized file I/O
 *
 * This module provides:
 * 1. Pattern storage and retrieval from execution history
 * 2. Execution statistics tracking (success rate, response times)
 * 3. Write batching/debouncing to prevent excessive disk I/O
 *    - Saves after 10 operations OR 30 seconds of inactivity
 *    - Prevents performance bottlenecks under high load
 *
 * @example
 * const learner = new LearningEngine();
 * await learner.recordExecution(intent, parsed, apiConfig, result, 150);
 */

import fs from 'fs/promises';

import path from 'path';

import { fileURLToPath } from 'url';



const __dirname = path.dirname(fileURLToPath(import.meta.url));



export class LearningEngine {

  /**
   * Creates a new LearningEngine instance
   * @constructor
   */
  constructor() {

    this.patterns = new Map();

    this.stats = {

      totalExecutions: 0,

      successfulExecutions: 0,

      failedExecutions: 0,

      uniquePatterns: 0,

      averageResponseTime: 0

    };



    this.dataFile = path.join(__dirname, '../../learning.json');

    // Write batching configuration to prevent excessive disk I/O
    this.pendingSave = false;
    this.saveTimer = null;
    this.operationsSinceLastSave = 0;
    this.saveDebounceMs = 30000; // 30 seconds
    this.saveEveryNOperations = 10; // Save after 10 operations

    this.loadData();

  } 

 

  /**
   * Loads previously learned patterns from disk
   * @returns {Promise<void>}
   * @private
   */
  async loadData() {

    try {

      const data = await fs.readFile(this.dataFile, 'utf-8');

      const saved = JSON.parse(data);



      // Load patterns
      if (saved.patterns) {

        for (const [key, value] of Object.entries(saved.patterns)) {

          this.patterns.set(key, value);

        }

      }



      // Load stats
      if (saved.stats) {

        this.stats = saved.stats;

      }



      console.log(`📚 Loaded ${this.patterns.size} learned patterns`);

    } catch (error) {

      console.log('📝 Starting with fresh learning data');

    }

  } 

 

  /**
   * Immediately saves learning data to disk
   * @returns {Promise<void>}
   * @private
   */
  async saveData() {

    const data = {

      patterns: Object.fromEntries(this.patterns),

      stats: this.stats,

      lastUpdated: new Date().toISOString()

    };



    try {

      // Use compact JSON in production for better performance
      await fs.writeFile(this.dataFile, JSON.stringify(data));
      this.operationsSinceLastSave = 0;
      this.pendingSave = false;
      console.log('💾 Learning data saved');

    } catch (error) {

      console.error('Could not save learning data:', error.message);
      // Retry after 5 seconds on failure
      setTimeout(() => this.scheduleSave(), 5000);

    }

  }

  /**
   * Schedules a debounced save operation
   * Saves after 10 operations OR 30 seconds of inactivity
   * @private
   */
  scheduleSave() {
    this.pendingSave = true;

    // Clear existing timer
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }

    // Check if we should save immediately (every N operations)
    if (this.operationsSinceLastSave >= this.saveEveryNOperations) {
      this.saveData();
      return;
    }

    // Otherwise, debounce the save
    this.saveTimer = setTimeout(() => {
      if (this.pendingSave) {
        this.saveData();
      }
    }, this.saveDebounceMs);
  } 

 

  /**
   * Records an execution and updates learning patterns
   * Uses batched writes to prevent excessive disk I/O
   * @param {string} intent - The original natural language intent
   * @param {Object} parsed - The parsed intent object
   * @param {Object} apiConfig - The API configuration used
   * @param {Object} result - The execution result
   * @param {number} responseTime - Response time in milliseconds
   * @returns {Promise<void>}
   */
  async recordExecution(intent, parsed, apiConfig, result, responseTime) {

    // Update stats
    this.stats.totalExecutions++;
    this.operationsSinceLastSave++;



    if (result.success) {

      this.stats.successfulExecutions++;



      // Store successful pattern
      const key = this.generateKey(intent);

      const pattern = {

        intent,

        parsed,

        apiConfig: {

          name: apiConfig.name,

          endpointKey: apiConfig.endpointKey

        },

        executionCount: 1,

        averageResponseTime: responseTime,

        lastUsed: new Date().toISOString()

      };



      if (this.patterns.has(key)) {

        const existing = this.patterns.get(key);

        existing.executionCount++;

        // Running average formula: new_avg = (old_avg * (n-1) + new_value) / n
        // This incrementally updates the average without storing all values
        existing.averageResponseTime =

          (existing.averageResponseTime * (existing.executionCount - 1) + responseTime) /

          existing.executionCount;

        existing.lastUsed = new Date().toISOString();

      } else {

        this.patterns.set(key, pattern);

        this.stats.uniquePatterns++;

      }

    } else {

      this.stats.failedExecutions++;

    }



    // Update global average response time using running average
    this.stats.averageResponseTime =

      (this.stats.averageResponseTime * (this.stats.totalExecutions - 1) + responseTime) /

      this.stats.totalExecutions;



    // Use batched/debounced save instead of immediate save
    this.scheduleSave();

  } 

 

  /**
   * Checks if a pattern exists for the given intent
   * @param {string} intent - The natural language intent to check
   * @returns {Object|undefined} The pattern object if found, undefined otherwise
   */
  checkPattern(intent) {

    const key = this.generateKey(intent);

    return this.patterns.get(key);

  }



  /**
   * Generates a normalized key for intent storage
   * Converts to lowercase, trims, removes quotes, and replaces spaces with underscores
   * @param {string} intent - The natural language intent
   * @returns {string} Normalized key for storage
   * @private
   */
  generateKey(intent) {

    return intent

      .toLowerCase()

      .trim()

      .replace(/['"]/g, '')

      .replace(/\s+/g, '_');

  }



  /**
   * Gets execution statistics and top patterns
   * @returns {Object} Statistics including success rate, response times, and top 5 patterns
   */
  getStats() {

    const topPatterns = Array.from(this.patterns.values())

      .sort((a, b) => b.executionCount - a.executionCount)

      .slice(0, 5)

      .map(p => ({

        intent: p.intent,

        count: p.executionCount

      }));



    return {

      ...this.stats,

      topPatterns,

      successRate: this.stats.totalExecutions > 0

        ? ((this.stats.successfulExecutions / this.stats.totalExecutions) * 100).toFixed(1) + '%'

        : 'N/A'

    };

  }

} 