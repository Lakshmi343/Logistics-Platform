const express = require('express');
const routeController = require('../controllers/routeController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Routes
 *   description: Logistics network edges and AI optimization
 */

/**
 * @swagger
 * /routes/optimize:
 *   get:
 *     summary: Calculate optimal path between hubs
 *     tags: [Routes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: sourceId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: destinationId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Shortest path found via Dijkstra
 */
router.route('/')
  .get(routeController.getAllRoutes)
  .post(protect, restrictTo('Admin', 'Dispatcher'), routeController.createRoute);

router.get('/optimize', protect, routeController.optimizeRoute);
router.get('/alerts', protect, routeController.getRecentAlerts);
router.patch('/traffic', protect, restrictTo('Admin', 'Dispatcher'), routeController.updateTraffic);
router.delete('/:id', protect, restrictTo('Admin'), routeController.deleteRoute);

module.exports = router;
