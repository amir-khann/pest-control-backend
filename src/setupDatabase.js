import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import mysql from 'mysql2/promise'

const schemaPath = path.resolve(process.cwd(), 'sql/01_schema.sql')
const databaseName = process.env.DB_NAME || 'pest_control'
const sslEnabled = String(process.env.DB_SSL || '').toLowerCase() === 'true'

if (!process.env.DB_USER) {
  throw new Error('DB_USER is missing. Add database credentials to backend/.env.')
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: sslEnabled
    ? {
        minVersion: process.env.DB_SSL_MIN_VERSION || 'TLSv1.2',
        rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() === 'true',
      }
    : undefined,
  allowPublicKeyRetrieval: true,
  multipleStatements: true,
})

try {
  const rawSql = await fs.readFile(schemaPath, 'utf8')
  const sql = rawSql.replace(/\bpest_control\b/g, databaseName)
  await connection.query(sql)
  console.log(`MySQL database and schema created successfully: ${databaseName}`)
} finally {
  await connection.end()
}
