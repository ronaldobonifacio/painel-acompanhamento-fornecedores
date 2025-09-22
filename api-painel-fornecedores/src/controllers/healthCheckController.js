// Controller apenas com a lógica - SEM Router
const { checkDatabaseHealth } = require('../config/database');

const healthCheck = async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const status = dbHealth ? 200 : 503;
  
  res.status(status).json({
    status: dbHealth ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    database: dbHealth ? 'connected' : 'disconnected'
  });
};

module.exports = { healthCheck };