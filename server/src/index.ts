import express from 'express';
import cors from 'cors';
import { initDatabase } from './db/database';
import weatherRouter from './routes/weather';
import droughtRouter from './routes/drought';
import alertsRouter from './routes/alerts';
import telemetryRouter from './routes/telemetry';
import pushRouter from './routes/push';
import { startAlertCron } from './jobs/alertCron';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: [
      'https://bhumiguard.vercel.app',
      /^https:\/\/bhumiguard.*\.vercel\.app$/,
      'https://spoco-client.vercel.app',
      'https://spoco-client-aditya-sindhes-projects.vercel.app',
      /^https:\/\/spoco-client.*\.vercel\.app$/,
      'http://localhost:5173',
    ],
    credentials: true,
  })
);
app.use(express.json());

initDatabase();
startAlertCron();

app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'BhumiGuard Weather & Disaster Engine',
    health: '/api/health',
    endpoints: [
      '/api/weather/current',
      '/api/weather/forecast',
      '/api/weather/history',
      '/api/drought/north-karnataka',
      '/api/alerts/active',
      '/api/telemetry/stream',
      '/api/push/public-key',
    ],
    time: new Date().toISOString(),
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'BhumiGuard Weather & Disaster Engine', time: new Date().toISOString() });
});

app.use('/api/weather', weatherRouter);
app.use('/api/drought', droughtRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/telemetry', telemetryRouter);
app.use('/api/push', pushRouter);

app.listen(PORT, () => {
  console.log(`[SERVER] BhumiGuard API running on http://localhost:${PORT}`);
});
