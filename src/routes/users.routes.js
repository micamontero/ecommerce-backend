import { Router } from 'express'
import { verifyToken, requireAdmin } from '../middlewares/auth.middleware.js'
import { upload } from '../middlewares/upload.middleware.js'
import {
  createUser, login, getUsers, getUserById, updateUser, deleteUser
} from '../controllers/users.controller.js'

const router = Router()

router.post('/login', login)
router.post('/', upload.single('avatar'), createUser)
router.get('/', verifyToken, requireAdmin, getUsers)
router.get('/:id', verifyToken, getUserById)
router.put('/:id', verifyToken, upload.single('avatar'), updateUser)
router.delete('/:id', verifyToken, requireAdmin, deleteUser)

export default router
