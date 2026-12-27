// src/mcp-server.js
import './env.js';

import { Server } from '@modelcontextprotocol/sdk/server/index.js';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import dotenv from 'dotenv';

import { IntentBridge } from './core/IntentBridge.js'; 

 

// stdout carries the MCP JSON-RPC stream; keep all logging on stderr
console.log = console.error;

// Load environment variables 

dotenv.config(); 

 

console.error('🚀 Starting IntentBridge MCP Server...'); 

 

// Initialize IntentBridge 

const intentBridge = new IntentBridge(); 

 

// Create MCP server 

const server = new Server( 

  { 

    name: 'intent-bridge', 

    version: '1.0.0', 

  }, 

  { 

    capabilities: { 

      

  tools: [ 

  { 

    name: 'execute_intent', 

    description: 'Execute any API action using natural language' 

  }, 

  { 

    name: 'learn_api', 

    description: 'Automatically learn and integrate a new API', 

    inputSchema: { 

      type: 'object', 

      properties: { 

        name: { 

          type: 'string', 

          description: 'API name (e.g., Stripe, Twilio)' 

        }, 

        apiKey: { 

          type: 'string', 

          description: 'Your API key for authentication' 

        }, 

        docsUrl: { 

          type: 'string', 

          description: 'Optional: Documentation URL' 

        } 

      }, 

      required: ['name', 'apiKey'] 

    } 

  }, 

  { 

    name: 'list_learned_apis', 

    description: 'List all automatically learned APIs' 

  } 

]  

    } 

  } 

); 

 

// Register available tools

server.setRequestHandler(ListToolsRequestSchema, async () => ({ 

  tools: [ 

    { 

      name: 'execute_intent', 

      description: 'Execute any API action using natural language. Examples: "post to Twitter", "send Slack message", "get weather"', 

      inputSchema: { 

        type: 'object', 

        properties: { 

          intent: { 

            type: 'string', 

            description: 'Natural language description of what you want to do' 

          } 

        }, 

        required: ['intent'] 

      } 

    }, 

    { 

      name: 'list_apis', 

      description: 'List all available API integrations', 

      inputSchema: { 

        type: 'object', 

        properties: {} 

      } 

    }, 

    { 

      name: 'get_stats', 

      description: 'Get usage statistics and learned patterns', 

      inputSchema: { 

        type: 'object', 

        properties: {} 

      } 

    } 

  ] 

})); 

 

// Handle tool execution

server.setRequestHandler(CallToolRequestSchema, async (request) => { 

  const { name, arguments: args } = request.params; 

   

  console.error(`📞 Tool called: ${name}`); 

   

  try {

    switch (name) {

      case 'execute_intent': {

        if (typeof args?.intent !== 'string' || !args.intent) {

          throw new Error('Missing required parameter: intent');

        }

        console.error(`🎯 Executing intent: "${args.intent}"`);

        const result = await intentBridge.execute(args.intent); 

         

        return { 

          content: [ 

            { 

              type: 'text', 

              text: JSON.stringify(result, null, 2) 

            } 

          ] 

        }; 

      } 

       

      case 'list_apis': {

        const apis = intentBridge.listAPIs();

        if (!apis || !Array.isArray(apis)) {

          throw new Error('Failed to retrieve API list');

        } 

        return { 

          content: [ 

            { 

              type: 'text', 

              text: `Available APIs:\n${apis.map(api => `• ${api}`).join('\n')}` 

            } 

          ] 

        }; 

      } 

       

      case 'get_stats': {

        const stats = intentBridge.getStats();

        if (!stats) {

          throw new Error('Failed to retrieve statistics');

        } 

        return { 

          content: [ 

            { 

              type: 'text', 

              text: `Statistics:\n${JSON.stringify(stats, null, 2)}` 

            } 

          ] 

        }; 

      } 

       

      default: 

        throw new Error(`Unknown tool: ${name}`); 

    } 

  } catch (error) { 

    console.error(`❌ Error: ${error.message}`); 

    return { 

      content: [ 

        { 

          type: 'text', 

          text: `Error: ${error.message}` 

        } 

      ], 

      isError: true 

    }; 

  } 

}); 

 

// Connect to transport 

const transport = new StdioServerTransport(); 

server.connect(transport); 

 

console.error('✅ IntentBridge MCP Server is running!'); 

console.error('📝 Available tools: execute_intent, list_apis, get_stats'); 