import Order from '../models/Order.model.js'
import Product from '../models/Product.model.js'

// POST /api/orders
// Body: { items: [{ product: "<id>", quantity: 2 }, ...] }
// El total lo calcula el SERVIDOR con los precios de la base de datos:
// nunca hay que confiar en un precio que viene del navegador, porque se puede modificar.
export async function createOrder(req, res) {
  const { items } = req.body

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'La orden debe tener al menos un producto' })
  }

  const orderItems = []
  const stockUpdates = []
  let total = 0

  // Primera pasada: validar TODOS los ítems (incluido el stock) antes de tocar nada.
  // Así una orden inválida no descuenta stock a medias.
  for (const item of items) {
    const productId = item.product ?? item._id ?? item.id
    const quantity = Number(item.quantity)

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Ítem inválido en la orden' })
    }

    const product = await Product.findById(productId)
    if (!product) {
      return res.status(404).json({ message: `El producto ${productId} ya no existe` })
    }

    if (product.stock < quantity) {
      return res.status(400).json({
        message: `No hay stock suficiente de ${product.name} (disponible: ${product.stock})`
      })
    }

    orderItems.push({ product: product._id, name: product.name, price: product.price, quantity })
    stockUpdates.push({ productId: product._id, quantity })
    total += product.price * quantity
  }

  const order = await Order.create({ userId: req.user.id, items: orderItems, total })

  // Segunda pasada: descontar el stock ya validado
  await Promise.all(
    stockUpdates.map(({ productId, quantity }) =>
      Product.updateOne({ _id: productId }, { $inc: { stock: -quantity } })
    )
  )

  res.status(201).json(order)
}

// GET /api/orders
// Admin: ve todas las órdenes. Cliente: solo las suyas.
export async function getOrders(req, res) {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user.id }
  const orders = await Order.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
  res.json(orders)
}
