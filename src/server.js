import 'dotenv/config'
import { app } from './app.js'

const port = Number(process.env.PORT || 5050)

app.listen(port, () => {
  console.log(`Pest Control API running at http://localhost:${port}`)
  console.log(`Health: http://localhost:${port}/api/health`)
})
