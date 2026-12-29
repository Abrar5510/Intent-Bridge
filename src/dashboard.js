
// server.js
import './env.js';

// Now import everything else
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { IntentBridge } from './core/IntentBridge.js';
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const intentBridge = new IntentBridge();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// Store execution history
const executionHistory = [];

// ---------- API Routes ----------

// Execute intent
app.post("/api/execute", async (req, res) => {
  const { intent } = req.body;

  if (typeof intent !== "string" || !intent) {
    return res.status(400).json({ error: "Intent is required" });
  }

  console.log(`\n🌐 Web request: "${intent}"`);
  const result = await intentBridge.execute(intent);

  executionHistory.unshift({
    // /api/history is unauthenticated: never echo keys back
    intent: intent.replace(/(key[:\s]+)\S+/gi, "$1[redacted]"),
    result,
    timestamp: new Date().toISOString(),
  });

  if (executionHistory.length > 50) executionHistory.pop();

  res.json(result);
});

// List APIs
app.get("/api/apis", (req, res) => {
  res.json({ apis: intentBridge.listAPIs() });
});

// Register new API dynamically
app.post("/api/register", (req, res) => {
  const { id, name, baseUrl, key } = req.body;

  if (![id, name, baseUrl].every((v) => typeof v === "string" && v)) {
    return res.status(400).json({ error: "id, name, and baseUrl are required" });
  }

  intentBridge.register(id, { name, baseUrl, key });
  res.json({ success: true, message: `API "${name}" registered.` });
});

// Stats
app.get("/api/stats", (req, res) => {
  res.json(intentBridge.getStats());
});

// History
app.get("/api/history", (req, res) => {
  res.json({ history: executionHistory });
});

// Demo
app.post("/api/demo", async (req, res) => {
  const demos = [
    "get weather in New York",
    "get news about space",
  ];

  const results = [];
  for (const demo of demos) {
    const result = await intentBridge.execute(demo);
    results.push({ intent: demo, result });
  }

  // Format demo results with success message and data for nicer UI
  const formattedDemos = results.map(({ intent, result }) => {
    if (result.success) {
      return {
        intent,
        message: result.message || 'Operation completed successfully',
        data: result.data || null,
        mock: result.mock || false,
      };
    } else {
      return {
        intent,
        error: result.error || 'Unknown error',
      };
    }
  });

  res.json({ demos: formattedDemos });
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "IntentBridge",
    timestamp: new Date().toISOString(),
  });
});

// ---------- Utils ----------
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

// ---------- Start Server ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 IntentBridge Dashboard running!`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`📍 Network: http://${getLocalIP()}:${PORT}`);
});
