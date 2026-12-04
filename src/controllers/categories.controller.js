import Category from '../models/Category.model.js'

// GET /api/categories
export async function getCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 })
  res.json(categories)
}

// POST /api/categories  (admin)
export async function createCategory(req, res) {
  const { name } = req.body
  if (!name) return res.status(400).json({ message: 'El nombre es obligatorio' })
  const category = await Category.create({ name })
  res.status(201).json(category)
}

// PUT /api/categories/:id  (admin)
export async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { name: req.body.name },
    { new: true, runValidators: true }
  )
  if (!category) return res.status(404).json({ message: 'Categoría no encontrada' })
  res.json(category)
}

// DELETE /api/categories/:id  (admin)
export async function deleteCategory(req, res) {
  const category = await Category.findByIdAndDelete(req.params.id)
  if (!category) return res.status(404).json({ message: 'Categoría no encontrada' })
  res.json({ message: 'Categoría eliminada' })
}
