# POS System API

Production-grade Point of Sale system backend built with NestJS, Prisma, and PostgreSQL.

## Features

- **Multi-role Authentication** (Admin, Cashier)
- **Product Management** (CRUD, stock tracking, low stock alerts)
- **Sales Transactions** (cart, discount, tax, payment methods)
- **Inventory Auto-deduction** (stock decreases on sale)
- **Reports** (daily sales, profit/loss, revenue analysis)
- **JWT Authentication** with role-based access control

## Tech Stack

- **NestJS** 10.x — Backend framework
- **Prisma** 5.x — ORM + migrations
- **PostgreSQL** — Database
- **JWT** — Authentication
- **bcrypt** — Password hashing
- **TypeScript** 4.9 — Type safety

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

```bash
# Update .env with your PostgreSQL connection
DATABASE_URL="postgresql://user:password@localhost:5432/posdb"

# Run migrations
npm run prisma:migrate

# Generate Prisma Client
npm run prisma:generate
```

### 3. Run Development Server

```bash
npm run start:dev
```

Server runs on `http://localhost:3000`

## API Endpoints

### Auth
- `POST /auth/register` — Register new user (admin creates cashiers)
- `POST /auth/login` — Login (returns JWT token)

### Products (requires auth)
- `GET /products` — List all products
- `GET /products/:id` — Get product by ID
- `GET /products/sku/:sku` — Get product by SKU
- `GET /products/low-stock?threshold=10` — Low stock alert
- `POST /products` — Create product (Admin only)
- `PUT /products/:id` — Update product (Admin only)
- `PUT /products/:id/stock` — Update stock (Admin only)
- `DELETE /products/:id` — Delete product (Admin only)

### Sales (requires auth)
- `POST /sales` — Create sale transaction
- `GET /sales` — List all sales
- `GET /sales/:id` — Get sale details
- `GET /sales/today` — Today's sales summary
- `GET /sales/report?startDate=2026-01-01&endDate=2026-12-31` — Sales report

## Example Requests

### Register Admin
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@pos.com",
    "name": "Admin User",
    "password": "admin123",
    "role": "ADMIN"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@pos.com",
    "password": "admin123"
  }'
```

### Create Product
```bash
curl -X POST http://localhost:3000/products \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Laptop",
    "sku": "LAP001",
    "price": 10000000,
    "cost": 8000000,
    "stock": 50,
    "category": "Electronics"
  }'
```

### Create Sale
```bash
curl -X POST http://localhost:3000/sales \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {"productId": 1, "quantity": 2, "price": 10000000}
    ],
    "discount": 500000,
    "tax": 0,
    "paymentMethod": "CASH"
  }'
```

## Database Schema

```prisma
User (id, email, name, password, role, createdAt)
Product (id, name, sku, price, cost, stock, category, description, createdAt)
Sale (id, total, discount, tax, finalTotal, paymentMethod, userId, createdAt)
SaleItem (id, saleId, productId, quantity, price, subtotal)
```

## Deployment

### Railway / Render

1. Create PostgreSQL database
2. Set environment variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `PORT` (optional, defaults to 3000)
3. Deploy via Git or CLI
4. Run migrations: `npm run prisma:migrate`

## Scripts

- `npm run build` — Compile TypeScript
- `npm run start` — Start production server
- `npm run start:dev` — Start dev server with auto-reload
- `npm run prisma:generate` — Generate Prisma Client
- `npm run prisma:migrate` — Run database migrations
- `npm run prisma:studio` — Open Prisma Studio GUI

## License

MIT
