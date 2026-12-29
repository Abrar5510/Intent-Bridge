# IntentBridge

A prototype that turns a plain-English request ("get weather in Paris") into a REST API call, exposed as an
MCP server and as a small web dashboard. Built for the Descope MCP Hackathon 2025.

![The dashboard answering "get weather in New York" with a sample reply](docs/site.jpg)

**Status: hackathon prototype.** What the code does today:

- Two APIs are registered: OpenWeatherMap and NewsAPI. Other requests (Slack, Twitter, GitHub, ...) return "API not found".
- Intents are parsed with regular expressions. DeepSeek is only used for "integrate <name> API" requests,
  and needs `DEEPSEEK_API_KEY`. APIs generated that way are experimental and kept in memory.
- If an upstream call fails (for example, no API key), a canned response is returned with `"mock": true`.
- Successful requests are cached as patterns in `learning.json`.
- Optional Cequence gateway routing via `CEQUENCE_*`. There is no Descope authentication in the code.

**The dashboard has no authentication and listens on all interfaces. Do not expose it publicly with real keys.**

## Setup

Node.js 20+.

```bash
npm ci
cp .env.example .env   # fill in the keys you have
npm start              # dashboard on http://localhost:3000
npm run mcp            # MCP server over stdio
node --test test/*.test.js   # offline checks
```

`npm test` (`src/test.js`) is a demo script that makes real API calls.

MCP tools: `execute_intent`, `list_apis`, `get_stats`.

## Layout

| Path | Contents |
|---|---|
| `src/mcp-server.js` | MCP server |
| `src/dashboard.js`, `public/` | Web dashboard and HTTP API |
| `src/core/` | Parser, API registry, executor, learning cache |
| `smithery.yaml`, `Dockerfile` | Deployment config (not tested) |
