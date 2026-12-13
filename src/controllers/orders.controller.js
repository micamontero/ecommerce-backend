import Order from '../models/Order.model.js'
import Product from '../models/Product.model.js'

const MERCADOPAGO_URL= "https://api.mercadopago.com/v1/orders"

async function validateProducts(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: { status: 400, message: 'La orden debe tener al menos un producto' } }
  }

  const orderItems = []
  let total = 0

  for (const item of items) {
    const productId = item.product ?? item._id ?? item.id
    const quantity = Number(item.quantity)

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      return { error: { status: 400, message: 'Ítem inválido en la orden' } }
    }

    const product = await Product.findById(productId)
    if (!product) {
      return { error: { status: 404, message: `Producto no encontrado: ${productId}` } }
    }

    if (product.stock < quantity) {
      return {
        error: {
          status: 400,
          message: `Stock insuficiente para ${product.name} (disponible: ${product.stock})`
        }
      }
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity
    })
    total += product.price * quantity
  }

  return { orderItems, total }
}

export async function createOrder(req, res) {
  try {
    const { items } = req.body
    const { orderItems, total, error } = await validateProducts(items)
    if (error) return res.status(error.status).json({ message: error.message })

    const order = await Order.create({
      userId: req.user.id,
      items: orderItems,
      total,
      status: 'pending'
    })

    return res.status(201).json({
      ok: true,
      orderId: order._id,
      order: {
        _id: order._id,
        items: order.items,
        total: order.total,
        status: order.status
      }
    })
  } catch (error) {
    console.error('Error al crear la orden:', error)
    return res.status(500).json({ message: 'Error al crear la orden' })
  }
}

export async function getOrders(req, res) {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user.id }
  const orders = await Order.find(filter)
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
  res.json(orders)
}

export async function getOrderById(req, res) {
  const order = await Order.findById(req.params.id).populate('userId', 'name email')
  if (!order) return res.status(404).json({ message: 'Orden no encontrada' })
  if (req.user.role !== 'admin' && String(order.userId?._id || order.userId) !== String(req.user.id)) {
    return res.status(403).json({ message: 'No autorizado' })
  }
  res.json(order)
}
