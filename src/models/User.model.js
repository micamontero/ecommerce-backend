import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: [true, 'El nombre es obligatorio'], 
      trim: true },
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true
    },
    // select: false → la contraseña (hasheada) nunca viaja en las consultas, salvo que se pida a propósito
    password: { 
      type: String, 
      required: [true, 'La contraseña es obligatoria'], 
      select: false },
    role: { 
      type: String, 
      enum: ['admin', 'client'], 
      default: 'client' },
    avatar: { 
      type: String, 
      default: '' },
    birthDate: { 
      type: String, 
      default: '' },
    province: { 
      type: String, 
      default: '' }
  },
  { timestamps: true }
)

export default mongoose.model('User', userSchema)
