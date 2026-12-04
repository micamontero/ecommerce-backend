import mongoose from 'mongoose'

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        // Referencia al producto comprado
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        // Copia del nombre y precio al momento de la compra (si el producto cambia después, la orden no se altera)
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 }
      }
    ],
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'paid', 'cancelled'], default: 'pending' }
  },
  { timestamps: true }
)

export default mongoose.model('Order', orderSchema)
