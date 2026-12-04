import { Router } from 'express'
import { verifyToken } from '../middlewares/auth.middleware.js'
import { createOrder, getOrders } from '../controllers/orders.controller.js'

const router = Router()

router.get('/', verifyToken, getOrders)
router.post('/', verifyToken, createOrder)

export default router
