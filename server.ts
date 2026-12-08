import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import aiHandler, { type AiRequest, type AiResponse } from './api/ai/[action].ts';

// Load .env first, then let .env.local override if present
dotenv.config();
dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // One shared, authenticated AI handler (same code that runs on Vercel).
  app.all('/api/ai/:action', (req, res) => {
    aiHandler(req as unknown as AiRequest, res as unknown as AiResponse).catch((err) => {
      console.error('[server] Uncaught AI handler error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Internal AI handler error. Please try again.' });
      }
    });
  });

  // Strict API guard: never let any /api route fall through to Vite SPA index.html
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'AI API endpoint not found.' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SiswaBajet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
