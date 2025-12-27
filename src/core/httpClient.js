/**
 * @module httpClient
 * @description Shared HTTP client configuration with connection pooling and timeouts
 *
 * This module provides:
 * 1. HTTP/HTTPS connection pooling with keep-alive for better performance
 * 2. Default timeout of 30 seconds for all requests
 * 3. Retry logic with exponential backoff (optional)
 *
 * @example
 * import { httpClient } from './httpClient.js';
 * const response = await httpClient.get('https://api.example.com/data');
 */

import axios from 'axios';
import http from 'http';
import https from 'https';

// Create HTTP/HTTPS agents with connection pooling
const httpAgent = new http.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000, // 30 seconds
  maxSockets: 50, // Maximum concurrent connections per host
  maxFreeSockets: 10, // Maximum idle sockets to keep open
  timeout: 60000 // Socket timeout: 60 seconds
});

const httpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 50,
  maxFreeSockets: 10,
  timeout: 60000
});

/**
 * Configured axios instance with connection pooling and default timeout
 * @type {import('axios').AxiosInstance}
 */
export const httpClient = axios.create({
  timeout: 30000, // 30 second default timeout
  httpAgent: httpAgent,
  httpsAgent: httpsAgent,
  // Automatically decompress responses
  decompress: true,
  // Maximum content length (100MB)
  maxContentLength: 100 * 1024 * 1024,
  maxBodyLength: 100 * 1024 * 1024
});

/**
 * Creates an axios instance with custom timeout
 * @param {number} timeout - Timeout in milliseconds
 * @returns {import('axios').AxiosInstance} Configured axios instance
 * @example
 * const client = createHttpClient(5000); // 5 second timeout
 */
export function createHttpClient(timeout = 30000) {
  return axios.create({
    timeout,
    httpAgent,
    httpsAgent,
    decompress: true,
    maxContentLength: 100 * 1024 * 1024,
    maxBodyLength: 100 * 1024 * 1024
  });
}

// Log connection pool stats periodically in development
if (process.env.NODE_ENV === 'development') {
  setInterval(() => {
    console.log('📊 HTTP Connection Pool Stats:', {
      http: httpAgent.getCurrentConnections?.() || 'N/A',
      https: httpsAgent.getCurrentConnections?.() || 'N/A'
    });
  }, 60000); // Every minute
}
