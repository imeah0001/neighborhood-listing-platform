import express from 'express';
import pg from 'pg';
const app = express();
const pool = new pg.Pool({ connectionTimeoutMillis: 5000 });
pool.on('error', error => console.error('Database connection:', error.message));
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error(error.message);
    res.status(503).json({ status: 'unavailable', database: 'disconnected' });
  }
});
for (const table of ['properties', 'sponsors', 'filters']) {
  app.get(`/api/${table}`, async (req, res) => {
    try {
      // The table name comes only from the fixed list above, never user input.
      const result = await pool.query(`SELECT * FROM ${table} ORDER BY id`);
      res.json(result.rows);
    } catch (error) {
      console.error(error.message);
      res.status(503).json({ error: 'Database unavailable. Try again shortly.' });
    }
  });
}
app.listen(3001, '0.0.0.0', () => console.log('API listening on port 3001'));
