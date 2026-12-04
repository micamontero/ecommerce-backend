import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'El nombre es obligatorio'], trim: true },
    description: { type: String, required: [true, 'La descripción es obligatoria'], trim: true },
    price: { type: Number, required: [true, 'El precio es obligatorio'], min: [0, 'El precio no puede ser negativo'] },
    // Guardamos el NOMBRE de la categoría (ej: "Blend"), así el filtro del frontend sigue igual
    category: { type: String, required: [true, 'La categoría es obligatoria'], trim: true },
    // URL pública de la imagen en Cloudinary
    image: { type: String, required: [true, 'La imagen es obligatoria'] },
    stock: { type: Number, default: 0, min: [0, 'El stock no puede ser negativo'] }
  },
  { timestamps: true }
)

export default mongoose.model('Product', productSchema)
