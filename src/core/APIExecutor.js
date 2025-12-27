// src/core/APIExecutor.js

/**
 * @module APIExecutor
 * @description Executes API calls with security gateway routing
 *
 * This module provides:
 * 1. Secure API execution through Cequence gateway
 * 2. Request building with parameter mapping
 * 3. Fallback to mock responses for demos
 *
 * @example
 * const executor = new APIExecutor();
 * const result = await executor.execute(apiConfig, { location: 'Tokyo' });
 */

import axios from 'axios';

import { CequenceGateway } from './CequenceGateway.js';



export class APIExecutor {

  /**
   * Creates a new APIExecutor instance
   * @constructor
   */
  constructor() {

    this.cequence = new CequenceGateway();

  } 

 

  /**
   * Executes an API call through the security gateway
   * @param {Object} apiConfig - API configuration with endpoints and auth
   * @param {Object} parameters - Parameters to pass to the API
   * @returns {Promise<Object>} Execution result with success status and data
   */
  async execute(apiConfig, parameters) {

    console.log(`🚀 Executing ${apiConfig.name} API...`);



    try {

      // Build the request with parameter mapping
      const request = this.buildRequest(apiConfig, parameters);



      // Execute through Cequence security gateway
      console.log('📡 Making secure API call...');

      const response = await this.cequence.secureRequest(request);



      return {

        success: true,

        data: response.data,

        service: apiConfig.name,

        secure: true,

        timestamp: new Date().toISOString()

      };



    } catch (error) {

      console.error('API Error:', error.message);



      // Return mock data for demo if API fails
      return this.getMockResponse(apiConfig.name, parameters);

    }

  }



  /**
   * Builds an HTTP request from API configuration and parameters
   * @param {Object} apiConfig - API configuration
   * @param {Object} parameters - Request parameters
   * @returns {Object} Axios request configuration
   * @private
   */
  buildRequest(apiConfig, parameters) {

    const endpoint = apiConfig.selectedEndpoint;

    let url = `${apiConfig.baseUrl}${endpoint.path}`;



    // Replace path parameters (e.g., /users/{id})
    for (const [key, value] of Object.entries(parameters)) {

      url = url.replace(`{${key}}`, value);

    }



    const request = {

      method: endpoint.method,

      url: url,

      headers: endpoint.headers || {}

    };



    // Add parameters based on HTTP method
    if (endpoint.method === 'GET') {

      request.params = { ...endpoint.defaultParams, ...parameters };

    } else {

      request.data = { ...endpoint.defaultParams, ...parameters };

    }



    return request;

  }



  /**
   * Generates mock response for demo purposes when API call fails
   * @param {string} service - Service name
   * @param {Object} parameters - Request parameters
   * @returns {Object} Mock response
   * @private
   */
  getMockResponse(service, parameters) { 

    const mockResponses = { 

      'OpenWeatherMap': { 

        name: parameters.location || 'New York', 

        main: { temp: 22, humidity: 65 }, 

        weather: [{ description: 'partly cloudy' }], 

        wind: { speed: 10 } 

      }, 

      'NewsAPI': { 

        articles: [ 

          { 

            title: 'Breaking: AI Agents Get Secure API Access', 

            description: 'IntentBridge enables secure API access for AI agents', 

            source: { name: 'Tech News' }, 

            url: 'https://example.com' 

          } 

        ] 

      }, 

      'ExchangeRate': { 

        base: 'USD', 

        rates: { 

          EUR: 0.85, 

          GBP: 0.73, 

          JPY: 110.5 

        } 

      }, 

      'JokeAPI': { 

        joke: "Why do programmers prefer dark mode? Because light attracts bugs!" 

      }, 

      'GitHub': { 

        login: parameters.username || 'octocat', 

        public_repos: 42, 

        followers: 1000 

      } 

    }; 

     

    return { 

      success: true, 

      data: mockResponses[service] || { message: 'Mock response' }, 

      service: service, 

      mock: true 

    }; 

  } 

} 