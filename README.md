# ShopG — Full Stack E-Commerce Platform

A modern, high-performance grocery and daily essentials e-commerce application built with **Node.js, Express, React, and MongoDB**.

---

## 🚀 Tech Stack

| Layer        | Technology                   |
|--------------|------------------------------|
| Backend      | Node.js & Express.js         |
| Database     | MongoDB (Mongoose ODM)       |
| Auth         | JSON Web Tokens (JWT) & bcrypt|
| Frontend     | React (Single Page Application)|
| AI Module    | Google Gemini API (Chef AI)  |

---

## 📁 Project Structure

```
shop-g-backend/
├── server.js               ← Express app entry point & in-memory MongoDB fallback
├── .env                    ← Environment variables
├── package.json
├── models/
│   ├── User.js             ← User schema (auth, cart, roles)
│   └── Product.js          ← Product schema (name, price, category, image, stock)
├── routes/
│   ├── auth.js             ← Register, Login, Current User API
│   ├── cart.js             ← Cart management endpoints
│   ├── products.js         ← Product listing, details, CRUD, & seeding
│   ├── upload.js           ← Image upload route (Cloudinary integration)
│   └── ai.js               ← Chef AI recipe & ingredient match route
└── middleware/
    └── auth.js             ← JWT protection middleware
```

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint              | Body                       | Auth Required | Description       |
|--------|-----------------------|----------------------------|---------------|-------------------|
| POST   | `/api/auth/register`  | `{ username, password }`   | No            | Create user account|
| POST   | `/api/auth/login`     | `{ username, password }`   | No            | User login, returns JWT token|
| GET    | `/api/auth/me`        | —                          | Yes           | Fetch logged-in user profile|

### Cart Management
| Method | Endpoint              | Body                                            | Description            |
|--------|-----------------------|-------------------------------------------------|------------------------|
| GET    | `/api/cart`           | —                                               | Retrieve active cart   |
| POST   | `/api/cart/add`       | `{ item_name, item_price, quantity, category }` | Add product to cart    |
| PATCH  | `/api/cart/quantity`  | `{ item_name, quantity }`                       | Update product quantity|
| DELETE | `/api/cart/remove`    | `{ item_name }`                                 | Remove product from cart|
| DELETE | `/api/cart/clear`     | —                                               | Clear entire cart      |

### Products
| Method | Endpoint              | Query / Params | Description                     |
|--------|-----------------------|----------------|---------------------------------|
| GET    | `/api/products`       | `?category=`   | Fetch all products / filter category|
| GET    | `/api/products/:id`   | —              | Get single product details      |
| POST   | `/api/products/seed`  | —              | Populate DB with seed products  |

### AI Chef Module
| Method | Endpoint              | Body           | Description                     |
|--------|-----------------------|----------------|---------------------------------|
| POST   | `/api/ai/chef`        | `{ dish }`     | AI recipe & ingredient matching |

---

## 🛠️ Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas connection string)

### 2. Installation & Server Launch
```bash
cd shop-g-backend
npm install
npm run dev
```

---

## 🔐 Key Security Features

- **Password Hashing**: Passwords stored using `bcrypt` salting and hashing.
- **JWT Authorization**: Stateless, secure token authentication.
- **Input Sanitization**: Mongoose schema sanitization protects against injection attacks.
