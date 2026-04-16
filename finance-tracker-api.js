/* Financial Tracker - API Integration */

const API_BASE_URL = 'http://localhost:3002';

// API helper functions
async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('auth_token');
    
    const config = {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            ...options.headers,
        },
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const data = await response.json();

        if (!response.ok) {
            // If unauthorized, redirect to login
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('auth_user');
                window.location.href = 'auth.html';
                throw new Error('Authentication required');
            }
            throw new Error(data.error || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error('API Request Error:', error);
        throw error;
    }
}

// Transaction API
async function fetchTransactions() {
    const response = await apiRequest('/api/transactions');
    return response.data || [];
}

async function createTransaction(transactionData) {
    const response = await apiRequest('/api/transactions', {
        method: 'POST',
        body: JSON.stringify(transactionData),
    });
    return response.data;
}

async function updateTransaction(id, transactionData) {
    const response = await apiRequest(`/api/transactions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(transactionData),
    });
    return response.data;
}

async function deleteTransaction(id) {
    const response = await apiRequest(`/api/transactions/${id}`, {
        method: 'DELETE',
    });
    return response.data;
}

// Account API
async function fetchAccounts() {
    const response = await apiRequest('/api/accounts');
    return response.data || [];
}

async function createAccount(accountData) {
    const response = await apiRequest('/api/accounts', {
        method: 'POST',
        body: JSON.stringify(accountData),
    });
    return response.data;
}

// Budget API
async function fetchBudgets() {
    const response = await apiRequest('/api/budgets');
    return response.data || [];
}

async function saveBudget(budgetData) {
    const response = await apiRequest('/api/budgets', {
        method: 'POST',
        body: JSON.stringify(budgetData),
    });
    return response.data;
}

// Logout function
function logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    window.location.href = 'auth.html';
}

// Get current user
function getCurrentUser() {
    const user = localStorage.getItem('auth_user');
    return user ? JSON.parse(user) : null;
}

// Make functions globally available
window.apiRequest = apiRequest;
window.fetchTransactions = fetchTransactions;
window.createTransaction = createTransaction;
window.updateTransaction = updateTransaction;
window.deleteTransaction = deleteTransaction;
window.fetchAccounts = fetchAccounts;
window.createAccount = createAccount;
window.fetchBudgets = fetchBudgets;
window.saveBudget = saveBudget;
window.logout = logout;
window.getCurrentUser = getCurrentUser;
