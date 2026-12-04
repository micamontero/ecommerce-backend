import { Router } from 'express'
import { verifyToken, requireAdmin } from '../middlewares/auth.middleware.js'
import {
  getCategories, createCategory, updateCategory, deleteCategory
} from '../controllers/categories.controller.js'

const router = Router()

router.get('/', getCategories)
router.post('/', verifyToken, requireAdmin, createCategory)
router.put('/:id', verifyToken, requireAdmin, updateCategory)
router.delete('/:id', verifyToken, requireAdmin, deleteCategory)

export default router
