const express = require('express');
const deliveryController = require('../controllers/deliveryController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(deliveryController.getDeliveries)
  .post(restrictTo('Admin', 'Dispatcher'), deliveryController.createDelivery);

router.patch('/:id/status', deliveryController.updateDeliveryStatus);
router.patch('/location', restrictTo('Driver'), deliveryController.updateDriverLocation);

router.get('/stats', protect, restrictTo('Driver'), deliveryController.getDriverStats);

module.exports = router;
