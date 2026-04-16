# 💰 Financial Tracker

[![Full Stack](https://img.shields.io/badge/Full_Stack-Frontend+Backend-blue?style=flat&logo=react)](https://github.com/)
[![Modern UI](https://img.shields.io/badge/UI-Professional_Dark-blueviolet?style=flat&logo=css3)](https://github.com/)

**A modern, full-stack personal finance management application** with beautiful dashboard, real-time analytics, API-driven backend, and seamless user experience. Track income/expenses, manage budgets, monitor accounts, set goals, and gain insights—all in one place.

## ✨ Features

### Frontend (Zero-setup, Instant Demo)
- **📊 Interactive Dashboard**: Net worth trends, cashflow analysis, predictive alerts, spending heatmaps
- **💳 Smart Transactions**: CRUD with attachments, bulk edit, recurring rules, infinite scroll, advanced filters/search
- **🎯 Budget Tracking**: Monthly budgets with category breakdowns, daily safe-spend limits
- **🏦 Account Management**: Multiple accounts (bank/manual), reconciliation tools, balance tracking
- **📈 Advanced Analytics**: Charts (donut, line, bar), year-over-year trends, category heatmaps, income ratios
- **🎨 Premium UI/UX**: Professional dark/light themes, animations, command palette (Cmd+K), privacy mode, confetti 🎉
- **🔧 Power Tools**: CSV/JSON import/export, localStorage sync, round-up automation, transfer funds
- **📱 Responsive**: Mobile-first design, perfect on all devices

### Backend (Production-Ready API)
- **🔐 Secure Auth**: JWT-based register/login, bcrypt passwords
- **💾 Full CRUD**: Transactions, Accounts, Budgets with Zod validation
- **🗄️ Database**: Prisma ORM (SQLite dev → PostgreSQL prod)
- **🛡️ Security**: Helmet, CORS, input sanitization
- **📈 Scalable**: TypeScript, Express, demo data seeded

## 🎯 Live Demo

Open `index.html` instantly—no setup required!

```bash
open index.html
```

**Demo Credentials** (after backend setup):
```
Email: demo@financetracker.com
Password: demo123
```

## 🚀 Quick Start

### Frontend (5 seconds)
```bash
# Just open!
open index.html
```

### Full Stack (Backend + API Sync)

1. **Backend Setup**
```bash
cd backend
npm install
npm run db:generate
npm run db:push
npm run db:seed      # Creates demo data
npm run dev          # http://localhost:3001
```

2. **Frontend API Connection**
- Uncomment API calls in `finance-tracker-api-integration.js`
- Set `API_BASE_URL = 'http://localhost:3001'`
- Enjoy real-time sync!

## 🛠️ Backend Development

See detailed [Backend README](backend/README.md) for:

```
✅ npm scripts (dev/build/db:*)
✅ All API endpoints (auth/transactions/accounts/budgets)
✅ Environment variables
✅ cURL testing examples
✅ Production deployment (Railway/Vercel)
✅ Tech stack: Node/Express/TS/Prisma/Zod/JWT/bcrypt
```

### API Base URL
```
http://localhost:3001
```

**Key Endpoints**:
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | JWT login |
| GET | `/api/transactions` | Yes | List transactions |
| POST | `/api/transactions` | Yes | Create transaction |
| PUT/DELETE | `/api/transactions/:id` | Yes | Update/Delete |
| GET/POST | `/api/accounts` | Yes | Accounts CRUD |
| GET/POST | `/api/budgets` | Yes | Budgets |

## 📱 Screenshots

### Dashboard
![Dashboard](https://via.placeholder.com/1200x700/1e293b/ffffff?text=Dashboard+-+Net+Worth+Trends+💹)

### Transactions
![Transactions](https://via.placeholder.com/1200x500/1e293b/ffffff?text=Transactions+-+Smart+CRUD+📱)

### Analytics
![Analytics](https://via.placeholder.com/1200x500/1e293b/ffffff?text=Analytics+-+Heatmaps+%26+Trends+📊)

*(Replace placeholders with actual screenshots)*

## 🚀 Deployment

### Frontend (Static)
```
Vercel/Netlify: Drag/drop entire folder
GitHub Pages: Deploy /docs folder
```

### Backend
```
Railway/Heroku: npm run build && npm start
DATABASE_URL=postgresql://... (prod)
```

### Full Stack
```
Frontend: Vercel
Backend+DB: Railway/Supabase
CORS: Set FRONTEND_URL=https://your-vercel-app.vercel.app
```

## 🛣️ Roadmap

From `TODO.md`:

```
✅ Phase 1: Backend Setup (Prisma/DB/API)
✅ Phase 2: Core API (Auth/Transactions/Accounts/Budgets)

⏳ Phase 3: Frontend Integration
- [ ] Login/register pages
- [ ] Replace localStorage → API calls
- [ ] JWT token management
- [ ] Realtime sync

⏳ Phase 4: Production
- [ ] PostgreSQL migration
- [ ] Deploy (Vercel + Railway)
```

## 🧪 Local Development

```bash
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend (static server optional)
npx serve .    # or just open index.html

# Test API
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@financetracker.com","password":"demo123"}'
```

## 🔧 Tech Stack

```
Frontend: HTML5/CSS3/Vanilla JS, Chart.js, Responsive Design
Backend: Node.js, Express, TypeScript, Prisma (SQLite/PostgreSQL)
API: JWT Auth, Zod Validation, bcrypt, Helmet, CORS
Storage: LocalStorage (frontend), Prisma ORM (backend)
Build: None (zero-config)
```

## 🤝 Contributing

1. Fork → Clone → Create branch
2. Backend: `cd backend && npm install && npm run dev`
3. Frontend: `open index.html`
4. PR with clear description

## 📄 License

MIT License - see [LICENSE](LICENSE) or create one.

---

⭐ Star on GitHub | 👨‍💻 Issues welcome!
