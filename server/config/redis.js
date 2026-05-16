const Redis = require('ioredis');
const logger = require('./logger');

const redisClient = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  maxRetriesPerRequest: 1, // Fail fast in dev
  retryStrategy(times) {
    if (times > 3) return null; // Stop retrying after 3 attempts
    return Math.min(times * 100, 2000);
  }
});

redisClient.on('connect', () => {
  logger.info('Redis client connected');
});

let errorLogged = false;
redisClient.on('error', (err) => {
  if (!errorLogged) {
    logger.warn('Redis is unavailable. Caching and Queues will be disabled.');
    errorLogged = true;
  }
});

module.exports = redisClient;
