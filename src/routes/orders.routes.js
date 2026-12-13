import { Router } from 'express'
import { verifyToken } from '../middlewares/auth.middleware.js'
import { createOrder, getOrderById, getOrders } from '../controllers/orders.controller.js'

const router = Router()

router.get('/', verifyToken, getOrders)
router.get('/:id', verifyToken, getOrderById)
router.post('/', verifyToken, createOrder)

export default router
