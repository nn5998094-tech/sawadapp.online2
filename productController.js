const db = require('../config/db');

exports.listProducts = async (_req, res) => {
  const { rows } = await db.query('SELECT * FROM products WHERE is_distributed = true ORDER BY id DESC');
  res.json(rows);
};
