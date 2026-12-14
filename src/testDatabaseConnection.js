import { testDatabaseConnection } from './config/database.js'

const run = async () => {
  try {
    const connected = await testDatabaseConnection()
    console.log('TiDB connected successfully!', { connected })
    process.exit(0)
  } catch (error) {
    console.error('Database connection failed:', error.message)
    process.exit(1)
  }
}

run()
