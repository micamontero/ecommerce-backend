import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import User from '../models/User.model.js'

const SALT_ROUNDS = 10

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    birthDate: user.birthDate,
    province: user.province,
    createdAt: user.createdAt
  }
}

export async function createUser(req, res) {
  const { name, email, password, birthDate, province } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Nombre, email y contraseña son obligatorios' })
  }

  const exists = await User.findOne({ email: email.toLowerCase() })
  if (exists) {
    return res.status(409).json({ message: 'Ya existe un usuario con ese email' })
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)

  // El rol no se toma del body: quien se registra siempre es "client"
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    birthDate,
    province,
    avatar: req.file?.path
  })

  res.status(201).json({ message: 'Usuario creado', user: publicUser(user) })
}

export async function login(req, res) {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: 'Email y contraseña son obligatorios' })
  }

  // select('+password') porque en el modelo la contraseña está oculta por defecto
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password')

  const validPassword = user && (await bcrypt.compare(password, user.password))
  if (!validPassword) {
    return res.status(401).json({ message: 'Email o contraseña incorrectos' })
  }

  const token = jwt.sign(
    { id: user._id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

  res.json({ token, user: publicUser(user) })
}

export async function getUsers(req, res) {
  const users = await User.find().sort({ createdAt: -1 })
  res.json(users.map(publicUser))
}

export async function getUserById(req, res) {
  if (req.user.id !== req.params.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'No podés ver los datos de otro usuario' })
  }
  const user = await User.findById(req.params.id)
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
  res.json(publicUser(user))
}

export async function updateUser(req, res) {
  const isAdmin = req.user.role === 'admin'
  if (req.user.id !== req.params.id && !isAdmin) {
    return res.status(403).json({ message: 'No podés modificar a otro usuario' })
  }

  const user = await User.findById(req.params.id).select('+password')
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })

  const { name, email, password, birthDate, province, role } = req.body

  if (name !== undefined) user.name = name
  if (email !== undefined) user.email = email
  if (birthDate !== undefined) user.birthDate = birthDate
  if (province !== undefined) user.province = province
  if (password) user.password = await bcrypt.hash(password, SALT_ROUNDS)
  if (req.file) user.avatar = req.file.path
  if (role && isAdmin) user.role = role

  await user.save()
  res.json(publicUser(user))
}

export async function deleteUser(req, res) {
  const user = await User.findByIdAndDelete(req.params.id)
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
  res.json({ message: 'Usuario eliminado' })
}
