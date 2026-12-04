import mongoose from 'mongoose'

// Conecta con MongoDB Atlas usando la URI del .env
export async function connectDB() {
  try {
    const uri = process.env.MONGODB_URI
    if (!uri) throw new Error('Falta MONGODB_URI en el archivo .env')

    await mongoose.connect(uri)
    console.log('✅ Conectado a MongoDB Atlas')
  } catch (error) {
    console.error('❌ Error al conectar con MongoDB:', error.message)
    // Si no hay base de datos, no tiene sentido que el servidor siga corriendo
    process.exit(1)
  }
}
