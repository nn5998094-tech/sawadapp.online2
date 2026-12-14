const db = require('../config/db');

exports.createDepositRequest = async (req, res) => {
  const { amount, currency, method, reference } = req.body;
  if (!(amount > 0)) return res.status(400).json({ error: 'المبلغ غير صالح' });
  const { rows } = await db.query(
    'INSERT INTO deposit_requests (user_id, amount, currency, method, reference, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [req.user.id, amount, currency || 'EGP', method, reference, 'pending']
  );
  res.status(201).json(rows[0]);
};
