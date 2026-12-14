const router = require('express').Router();
const ctrl = require('../controllers/productController');
router.get('/', ctrl.listProducts);
module.exports = router;
