import { MercadoPagoConfig, Preference, Payment } from 'mercadopago'
import Order from '../models/Order.model.js'

// POST /api/payments/create-preference
// Body: { items: [{ title, quantity, unit_price, currency_id }], orderId }
export async function createPreference(req, res) {
  const { items, orderId } = req.body

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'No hay productos para pagar' })
  }

  const invalid = items.some(item =>
    !item.title ||
    !(Number(item.quantity) > 0) ||
    !(Number(item.unit_price) >= 0)
  )
  if (invalid) {
    return res.status(400).json({ message: 'Hay ítems con datos inválidos' })
  }

  // Dejamos solo los campos que MercadoPago necesita y nos aseguramos de que los números sean números
  const mpItems = items.map(item => ({
    title: String(item.title),
    quantity: Number(item.quantity),
    unit_price: Number(item.unit_price),
    currency_id: item.currency_id || 'ARS'
  }))

  // El access token vive SOLO en el backend (.env). Nunca va al frontend.
  const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })
  const preference = new Preference(client)

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`

  const body = {
    items: mpItems,
    back_urls: {
      success: `${frontendUrl}/payment/success`,
      failure: `${frontendUrl}/payment/failure`,
      pending: `${frontendUrl}/payment/pending`
    },
    notification_url: `${backendUrl}/api/payments/webhook`
  }

  // Vinculamos la preferencia con nuestra orden para poder actualizarla en el webhook
  if (orderId) body.external_reference = String(orderId)

  // auto_return solo aplica cuando el retorno es público (https)
  if (frontendUrl.startsWith('https://')) body.auto_return = 'approved'

  const result = await preference.create({ body })

  // init_point = URL de la página de pago de MercadoPago
  res.json({ init_point: result.init_point, id: result.id })
}

// POST /api/payments/webhook
// MercadoPago llama a este endpoint (no el frontend) para avisar el resultado de un pago.
export async function webhook(req, res) {
  const type = req.body?.type ?? req.query?.type
  const paymentId = req.body?.data?.id ?? req.query?.['data.id'] ?? req.query?.id

  try {
    if (type === 'payment' && paymentId) {
      const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN })
      const payment = new Payment(client)

      // Consultamos el pago real (no confiamos en el body de la notificación)
      const result = await payment.get({ id: paymentId })

      // Mapeamos el estado de MercadoPago al estado de nuestra orden
      const statusMap = { approved: 'paid', rejected: 'cancelled', cancelled: 'cancelled' }
      const newStatus = statusMap[result.status]

      if (newStatus && result.external_reference) {
        await Order.findByIdAndUpdate(result.external_reference, { status: newStatus })
      }

      console.log(`🔔 Pago ${paymentId}: ${result.status} (orden ${result.external_reference ?? 'sin referencia'})`)
    }
  } catch (error) {
    console.error('Error procesando webhook de MercadoPago:', error.message)
  }

  // Siempre 200, si no MercadoPago reintenta la notificación una y otra vez
  res.sendStatus(200)
}
