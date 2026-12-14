const { verifyToken } = require('../utils/jwt');

module.exports = (requiredRole = null) => (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'غير مصرح' });
  try {
    const payload = verifyToken(token);
    if (requiredRole && payload.role !== requiredRole) return res.status(403).json({ error: 'صلاحية غير كافية' });
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'جلسة منتهية' });
  }
};
