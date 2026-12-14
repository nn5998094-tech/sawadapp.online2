const router = require('express').Router();
const auth = require('../middlewares/authMiddleware');
const ctrl = require('../controllers/orderController');
const pay = require('../controllers/paymentController');
router.get('/', auth(), ctrl.listOrders);
router.post('/', auth(), ctrl.createOrder);
router.post('/deposit', auth(), pay.createDepositRequest);
module.exports = router;
