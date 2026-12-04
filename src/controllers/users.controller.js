import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import User from '../models/User.model.js'

const SALT_ROUNDS = 10

// Quita la contraseña y arma el objeto de usuario que se le devuelve al frontend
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

// POST /api/users  → registro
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

  // El rol NO se toma del body: cualquiera que se registre es "client".
  // (Si no, cualquiera podría crearse una cuenta admin mandando role: "admin")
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

// POST /api/users/login
export async function login(req, res) {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: 'Email y contraseña son obligatorios' })
  }

  // select('+password') porque en el modelo la contraseña viene oculta por defecto
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password')

  // Mismo mensaje para "no existe" y "contraseña incorrecta": no damos pistas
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

// GET /api/users  (solo admin)
export async function getUsers(req, res) {
  const users = await User.find().sort({ createdAt: -1 })
  res.json(users.map(publicUser))
}

// GET /api/users/:id  (el propio usuario o un admin)
export async function getUserById(req, res) {
  if (req.user.id !== req.params.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'No podés ver los datos de otro usuario' })
  }
  const user = await User.findById(req.params.id)
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
  res.json(publicUser(user))
}

// PUT /api/users/:id  (el propio usuario o un admin; admite imagen de avatar)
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
  // Solo un admin puede cambiar roles
  if (role && isAdmin) user.role = role

  await user.save()
  res.json(publicUser(user))
}

// DELETE /api/users/:id  (solo admin)
export async function deleteUser(req, res) {
  const user = await User.findByIdAndDelete(req.params.id)
  if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
  res.json({ message: 'Usuario eliminado' })
}
