const db = require('../config/db');

exports.listOrders = async (req, res) => {
  const { rows } = await db.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
  res.json(rows);
};

exports.createOrder = async (req, res) => {
  const { productId, qty, targetAccount } = req.body;
  if (!productId || !(qty > 0) || !targetAccount) return res.status(400).json({ error: 'بيانات الطلب ناقصة' });
  res.status(201).json({ status: 'done', productId, qty, targetAccount });
};
