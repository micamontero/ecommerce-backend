import { Router } from 'express'
import { verifyToken } from '../middlewares/auth.middleware.js'
import { createPreference, getOrderPayments, verifyPayment, webhook } from '../controllers/payments.controller.js'

const router = Router()

router.post('/create-preference', verifyToken, createPreference)
router.get('/verify/:orderId', verifyToken, verifyPayment)
router.get('/order/:orderId', verifyToken, getOrderPayments)
// Sin verifyToken: lo llama MercadoPago, no el frontend
router.post('/webhook', webhook)

export default router
