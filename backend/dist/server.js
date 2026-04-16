"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const client_1 = require("@prisma/client");
const app = (0, express_1.default)();
const prisma = new client_1.PrismaClient();
// Middleware
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: 'http://localhost:3000', // Frontend URL - update for prod
    credentials: true,
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});
// GET all transactions (no auth for demo)
app.get('/api/transactions', async (req, res) => {
    try {
        const transactions = await prisma.transaction.findMany({
            take: 100, // Pagination later
            orderBy: { createdAt: 'desc' },
            include: { account: true },
        });
        res.json({ success: true, data: transactions });
    }
    catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch transactions' });
    }
});
// POST new transaction
app.post('/api/transactions', async (req, res) => {
    try {
        const { description, amount, type, category, date, accountId } = req.body;
        if (!description || !amount || !category) {
            return res.status(400).json({ success: false, error: 'Missing required fields' });
        }
        const transaction = await prisma.transaction.create({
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
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: 'Failed to create transaction' });
    }
});
// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, error: 'Something went wrong!' });
});
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`🚀 Financial Tracker API running on http://localhost:${PORT}`);
    console.log(`📊 Health: http://localhost:${PORT}/health`);
    console.log('Press Ctrl+C to stop');
});
//# sourceMappingURL=server.js.map