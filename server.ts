import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load env variables
dotenv.config();

const PORT = 3000;
const DB_FILE_PATH = path.join(process.cwd(), 'sms_db.json');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: any = null;
let supabaseTableExists = true;

if (SUPABASE_URL && SUPABASE_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('Supabase client initialized successfully using:', SUPABASE_URL);
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
} else {
  console.log('Supabase credentials missing. Falling back to local filesystem storage (sms_db.json).');
}

// Memory DB with fs persistence
let dbData: { [key: string]: any } = {};

// Load existing database helper
const loadFromFile = () => {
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
};

// Save database helper
const saveDatabaseLocal = () => {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbData, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving database to file:', error);
  }
};

const fetchAllFromSupabase = async () => {
  if (!supabase || !supabaseTableExists) return null;
  try {
    const { data, error } = await supabase
      .from('sms_collections')
      .select('*');
    
    if (error) {
      const isPathError = error.message && error.message.includes('Invalid path specified in request URL');
      if (error.code === '42P01' || isPathError) {
        supabaseTableExists = false;
        console.warn('Supabase table "sms_collections" does not exist yet. Please create it in your Supabase SQL Editor:\n\n' +
                     'CREATE TABLE sms_collections (\n' +
                     '  key TEXT PRIMARY KEY,\n' +
                     '  data JSONB DEFAULT \'[]\'::jsonb,\n' +
                     '  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone(\'utc\'::text, now())\n' +
                     ');\n');
      } else {
        console.error('Error fetching from Supabase:', error.message);
      }
      return null;
    }
    
    const db: { [key: string]: any } = {};
    if (data) {
      data.forEach((row: any) => {
        db[row.key] = row.data;
      });
    }
    return db;
  } catch (err) {
    console.error('Unexpected error fetching from Supabase:', err);
    return null;
  }
};

const updateKeyInSupabase = async (key: string, val: any) => {
  if (!supabase || !supabaseTableExists) return false;
  try {
    const { error } = await supabase
      .from('sms_collections')
      .upsert({ key, data: val, updated_at: new Date().toISOString() });
    
    if (error) {
      const isPathError = error.message && error.message.includes('Invalid path specified in request URL');
      if (error.code === '42P01' || isPathError) {
        supabaseTableExists = false;
      }
      console.error(`Error updating key "${key}" in Supabase:`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`Unexpected error updating key "${key}" in Supabase:`, err);
    return false;
  }
};

const initializeInSupabase = async (fullData: { [key: string]: any }) => {
  if (!supabase || !supabaseTableExists) return false;
  try {
    const rows = Object.entries(fullData).map(([key, val]) => ({
      key,
      data: val,
      updated_at: new Date().toISOString()
    }));
    
    const { error } = await supabase
      .from('sms_collections')
      .upsert(rows);
    
    if (error) {
      const isPathError = error.message && error.message.includes('Invalid path specified in request URL');
      if (error.code === '42P01' || isPathError) {
        supabaseTableExists = false;
      }
      console.error('Error batch upserting to Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Unexpected error batch upserting to Supabase:', err);
    return false;
  }
};

async function startServer() {
  const app = express();

  // Support large payloads (e.g. initial full backup pushes)
  app.use(express.json({ limit: '100mb' }));

  // Load initial database content
  if (supabase) {
    const sbData = await fetchAllFromSupabase();
    if (sbData !== null) {
      dbData = sbData;
      console.log('Database loaded successfully from Supabase!');
    } else {
      loadFromFile();
    }
  } else {
    loadFromFile();
  }

  // SSE Active Clients list
  let sseClients: { id: number; res: express.Response }[] = [];
  let nextClientId = 1;

  // Sync API Routes
  app.get('/api/sync/status', async (req, res) => {
    let supabaseConnected = false;
    let errorMsg = null;
    
    if (supabase) {
      try {
        const { error } = await supabase.from('sms_collections').select('key').limit(1);
        if (!error) {
          supabaseConnected = true;
          supabaseTableExists = true; // The table exists and is readable now!
        } else {
          errorMsg = error.message;
          const isPathError = error.message && error.message.includes('Invalid path specified in request URL');
          if (error.code === '42P01' || isPathError) {
            supabaseTableExists = false;
          }
        }
      } catch (err: any) {
        errorMsg = err.message || String(err);
      }
    }
    
    res.json({
      supabaseActive: !!supabase,
      supabaseConnected,
      supabaseUrl: SUPABASE_URL || null,
      error: errorMsg
    });
  });

  app.get('/api/sync/get-all', async (req, res) => {
    if (supabase) {
      const sbData = await fetchAllFromSupabase();
      if (sbData !== null) {
        dbData = sbData;
      }
    }
    res.json(dbData);
  });

  app.get('/api/sync/get', async (req, res) => {
    const colName = req.query.col as string;
    if (!colName) {
      res.status(400).json({ error: 'Collection name (col) is required' });
      return;
    }
    if (supabase) {
      const sbData = await fetchAllFromSupabase();
      if (sbData !== null) {
        dbData = sbData;
      }
    }
    res.json(dbData[colName] || []);
  });

  app.post('/api/sync/update', async (req, res) => {
    const { colName, data } = req.body;
    if (!colName) {
      res.status(400).json({ error: 'colName is required' });
      return;
    }

    dbData[colName] = data;
    saveDatabaseLocal();

    if (supabase) {
      await updateKeyInSupabase(colName, data);
    }

    // Broadcast update event to all connected devices
    broadcastToClients(colName);
    res.json({ success: true });
  });

  app.post('/api/sync/initialize', async (req, res) => {
    const { fullData } = req.body;
    if (!fullData || typeof fullData !== 'object') {
      res.status(400).json({ error: 'Invalid initialization payload' });
      return;
    }

    // Merge or overwrite if our local DB is completely empty or the client has newer data
    dbData = { ...dbData, ...fullData };
    saveDatabaseLocal();

    if (supabase) {
      await initializeInSupabase(fullData);
    }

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
