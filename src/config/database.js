import 'dotenv/config'
import mysql from 'mysql2/promise'

const dbHost = process.env.DB_HOST || '127.0.0.1'
const dbPort = Number(process.env.DB_PORT || 3306)
const dbSslRaw = process.env.DB_SSL
const autoEnableTls = dbHost.includes('tidbcloud.com') || dbPort === 4000
const sslEnabled = dbSslRaw
  ? String(dbSslRaw).toLowerCase() === 'true'
  : autoEnableTls

export const database = mysql.createPool({
  host: dbHost,
  port: dbPort,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'pest_control',
  ssl: sslEnabled
    ? {
        minVersion: process.env.DB_SSL_MIN_VERSION || 'TLSv1.2',
        rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() === 'true',
      }
    : undefined,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
  multipleStatements: false,
})

export const testDatabaseConnection = async () => {
  const [rows] = await database.query('SELECT 1 AS connected')
  return rows[0]?.connected === 1
}
