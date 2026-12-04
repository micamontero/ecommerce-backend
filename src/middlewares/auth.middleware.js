import jwt from 'jsonwebtoken'

// Verifica el token JWT que manda el frontend en el header:  Authorization: Bearer <token>
export function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null

  if (!token) {
    return res.status(401).json({ message: 'Acceso denegado: falta el token' })
  }

  try {
    // Si el token es válido devuelve el payload ({ id, role, iat, exp })
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch (error) {
    return res.status(401).json({ message: 'Token inválido o vencido' })
  }
}

// Se usa DESPUÉS de verifyToken (necesita req.user)
export { requireAdmin } from './admin.middleware.js'
