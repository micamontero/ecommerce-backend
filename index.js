import 'dotenv/config'
import dns from 'node:dns'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { connectDB } from './src/config/db.js'
import usersRoutes from './src/routes/users.routes.js'
import productsRoutes from './src/routes/products.routes.js'
import categoriesRoutes from './src/routes/categories.routes.js'
import ordersRoutes from './src/routes/orders.routes.js'
import paymentsRoutes from './src/routes/payments.routes.js'

// DNS de Google: evita errores de resolución con el mongodb+srv:// de Atlas
dns.setServers(['8.8.8.8', '8.8.4.4'])

const app = express()
const PORT = process.env.PORT || 3000
const currentDir = path.dirname(fileURLToPath(import.meta.url))

// Middlewares globales
app.use(cors({ origin: process.env.FRONTEND_URL || true }))
app.use(express.json())
app.use('/images', express.static(path.join(currentDir, 'public/images')))

// Ruta de prueba para chequear que el servidor está vivo
app.get('/', (req, res) => res.json({ message: 'API de AURA Coffee Roasters funcionando ☕' }))

// Rutas de la API
app.use('/api/users', usersRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/payments', paymentsRoutes)

// Ruta inexistente
app.use((req, res) => res.status(404).json({ message: 'Ruta no encontrada' }))

// Manejador de errores de los controllers
app.use((err, req, res, next) => {
  console.error(err)
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(e => e.message).join('. ')
    return res.status(400).json({ message })
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'ID inválido' })
  if (err.code === 11000) return res.status(409).json({ message: 'Ya existe un registro con ese valor único' })
  if (err.name === 'MulterError') return res.status(400).json({ message: err.message })
  res.status(500).json({ message: 'Error interno del servidor' })
})

// La conexión a MongoDB vive en src/config/db.js; acá solo se llama
async function startServer() {
  await connectDB()
  app.listen(PORT, () => console.log(`🚀 Servidor escuchando en http://localhost:${PORT}`))
}

startServer()
