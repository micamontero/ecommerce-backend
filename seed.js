// Carga los datos de prueba. Se puede correr varias veces sin duplicar nada:
//   npm run seed
import 'dotenv/config'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { connectDB } from './src/config/db.js'
import User from './src/models/User.model.js'
import Category from './src/models/Category.model.js'
import Product from './src/models/Product.model.js'

await connectDB()

const productImages = {
  1: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983731/product-1.png',
  2: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983732/product-2.png',
  3: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983732/product-3.png',
  4: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983734/product-4.png',
  5: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983733/product-5.png',
  6: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983734/product-6.png',
  7: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983735/product-7.png',
  8: 'https://res.cloudinary.com/rehrynlb/image/upload/v1795983736/product-8.png'
}

const users = [
  { name: 'Admin', email: 'admin@admin.com', password: '1234', role: 'admin' },
  { name: 'Cliente', email: 'cliente@cliente.com', password: '1234', role: 'client' }
]

for (const u of users) {
  const hashed = await bcrypt.hash(u.password, 10)
  await User.updateOne(
    { email: u.email },
    { $set: { name: u.name, password: hashed, role: u.role } },
    { upsert: true }
  )
  console.log(`👤 Usuario listo: ${u.email} (${u.role})`)
}

const categories = ['Single Origin', 'Blend', 'Accesorio', 'Kit']
for (const name of categories) {
  await Category.updateOne({ name }, { $set: { name } }, { upsert: true })
  console.log(`🏷️  Categoría lista: ${name}`)
}

const products = [
  {
    number: 1, name: 'Sierra Negra', price: 18500, stock: 25, category: 'Single Origin',
    description: 'Café de especialidad proveniente de fincas seleccionadas. Presenta notas de chocolate amargo, frutos secos y un final dulce equilibrado. Ideal para métodos filtrados y espresso.'
  },
  {
    number: 2, name: 'Etiopía Yirgacheffe', price: 21000, stock: 14, category: 'Single Origin',
    description: 'Café de especialidad de origen etíope, reconocido por sus perfiles aromáticos expresivos. Se propone un perfil floral y cítrico, con una acidez brillante y un final delicado. Ideal para métodos filtrados.'
  },
  {
    number: 3, name: 'Colombia Huila', price: 19500, stock: 80, category: 'Single Origin',
    description: 'Café de especialidad proveniente de la región de Huila, Colombia. Se propone un perfil dulce y frutal, con notas de caramelo y chocolate que aportan equilibrio. Ideal para métodos filtrados y espresso.'
  },
  {
    number: 4, name: 'Brasil Cerrado', price: 16000, stock: 17, category: 'Blend',
    description: 'Café de perfil clásico y envolvente, diseñado para ofrecer una taza de buen cuerpo y dulzor persistente. Se propone una combinación de chocolate, avellanas y caramelo. Ideal para espresso y bebidas a base de leche.'
  },
  {
    number: 5, name: 'Guatemala Antigua', price: 20000, stock: 75, category: 'Single Origin',
    description: 'Café de especialidad de origen guatemalteco, con un perfil propuesto complejo y equilibrado. Las notas de cacao, ciruela y especias dulces aportan profundidad y un final persistente. Ideal para métodos filtrados y espresso.'
  },
  {
    number: 6, name: 'Espresso Clásico', price: 14500, stock: 79, category: 'Blend',
    description: 'Blend de café pensado para lograr un espresso de carácter intenso y cuerpo envolvente. Se propone un perfil de chocolate, nuez tostada y caramelo, con un final prolongado. Ideal para espresso y preparaciones con leche.'
  },
  {
    number: 7, name: 'Molinillo Manual', price: 38900, stock: 39, category: 'Accesorio',
    description: 'Molinillo práctico para disfrutar del café recién molido y preparar cada taza a tu manera.'
  },
  {
    number: 8, name: 'Kit Iniciación', price: 52000, stock: 20, category: 'Kit',
    description: 'Todo lo esencial para dar tus primeros pasos en el mundo del café de especialidad, reunido en un solo set.'
  }
]

for (const p of products) {
  await Product.updateOne(
    { name: p.name },
    {
      $set: {
        name: p.name,
        description: p.description,
        price: p.price,
        stock: p.stock,
        category: p.category,
        image: productImages[p.number]
      }
    },
    { upsert: true }
  )
  console.log(`☕ Producto listo: ${p.name}`)
}

await mongoose.disconnect()
console.log('✅ Seed terminado')
process.exit(0)
