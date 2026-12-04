import { Router } from 'express'
import { verifyToken } from '../middlewares/auth.middleware.js'
import { createPreference, webhook } from '../controllers/payments.controller.js'

const router = Router()

router.post('/create-preference', verifyToken, createPreference)
// Sin verifyToken: quien llama es MercadoPago, no nuestro frontend
router.post('/webhook', webhook)

export default router
