import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import notesRoutes from './routes/notes.js';
import courseRoutes from './routes/courses.js';
import announcementRoutes from './routes/announcements.js';

const app = express();
const clientOrigin = (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN)?.trim();
if (process.env.NODE_ENV === 'production' && !clientOrigin) {
  throw new Error('CLIENT_URL (or the existing CLIENT_ORIGIN) is required in production');
}
const allowedOrigins = [
  clientOrigin?.replace(/\/+$/, ''),
  ...(process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:5173', 'http://127.0.0.1:5173']),
].filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (origin, callback) => {
    if (origin && allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
app.get('/api/health', (_, res) => res.status(200).json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api', (_, res) => res.status(404).json({ message: 'API endpoint not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  const errorStatus = Number(err.status || err.statusCode);
  const status = Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
    ? errorStatus
    : 500;
  const message = status >= 500
    ? 'Server error'
    : err.message || 'Request failed';
  res.status(status).json({ message });
});
export default app;
