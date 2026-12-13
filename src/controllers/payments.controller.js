import { MercadoPagoConfig, Preference, Payment } from 'mercadopago'
import Order from '../models/Order.model.js'
import Product from '../models/Product.model.js'

const mpClient = () => new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })

const statusMap = { approved: 'paid', rejected: 'cancelled', cancelled: 'cancelled' }

async function applyPaymentToOrder(paymentResult) {
  const newStatus = statusMap[paymentResult.status]
  if (!newStatus || !paymentResult.external_reference) return null

  const order = await Order.findById(paymentResult.external_reference)
  if (!order) return null
  if (order.status !== 'pending') return order

  if (newStatus === 'paid') {
    await Promise.all(
      order.items.map((item) =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } })
      )
    )
  }
  order.status = newStatus
  await order.save()
  return order
}

export async function createPreference(req, res) {
  try {
    const { orderId, items } = req.body
    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '')
    const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
    const publicFront = /^https?:\/\//i.test(frontendUrl) && !/localhost|127\.0\.0\.1/i.test(frontendUrl)
    const publicBack = /^https?:\/\//i.test(backendUrl) && !/localhost|127\.0\.0\.1/i.test(backendUrl)
    const client = mpClient()
    const preference = new Preference(client)

    if (orderId) {
      const order = await Order.findById(orderId)
      if (!order) return res.status(404).json({ message: 'Orden no encontrada' })
      if (String(order.userId) !== String(req.user.id) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'No autorizado' })
      }
      if (order.status !== 'pending') {
        return res.status(400).json({ message: `La orden no esta pendiente (status: ${order.status})` })
      }

      const mpItems = order.items.map((item) => ({
        title: String(item.name),
        quantity: Number(item.quantity),
        unit_price: Number(item.price),
        currency_id: 'ARS'
      }))

      const body = {
        items: mpItems,
        back_urls: {
          success: `${frontendUrl}/payment/success?orderId=${order._id}`,
          failure: `${frontendUrl}/payment/failure?orderId=${order._id}`,
          pending: `${frontendUrl}/payment/pending?orderId=${order._id}`
        },
        external_reference: String(order._id)
      }
      if (publicBack) body.notification_url = `${backendUrl}/api/payments/webhook`
      if (publicFront) body.auto_return = 'approved'

      const result = await preference.create({ body })
      order.checkout_url = result.init_point
      order.mpOrderId = String(result.id)
      await order.save()
      return res.json({ init_point: result.init_point, id: result.id, orderId: order._id })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'orderId o items son requeridos' })
    }

    const mpItems = items.map((item) => ({
      title: String(item.title || item.name),
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price ?? item.price),
      currency_id: item.currency_id || 'ARS'
    }))

    const body = {
      items: mpItems,
      back_urls: {
        success: `${frontendUrl}/payment/success`,
        failure: `${frontendUrl}/payment/failure`,
        pending: `${frontendUrl}/payment/pending`
      }
    }
    if (publicBack) body.notification_url = `${backendUrl}/api/payments/webhook`
    if (publicFront) body.auto_return = 'approved'

    const result = await preference.create({ body })
    return res.json({ init_point: result.init_point, id: result.id })
  } catch (error) {
    console.error('Error creando preferencia:', error?.message || error)
    return res.status(500).json({ message: 'Error creando preferencia de pago' })
  }
}

export async function verifyPayment(req, res) {
  try {
    const { orderId } = req.params
    const order = await Order.findById(orderId)
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' })
    if (String(order.userId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'No autorizado' })
    }

    if (order.status !== 'pending') {
      return res.json({ orderId: order._id, status: order.status, alreadyProcessed: true })
    }

    const payment = new Payment(mpClient())
    const search = await payment.search({
      options: { external_reference: String(order._id), sort: 'date_created', criteria: 'desc' }
    })
    const results = search?.results || []
    const match = results.find((p) => p.status === 'approved') || results[0]

    if (!match) {
      return res.json({ orderId: order._id, status: order.status, payment: null, message: 'No se encontró pago para esta orden' })
    }

    const paymentResult = match.id ? await payment.get({ id: match.id }) : match
    const updated = await applyPaymentToOrder(paymentResult)
    return res.json({
      orderId: order._id,
      status: updated?.status || order.status,
      payment: {
        id: paymentResult.id,
        status: paymentResult.status,
        status_detail: paymentResult.status_detail
      }
    })
  } catch (error) {
    console.error('Error verificando pago:', error?.message || error)
    return res.status(500).json({ message: 'Error verificando pago' })
  }
}

export async function getOrderPayments(req, res) {
  try {
    const { orderId } = req.params
    const order = await Order.findById(orderId)
    if (!order) return res.status(404).json({ message: 'Orden no encontrada' })
    if (String(order.userId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'No autorizado' })
    }

    const payment = new Payment(mpClient())
    const search = await payment.search({
      options: { external_reference: String(order._id), sort: 'date_created', criteria: 'desc' }
    })

    const payments = (search?.results || []).map((p) => ({
      id: p.id,
      status: p.status,
      status_detail: p.status_detail,
      transaction_amount: p.transaction_amount,
      date_created: p.date_created,
      date_approved: p.date_approved,
      payment_method_id: p.payment_method_id,
      payment_type_id: p.payment_type_id
    }))

    return res.json({
      orderId: order._id,
      orderStatus: order.status,
      mpOrderId: order.mpOrderId,
      payments
    })
  } catch (error) {
    console.error('Error consultando pagos en MercadoPago:', error?.message || error)
    return res.status(500).json({ message: 'Error consultando pagos en MercadoPago' })
  }
}

export async function webhook(req, res) {
  const type = req.body?.type ?? req.query?.type ?? req.query?.topic
  const paymentId = req.body?.data?.id ?? req.query?.['data.id'] ?? req.query?.id

  try {
    if ((type === 'payment' || type === 'payment.created') && paymentId) {
      const payment = new Payment(mpClient())
      const result = await payment.get({ id: paymentId })
      await applyPaymentToOrder(result)
      console.log(`Pago ${paymentId}: ${result.status} (orden ${result.external_reference ?? 'sin ref'})`)
    }
  } catch (error) {
    console.error('Error procesando webhook de MercadoPago:', error?.message || error)
  }

  return res.sendStatus(200)
}