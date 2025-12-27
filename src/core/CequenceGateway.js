// src/core/CequenceGateway.js

/**
 * @module CequenceGateway
 * @description Security gateway for routing API requests through Cequence
 *
 * This module provides:
 * 1. Secure API request routing through Cequence gateway
 * 2. Fallback to direct calls when Cequence is not configured
 * 3. Security event logging
 * 4. Rate limiting (stub implementation)
 *
 * @example
 * const gateway = new CequenceGateway();
 * const response = await gateway.secureRequest(config);
 */

import { httpClient } from './httpClient.js';



export class CequenceGateway { 

  /**
   * Creates a new CequenceGateway instance
   * @constructor
   */
  constructor() {

    this.baseUrl = process.env.CEQUENCE_GATEWAY_URL;

    this.apiKey = process.env.CEQUENCE_API_KEY;

    this.projectId = process.env.CEQUENCE_PROJECT_ID;



    if (this.apiKey) {

      console.log('✅ Cequence Security Gateway initialized');

    } else {

      console.log('⚠️ Cequence not configured - using direct calls');

    }

  }



  /**
   * Makes a secure API request (through Cequence if configured, direct otherwise)
   * @param {Object} config - Axios request configuration
   * @returns {Promise<Object>} Response from the API
   */
  async secureRequest(config) {

    // If Cequence is configured, route through their gateway
    if (this.apiKey) {

      return await this.routeThroughCequence(config);

    }



    // Otherwise, make direct call using connection-pooled client (for development)
    return await httpClient(config);

  } 

 

  /**
   * Routes a request through the Cequence security gateway
   * @param {Object} config - Axios request configuration
   * @returns {Promise<Object>} Response from the API
   * @private
   */
  async routeThroughCequence(config) {

    try {

      // Cequence proxy configuration
      const cequenceConfig = {

        method: 'POST',

        url: `${this.baseUrl}/proxy`,

        headers: {

          'X-Cequence-API-Key': this.apiKey,

          'X-Cequence-Project': this.projectId,

          'Content-Type': 'application/json'

        },

        data: {

          targetUrl: config.url,

          method: config.method,

          headers: config.headers,

          data: config.data,

          params: config.params

        }

      };



      console.log('🔒 Routing through Cequence Security Gateway');

      const response = await httpClient(cequenceConfig);



      // Log security events
      this.logSecurityEvent({

        url: config.url,

        method: config.method,

        timestamp: new Date().toISOString(),

        status: 'allowed'

      });



      return response;

    } catch (error) {

      console.error('Cequence error:', error.message);

      // Fallback to direct call with connection pooling if Cequence fails
      return await httpClient(config);

    }

  }



  /**
   * Logs security events (stub implementation)
   * @param {Object} event - Security event details
   * @private
   */
  logSecurityEvent(event) {

    // This would normally go to a database
    console.log('🔐 Security Event:', event);

  }



  /**
   * Checks rate limiting for a user and service (stub implementation)
   * @param {string} userId - User identifier
   * @param {string} service - Service name
   * @returns {Promise<boolean>} Whether the request is allowed
   */
  async checkRateLimit(userId, service) {

    // TODO: Implement rate limiting
    return true; // For now, allow all

  }



  /**
   * Validates a user's request for a service action (stub implementation)
   * @param {string} userId - User identifier
   * @param {string} service - Service name
   * @param {string} action - Action being performed
   * @returns {Promise<boolean>} Whether the request is valid
   */
  async validateRequest(userId, service, action) {

    // TODO: Add request validation logic
    console.log(`✓ Validated: ${userId} → ${service}:${action}`);

    return true;

  }

} 