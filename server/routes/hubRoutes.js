const express = require('express');
const hubController = require('../controllers/hubController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Hubs
 *   description: Logistics warehouse and hub management
 */

/**
 * @swagger
 * /hubs:
 *   get:
 *     summary: Get all hubs
 *     tags: [Hubs]
 *     responses:
 *       200:
 *         description: List of all logistics hubs
 *   post:
 *     summary: Create a new hub
 *     tags: [Hubs]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, location]
 *             properties:
 *               name: { type: string }
 *               location: 
 *                 type: object
 *                 properties:
 *                   lat: { type: number }
 *                   lng: { type: number }
 *     responses:
 *       201:
 *         description: Hub created
 */
router.route('/')
  .get(hubController.getAllHubs)
  .post(protect, restrictTo('Admin'), hubController.createHub);

router.route('/:id')
  .get(hubController.getHub)
  .patch(protect, restrictTo('Admin'), hubController.updateHub)
  .delete(protect, restrictTo('Admin'), hubController.deleteHub);

module.exports = router;
