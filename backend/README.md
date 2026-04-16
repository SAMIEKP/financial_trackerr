# Financial Tracker Backend API

Backend API for the Financial Tracker application built with Node.js, Express, TypeScript, and Prisma.

## 🚀 Quick Start

### Prerequisites
- Node.js >= 20.0.0
- npm or yarn

### Installation

1. **Install dependencies:**
```bash
cd backend
npm install
```

2. **Set up database:**
```bash
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:seed      # Seed with demo data
```

3. **Start development server:**
```bash
npm run dev
```

Server will run on: `http://localhost:3001`

## 📝 Demo Credentials

After running `npm run db:seed`:
- **Email:** demo@financetracker.com
- **Password:** demo123

## 🔐 Authentication

All API endpoints (except `/health`, `/api/auth/register`, and `/api/auth/login`) require JWT authentication.

**Include token in headers:**
```
Authorization: Bearer <your-jwt-token>
```

## 📡 API Endpoints

### Health Check
```
GET /health
```

### Authentication

**Register:**
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Login:**
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Transactions

**Get all transactions:**
```http
GET /api/transactions
Authorization: Bearer <token>
```

**Create transaction:**
```http
POST /api/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "description": "Grocery Shopping",
  "amount": 145.50,
  "type": "expense",
  "category": "Food",
  "date": "2026-03-05",
  "accountId": "optional-account-id"
}
```

**Update transaction:**
```http
PUT /api/transactions/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "description": "Updated Description",
  "amount": 150.00,
  "type": "expense",
  "category": "Food",
  "date": "2026-03-05"
}
```

**Delete transaction:**
```http
DELETE /api/transactions/:id
Authorization: Bearer <token>
```

### Accounts

**Get all accounts:**
```http
GET /api/accounts
Authorization: Bearer <token>
```

**Create account:**
```http
POST /api/accounts
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Savings Account",
  "type": "bank",
  "balance": 1000.00
}
```

### Budgets

**Get all budgets:**
```http
GET /api/budgets
Authorization: Bearer <token>
```

**Create/Update budget:**
```http
POST /api/budgets
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 3000,
  "period": "monthly"
}
```

## 🛠️ Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build TypeScript to JavaScript
npm run start        # Start production server
npm run db:push      # Push Prisma schema to database
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run database migrations
npm run db:studio    # Open Prisma Studio (database GUI)
npm run db:seed      # Seed database with demo data
```

## 📦 Tech Stack

- **Runtime:** Node.js with TypeScript
- **Framework:** Express.js
- **Database:** SQLite (development) via Prisma ORM
- **Authentication:** JWT (JSON Web Tokens)
- **Password Hashing:** bcryptjs
- **Validation:** Zod
- **Security:** Helmet, CORS

## 🔒 Security Features

- Password hashing with bcrypt
- JWT authentication with 7-day expiry
- CORS protection
- Helmet security headers
- Input validation with Zod
- SQL injection prevention (via Prisma)

## 📊 Database Schema

- **User** - User accounts with authentication
- **Account** - Bank/manual accounts
- **Transaction** - Financial transactions (income/expense)
- **Budget** - Monthly/yearly budgets

## 🧪 Testing with cURL

**Register:**
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123","name":"Test User"}'
```

**Login:**
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@financetracker.com","password":"demo123"}'
```

**Get Transactions (with token):**
```bash
curl http://localhost:3001/api/transactions \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 🚀 Production Deployment

1. **Change environment variables in `.env`:**
```env
DATABASE_URL="postgresql://user:password@host:5432/dbname"
JWT_SECRET="your-super-secret-production-key"
NODE_ENV="production"
PORT=3001
FRONTEND_URL="https://your-frontend-domain.com"
```

2. **Build and start:**
```bash
npm run build
npm start
```

3. **Recommended platforms:**
   - Railway.app
   - Heroku
   - DigitalOcean
   - AWS

## 📝 Environment Variables

```env
DATABASE_URL="file:./dev.db"          # Database connection string
JWT_SECRET="your-secret-key"          # JWT signing secret
NODE_ENV="development"                # Environment (development/production)
PORT=3001                             # Server port
FRONTEND_URL="http://localhost:3000"  # Frontend URL for CORS
```

## 🐛 Troubleshooting

**Database errors:**
```bash
npm run db:push
npm run db:seed
```

**Prisma client not generated:**
```bash
npm run db:generate
```

**Port already in use:**
Change PORT in `.env` file

## 📄 License

MIT

## 👨‍💻 Author

BLACKBOXAI
