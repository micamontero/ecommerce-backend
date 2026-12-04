import Product from '../models/Product.model.js'

// GET /api/products   (admite ?category=Blend)
export async function getProducts(req, res) {
  const filter = req.query.category ? { category: req.query.category } : {}
  const products = await Product.find(filter).sort({ createdAt: -1 })
  res.json(products)
}

// GET /api/products/:id
export async function getProductById(req, res) {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' })
  res.json(product)
}

// POST /api/products  (admin) — multipart/form-data con el campo "image" como archivo
export async function createProduct(req, res) {
  const { name, description, price, category, stock } = req.body

  // La imagen viene como archivo (req.file.path = URL de Cloudinary).
  // Para pruebas con Postman también se acepta una URL en el campo "image" del body.
  const image = req.file?.path ?? req.body.image
  if (!image) {
    return res.status(400).json({ message: 'La imagen del producto es obligatoria' })
  }

  const product = await Product.create({ name, description, price, category, stock, image })
  res.status(201).json(product)
}

// PUT /api/products/:id  (admin) — si no se manda imagen nueva, se conserva la anterior
export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' })

  const { name, description, price, category, stock } = req.body

  if (name !== undefined) product.name = name
  if (description !== undefined) product.description = description
  if (price !== undefined) product.price = price
  if (category !== undefined) product.category = category
  if (stock !== undefined) product.stock = stock

  const newImage = req.file?.path ?? req.body.image
  if (newImage) product.image = newImage

  await product.save()
  res.json(product)
}

// DELETE /api/products/:id  (admin)
export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id)
  if (!product) return res.status(404).json({ message: 'Producto no encontrado' })
  res.json({ message: 'Producto eliminado' })
}
