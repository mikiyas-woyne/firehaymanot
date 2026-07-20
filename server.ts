import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const DB_FILE_PATH = path.join(process.cwd(), 'sms_db.json');

// Memory DB with fs persistence
let dbData: { [key: string]: any } = {};

// Load existing database if available
try {
  if (fs.existsSync(DB_FILE_PATH)) {
    const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    dbData = JSON.parse(fileContent);
    console.log('Database loaded successfully from:', DB_FILE_PATH);
  } else {
    console.log('No existing database file found. Starting with a fresh memory store.');
  }
} catch (error) {
  console.error('Error loading database file:', error);
}

// Save database helper
const saveDatabase = () => {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbData, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving database to file:', error);
  }
};

async function startServer() {
  const app = express();

  // Support large payloads (e.g. initial full backup pushes)
  app.use(express.json({ limit: '100mb' }));

  // SSE Active Clients list
  let sseClients: { id: number; res: express.Response }[] = [];
  let nextClientId = 1;

  // Sync API Routes
  app.get('/api/sync/get-all', (req, res) => {
    res.json(dbData);
  });

  app.get('/api/sync/get', (req, res) => {
    const colName = req.query.col as string;
    if (!colName) {
      res.status(400).json({ error: 'Collection name (col) is required' });
      return;
    }
    res.json(dbData[colName] || []);
  });

  app.post('/api/sync/update', (req, res) => {
    const { colName, data } = req.body;
    if (!colName) {
      res.status(400).json({ error: 'colName is required' });
      return;
    }

    dbData[colName] = data;
    saveDatabase();

    // Broadcast update event to all connected devices
    broadcastToClients(colName);
    res.json({ success: true });
  });

  app.post('/api/sync/initialize', (req, res) => {
    const { fullData } = req.body;
    if (!fullData || typeof fullData !== 'object') {
      res.status(400).json({ error: 'Invalid initialization payload' });
      return;
    }

    // Merge or overwrite if our local DB is completely empty or the client has newer data
    dbData = { ...dbData, ...fullData };
    saveDatabase();

    broadcastToClients('all');
    res.json({ success: true });
  });

  // Server-Sent Events (SSE) for real-time live sync
  app.get('/api/sync/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Turn off Nginx/Proxy buffering!
    res.flushHeaders(); // Establish the stream immediately

    const clientId = nextClientId++;
    sseClients.push({ id: clientId, res });

    // Send initial connection comment
    res.write(`: connected (client ${clientId})\n\n`);

    // Keep connection alive with 15-second pings
    const pingInterval = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(pingInterval);
      sseClients = sseClients.filter(c => c.id !== clientId);
      console.log(`SSE Client ${clientId} disconnected. Active clients: ${sseClients.length}`);
    });

    console.log(`SSE Client ${clientId} connected. Active clients: ${sseClients.length}`);
  });

  // Broadcast helper
  function broadcastToClients(colName: string) {
    const payload = JSON.stringify({ colName });
    sseClients.forEach(client => {
      try {
        client.res.write(`data: ${payload}\n\n`);
      } catch (e) {
        console.error(`Error sending SSE to client ${client.id}:`, e);
      }
    });
  }

  // Vite middleware for dev / static server for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Mounted Vite dev middleware.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving production static bundle from:', distPath);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Church Sunday School Student Management server listening on port ${PORT}`);
  });
}

startServer();
