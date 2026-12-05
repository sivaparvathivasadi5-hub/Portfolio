const env = require('./config/env')
const connectDatabase = require('./config/db')
const createApp = require('./app')

async function startServer() {
  await connectDatabase(env.mongoUri)
  const app = createApp({ clientOrigin: env.clientOrigin, jwtSecret: env.jwtSecret, publicBaseUrl: env.publicBaseUrl, cookieSecure: env.cookieSecure })
  const server = app.listen(env.port, () => console.log(`Portfolio Hub API listening on port ${env.port}`))
  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down`)
    server.close(async () => {
      const mongoose = require('mongoose')
      await mongoose.disconnect()
      process.exit(0)
    })
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer().catch((error) => {
  console.error('Unable to start Portfolio Hub API:', error.message)
  process.exit(1)
})
