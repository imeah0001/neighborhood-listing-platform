import { syncQueue } from './syncWorker.js';
import express from 'express';
import pg from 'pg';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { timingSafeEqual } from 'node:crypto';

const app = express();
const pool = new pg.Pool({
  connectionTimeoutMillis: 5000,
  statement_timeout: 5000,
  query_timeout: 6000
});

app.disable('x-powered-by');

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:8080';

app.use((req, res, next) => {
  if (req.headers.origin && req.headers.origin !== allowedOrigin) {
    return res.status(403).json({error: 'Origin not allowed'});
  }
  next();
});

app.use(cors({
  origin: (origin, callback) => callback(null, origin === allowedOrigin),
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-API-Key']
}));

app.use(express.json({ limit: '10kb' }));

const publicLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {error: 'Too many requests. Try again in 15 minutes.'}
});

const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {error: 'Action limit exceeded. Try again in one hour.'}
});

app.use('/api', publicLimiter);
app.use(['/api/admin', '/api/leads'], strictLimiter);

app.use('/api/admin', (req, res, next) => {
  const key = Buffer.from(process.env.ADMIN_API_KEY || '');
  const supplied = Buffer.from(req.get('x-admin-api-key') || '');

  if (!key.length || key.length !== supplied.length ||
      !timingSafeEqual(key, supplied)) {
    return res.status(401).json({error: 'Unauthorized'});
  }
  next();
});

app.get('/api/admin/status', (req, res) => {
  res.json({status: 'authorized'});
});


pool.on('error', error =>
  console.error('Database connection:', error.code)
);

async function health(req, res) {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({
      status: 'unavailable',
      database: 'disconnected'
    });
  }
}

app.get(['/health', '/api/health'], health);

const allowedTypes = [
  'all', 'single-family', 'condo', 'townhouse'
];

app.get('/api/properties', async (req, res) => {
  const { minPrice, propertyType } = req.query;
  const values = [];
  let query = `SELECT id, listing_key, name, street,
    city, state, zip_code, price, bedrooms, rent,
    bathrooms::float8 AS bathrooms, square_feet,
    property_type, image_url, image_alt
    FROM properties WHERE price IS NOT NULL`;

  if (minPrice !== undefined && minPrice !== '') {
    if (typeof minPrice !== 'string' ||
        !/^\d+$/.test(minPrice) ||
        Number(minPrice) > 100000000) {
      return res.status(400).json({
        error: 'Invalid minPrice parameter.'
      });
    }
    values.push(Number(minPrice));
    query += ` AND price >= $${values.length}`;
  }

  if (propertyType !== undefined && propertyType !== '') {
    if (!allowedTypes.includes(propertyType)) {
      return res.status(400).json({
        error: 'Invalid propertyType parameter.'
      });
    }
    if (propertyType !== 'all') {
      values.push(propertyType);
      query += ` AND property_type = $${values.length}`;
    }
  }

  try {
    const result = await pool.query(
      query + ' ORDER BY id LIMIT 50', values
    );
    res.json(result.rows);
  } catch {
    res.status(503).json({
      error: 'Database unavailable. Try again shortly.'
    });
  }
});

function safeDestination(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname === 'example.com' &&
      !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

app.get('/api/sponsors', async (req, res) => {
  const { zip } = req.query;
  if (zip !== undefined &&
      (typeof zip !== 'string' || !/^\d{5}$/.test(zip))) {
    return res.status(400).json({ error: 'Invalid ZIP code.' });
  }

  try {
    const result = await pool.query(`
      SELECT id, name, city, category, active,
             headline, zip_code, target_url
      FROM sponsors
      WHERE active = true AND approved = true
      AND CURRENT_DATE BETWEEN start_date AND end_date
      AND ($1::text IS NULL OR zip_code = $1)
      ORDER BY id LIMIT 50
    `, [zip ?? null]);

    res.json(result.rows
      .filter(s => safeDestination(s.target_url))
      .map(s => ({
        id: s.id,
        name: s.name,
        city: s.city,
        category: s.category,
        active: s.active,
        headline: s.headline,
        zip_code: s.zip_code,
        click_url: '/api/sponsors/' + s.id + '/click'
      })));
  } catch {
    res.status(503).json({ error: 'Database unavailable.' });
  }
});

app.get('/api/sponsors/:id/click', async (req, res) => {
  if (!/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: 'Invalid sponsor.' });
  }

  try {
    const result = await pool.query(`
      SELECT target_url FROM sponsors
      WHERE id = $1 AND active = true AND approved = true
      AND CURRENT_DATE BETWEEN start_date AND end_date
    `, [Number(req.params.id)]);

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Sponsor unavailable.' });
    }

    const target = result.rows[0].target_url;
    if (!safeDestination(target)) {
      return res.status(400).json({
        error: 'Unsafe sponsor destination.'
      });
    }
    res.redirect(302, new URL(target).href);
  } catch {
    res.status(503).json({ error: 'Database unavailable.' });
  }
});

app.get('/api/filters', (req, res) => {
  res.json({
    propertyTypes: allowedTypes,
    minimumPrice: 0,
    maximumPrice: 100000000
  });
});


app.post('/api/admin/trigger-sync', async (req, res) => {
  try {
    const job = await syncQueue.add('manual-reso-sync', {
      triggeredBy: 'admin'
    });
    res.status(202).json({message: 'Sync queued', jobId: job.id});
  } catch {
    res.status(503).json({error: 'Sync queue unavailable'});
  }
});

app.listen(3001, '0.0.0.0', () =>
  console.log('API listening on port 3001')
);
