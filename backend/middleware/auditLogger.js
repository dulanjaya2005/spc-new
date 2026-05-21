const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Utility function to create an audit log directly from a controller
 * @param {Object} req - The Express request object
 * @param {String} action - A description of the action (e.g., 'UPDATE_STOCK')
 * @param {Object} details - Additional JSON details to store
 */
const logActivity = async (req, action, details) => {
  try {
    const userId = req.user ? req.user.id : null;
    const ip = req.ip || req.connection.remoteAddress;
    
    await AuditLog.create({
      user: userId,
      action: action,
      details: details,
      ipAddress: ip
    });
  } catch (err) {
    logger.error(`Failed to create audit log for action ${action}: ${err.message}`);
  }
};

module.exports = logActivity;
