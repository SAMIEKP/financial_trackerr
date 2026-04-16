import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

const app = express();
const prisma = new PrismaClient();

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ['http://localhost:3000', 'http://localhost:5500', 'null'], // null for file:// protocol
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required').optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const transactionSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense']),
  category: z.string().min(1, 'Category is required'),
  date: z.string().datetime().or(z.string().date()),
  accountId: z.string().optional(),
  attachmentName: z.string().optional(),
  attachmentType: z.string().optional(),
});

// Auth middleware
const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-prod');
    (req as any).user = verified;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, error: 'Invalid or expired token' });
  }
};

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed',
        details: validation.error.errors 
      });
    }

    const { email, password, name } = validation.data;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-prod',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name },
        token,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, error: 'Failed to register user' });
  }
});

// Login
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed',
        details: validation.error.errors 
      });
    }

    const { email, password } = validation.data;

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-prod',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name },
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Failed to login' });
  }
});

// ==================== TRANSACTION ROUTES ====================

// GET all transactions (authenticated)
app.get('/api/transactions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    
    const transactions = await prisma.transaction.findMany({
      where: { userId },
      take: 100,
      orderBy: { date: 'desc' },
      include: { account: true },
    });

    res.json({ success: true, data: transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch transactions' });
  }
});

// POST create transaction (authenticated)
app.post('/api/transactions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const validation = transactionSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed',
        details: validation.error.errors 
      });
    }

    const userId = (req as any).user.userId;
    const { description, amount, type, category, date, accountId, attachmentName, attachmentType } = validation.data;

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        description,
        amount: Number(amount),
        type,
        category,
        date: new Date(date),
        accountId: accountId || null,
        attachmentName: attachmentName || null,
        attachmentType: attachmentType || null,
      },
      include: { account: true },
    });

    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ success: false, error: 'Failed to create transaction' });
  }
});

// PUT update transaction (authenticated)
app.put('/api/transactions/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;

    // Check if transaction exists and belongs to user
    const existing = await prisma.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    const validation = transactionSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        success: false, 
        error: 'Validation failed',
        details: validation.error.errors 
      });
    }

    const { description, amount, type, category, date, accountId } = validation.data;

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        description,
        amount: Number(amount),
        type,
        category,
        date: new Date(date),
        accountId: accountId || null,
      },
      include: { account: true },
    });

    res.json({ success: true, data: transaction });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ success: false, error: 'Failed to update transaction' });
  }
});

// DELETE transaction (authenticated)
app.delete('/api/transactions/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;

    // Check if transaction exists and belongs to user
    const existing = await prisma.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    await prisma.transaction.delete({
      where: { id },
    });

    res.json({ success: true, data: { message: 'Transaction deleted successfully' } });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete transaction' });
  }
});

// ==================== ACCOUNT ROUTES ====================

// GET all accounts
app.get('/api/accounts', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    const accounts = await prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: accounts });
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch accounts' });
  }
});

// POST create account
app.post('/api/accounts', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { name, type, balance } = req.body;

    if (!name || !type) {
      return res.status(400).json({ success: false, error: 'Name and type are required' });
    }

    const account = await prisma.account.create({
      data: {
        userId,
        name,
        type,
        balance: Number(balance) || 0,
      },
    });

    res.status(201).json({ success: true, data: account });
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ success: false, error: 'Failed to create account' });
  }
});

// ==================== BUDGET ROUTES ====================

// GET current budget
app.get('/api/budgets', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    const budgets = await prisma.budget.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: budgets });
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch budgets' });
  }
});

// POST create/update budget
app.post('/api/budgets', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { amount, period } = req.body;

    if (!amount || !period) {
      return res.status(400).json({ success: false, error: 'Amount and period are required' });
    }

    // Delete existing budget for this period
    await prisma.budget.deleteMany({
      where: { userId, period },
    });

    // Create new budget
    const budget = await prisma.budget.create({
      data: {
        userId,
        amount: Number(amount),
        period,
      },
    });

    res.status(201).json({ success: true, data: budget });
  } catch (error) {
    console.error('Save budget error:', error);
    res.status(500).json({ success: false, error: 'Failed to save budget' });
  }
});

// Error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Financial Tracker API running on http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`🔐 Auth: POST /api/auth/register, /api/auth/login`);
  console.log(`💳 Transactions: GET, POST, PUT, DELETE /api/transactions`);
  console.log(`🏦 Accounts: GET, POST /api/accounts`);
  console.log(`💰 Budgets: GET, POST /api/budgets`);
  console.log('Press Ctrl+C to stop');
});

export default app;
