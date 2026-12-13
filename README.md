# AURA Coffee Roasters — Backend ☕

API REST del e-commerce AURA Coffee Roasters. Proyecto integrador de Desarrollo Full Stack (tercera entrega).

## Descripción

Servidor con Node.js y Express que gestiona usuarios, productos, categorías, órdenes y pagos. Usa MongoDB Atlas como base de datos, JWT para la autenticación, Cloudinary para las imágenes y MercadoPago (Checkout Pro) como pasarela de pago.

## Tecnologías utilizadas

- Node.js + Express 5
- MongoDB Atlas + Mongoose
- JSON Web Tokens (`jsonwebtoken`) y `bcrypt`
- Multer + Cloudinary (`multer-storage-cloudinary`)
- MercadoPago SDK (Checkout Pro)
- `cors` y `dotenv`

## Instalación

```bash
git clone https://github.com/micamontero/ecommerce-backend
cd ecommerce-backend
npm install
cp .env.example .env     # completá los valores
npm run seed             # crea los usuarios de prueba y las categorías
npm run dev
```

El servidor queda en `http://localhost:3000`.

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto del servidor |
| `MONGODB_URI` | Connection string de MongoDB Atlas |
| `JWT_SECRET` | Clave para firmar los tokens |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Credenciales de Cloudinary |
| `MP_ACCESS_TOKEN` | Access Token de MercadoPago (sandbox) |
| `FRONTEND_URL` | URL del frontend (CORS y `back_urls` de MercadoPago) |
| `BACKEND_URL` | URL pública del backend (webhook de MercadoPago). Si se deja vacía se usa `http://localhost:3000`; en deploy debe ser una URL https pública |

## Usuarios de prueba

| Email | Contraseña | Rol |
|-------|-----------|-----|
| `admin@admin.com` | `1234` | admin |
| `cliente@cliente.com` | `1234` | client |

## Endpoints

### Usuarios — `/api/users`
| Método | Ruta | Auth |
|--------|------|------|
| POST | `/api/users/login` | — |
| POST | `/api/users` | — (registro) |
| GET | `/api/users` | admin |
| GET | `/api/users/:id` | usuario o admin |
| PUT | `/api/users/:id` | usuario o admin |
| DELETE | `/api/users/:id` | admin |

### Productos — `/api/products`
| Método | Ruta | Auth |
|--------|------|------|
| GET | `/api/products` (filtro opcional `?category=`) | — |
| GET | `/api/products/:id` | — |
| POST | `/api/products` (multipart, campo `image`) | admin |
| PUT | `/api/products/:id` | admin |
| DELETE | `/api/products/:id` | admin |

### Categorías — `/api/categories`
| Método | Ruta | Auth |
|--------|------|------|
| GET | `/api/categories` | — |
| POST / PUT / DELETE | `/api/categories[/:id]` | admin |

### Órdenes — `/api/orders`
| Método | Ruta | Auth |
|--------|------|------|
| GET | `/api/orders` (admin ve todas, cliente solo las suyas) | token |
| POST | `/api/orders` | token |

### Pagos — `/api/payments`
| Método | Ruta | Auth |
|--------|------|------|
| POST | `/api/payments/create-preference` | token |
| POST | `/api/payments/webhook` | — (lo llama MercadoPago) |

## Seguridad

- Las contraseñas se guardan hasheadas con bcrypt y nunca se devuelven en las respuestas.
- Las rutas protegidas verifican el JWT (`verifyToken`) y el rol (`requireAdmin`).
- Quien se registra siempre queda con rol `client`; solo un admin puede cambiar roles.
- El total de cada orden lo calcula el servidor con los precios de la base de datos.
- Los secretos viven en `.env`, que no se sube a GitHub.

## Deploy (Render)

- **Build Command:** `npm install`
- **Start Command:** `node index.js`
- Cargar todas las variables de entorno en el panel de Render (con `FRONTEND_URL` y `BACKEND_URL` reales).

## Deploy en producción

- Backend: https://ecommerce-backend-a5r8.onrender.com
- Frontend: https://ecommerce-frontend-mix3.onrender.com
- Repositorio frontend: https://github.com/micamontero/ecommerce-frontend

> El plan gratuito de Render puede tardar unos segundos en responder tras inactividad.
