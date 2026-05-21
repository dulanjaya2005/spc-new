const cron = require('node-cron');
const Inventory = require('../models/Inventory');
const logger = require('../utils/logger');

// We will receive 'app' or 'io' so we can emit socket events
const startCronJobs = (io) => {
  // Run everyday at midnight (0 0 * * *)
  cron.schedule('0 0 * * *', async () => {
    logger.info('Running daily inventory checks (Expiry & Low Stock)...');
    try {
      // 1. Check for Low Stock
      const allStock = await Inventory.find({ quantity: { $gt: 0 } });
      const lowStockItems = allStock.filter(item => item.quantity <= item.minStockAlertLevel);
      
      if (lowStockItems.length > 0) {
        logger.info(`Found ${lowStockItems.length} low stock items during cron job.`);
        if (io) io.emit('alerts:low-stock', lowStockItems);
      }

      // 2. Check for upcoming expiries (within 7 days)
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      
      const expiringItems = await Inventory.find({
        quantity: { $gt: 0 },
        expiryDate: { $lte: nextWeek, $gte: new Date() }
      });

      if (expiringItems.length > 0) {
        logger.info(`Found ${expiringItems.length} items expiring soon.`);
        if (io) io.emit('alerts:expiring-soon', expiringItems);
      }

    } catch (err) {
      logger.error(`Cron job error: ${err.message}`);
    }
  });

  logger.info('Cron jobs initialized successfully.');
};

module.exports = startCronJobs;
