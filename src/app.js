import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import swaggerUi from 'swagger-ui-express'
import { apiRouter } from './routes/api.js'
import { openApiSpec } from './docs/openapi.js'

export const app = express()

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173,https://pest-control-frontend-gamma.vercel.app')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true)
    if (allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error(`CORS blocked for origin: ${origin}`))
  },
  credentials: true,
}))
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'pest-control-api', timestamp: new Date().toISOString() })
})

app.get('/api/openapi.json', (req, res) => {
  res.json(openApiSpec)
})

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  explorer: true,
}))

app.use('/api', apiRouter)

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.originalUrl} not found.` })
})

app.use((error, req, res, next) => {
  console.error(error)
  res.status(error.status || 500).json({ message: error.message || 'Internal server error.' })
})
