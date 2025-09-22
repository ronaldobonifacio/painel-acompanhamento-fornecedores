const sql = require('mssql');
require('dotenv').config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
    connectTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT) || 30000,
    requestTimeout: parseInt(process.env.DB_REQUEST_TIMEOUT) || 60000
  },
  pool: {
    max: parseInt(process.env.DB_POOL_MAX) || 10,
    min: parseInt(process.env.DB_POOL_MIN) || 1,
    idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT) || 30000
  }
};

const pool = new sql.ConnectionPool(config);
const poolConnect = pool.connect();

// Mecanismo de reconexão com retentativa
const connectWithRetry = async (attempt = 1) => {
  try {
    await poolConnect;
    console.log('✅ Conexão com o banco estabelecida com sucesso');
  } catch (error) {
    console.error(`❌ Falha na conexão (tentativa ${attempt}):`, error.message);
    
    if (attempt < (process.env.DB_RETRY_ATTEMPTS || 3)) {
      const delay = (process.env.DB_RETRY_DELAY || 5000) * attempt;
      console.log(`⌛ Tentando reconexão em ${delay}ms...`);
      setTimeout(() => connectWithRetry(attempt + 1), delay);
    } else {
      console.error('🔥 Falha crítica na conexão com o banco');
      process.exit(1);
    }
  }
};

connectWithRetry();

// Health check do banco
const checkDatabaseHealth = async () => {
  try {
    const request = pool.request();
    const result = await request.query('SELECT 1 AS status');
    return result.recordset[0].status === 1;
  } catch (error) {
    return false;
  }
};

module.exports = {
  sql,
  pool,
  poolConnect,
  checkDatabaseHealth
};