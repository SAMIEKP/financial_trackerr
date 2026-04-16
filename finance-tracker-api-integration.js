/* Financial Tracker - API Data Integration */
// This file bridges the frontend with the backend API

// Override data loading to use API instead of localStorage
async function loadFromAPI() {
    try {
        console.log('Loading data from API...');
        
        // Load transactions
        const apiTransactions = await fetchTransactions();
        if (apiTransactions && apiTransactions.length > 0) {
            transactions = apiTransactions.map(tx => ({
                id: tx.id,
                desc: tx.description,
                amount: tx.amount,
                type: tx.type,
                cat: tx.category,
                date: new Date(tx.date).toISOString().split('T')[0],
                account: tx.account?.name || 'Checking',
                attachmentName: tx.attachmentName || '',
                attachmentType: tx.attachmentType || '',
                attachmentDataUrl: ''
            }));
            nextId = Math.max(...transactions.map(tx => tx.id), 0) + 1;
            console.log(`✅ Loaded ${transactions.length} transactions from API`);
        } else {
            transactions = [];
            console.log('✅ No transactions found');
        }
        
        // Load accounts
        const apiAccounts = await fetchAccounts();
        if (apiAccounts && apiAccounts.length > 0) {
            accounts = apiAccounts.map(acc => ({
                name: acc.name,
                type: acc.type,
                balance: acc.balance,
                lastSync: acc.lastSync || new Date().toISOString()
            }));
            console.log(`✅ Loaded ${accounts.length} accounts from API`);
        } else {
            // Create default account if none exist
            accounts = [{
                name: "Main Account",
                type: "manual",
                balance: 0,
                lastSync: new Date().toISOString()
            }];
            console.log('✅ Created default account');
        }
        
        // Load budgets
        const apiBudgets = await fetchBudgets();
        if (apiBudgets && apiBudgets.length > 0) {
            const monthlyBudgetObj = apiBudgets.find(b => b.period === 'monthly');
            if (monthlyBudgetObj) {
                monthlyBudget = monthlyBudgetObj.amount;
                const budgetInput = document.getElementById('budget-input');
                if (budgetInput) {
                    budgetInput.value = String(monthlyBudget);
                }
                console.log(`✅ Loaded budget: $${monthlyBudget}`);
            }
        } else {
            monthlyBudget = 0;
            console.log('✅ No budgets found');
        }
        
        console.log('✅ All data loaded from API successfully');
        return true;
        
    } catch (error) {
        console.error('❌ Failed to load from API:', error);
        // Fallback to empty data
        transactions = [];
        accounts = [{
            name: "Main Account",
            type: "manual",
            balance: 0,
            lastSync: new Date().toISOString()
        }];
        monthlyBudget = 0;
        return false;
    }
}

// Override saveState to use API
async function saveState() {
    console.log('SaveState called - data is synced with API automatically');
    // No need to save to localStorage since we're using API
    // Each operation (add/edit/delete) already saves to API
}

// Override addTransaction to use API
const originalAddTransaction = window.addTransaction;
if (originalAddTransaction) {
    window.addTransaction = async function() {
        const desc = document.getElementById('tx-desc')?.value.trim();
        const raw = document.getElementById('tx-amount')?.value;
        const amount = parseFloat(raw);
        const cat = document.getElementById('tx-cat')?.value;
        const date = document.getElementById('tx-date')?.value;
        const account = document.getElementById('tx-account')?.value;
        
        if (!desc || !raw || isNaN(amount) || amount <= 0) {
            document.getElementById('tx-desc')?.focus();
            setStatusNote('Please enter a valid description and amount.');
            return;
        }
        
        try {
            // Save to API
            const newTransaction = await createTransaction({
                description: desc,
                amount: amount,
                type: txType,
                category: cat,
                date: date || new Date().toISOString().split('T')[0],
                accountId: null
            });
            
            // Update local array
            transactions.push({
                id: newTransaction.id,
                desc: newTransaction.description,
                amount: newTransaction.amount,
                type: newTransaction.type,
                cat: newTransaction.category,
                date: new Date(newTransaction.date).toISOString().split('T')[0],
                account: account || 'Main Account',
                attachmentName: '',
                attachmentType: '',
                attachmentDataUrl: ''
            });
            
            // Clear form
            document.getElementById('tx-desc').value = '';
            document.getElementById('tx-amount').value = '';
            
            setStatusNote('Transaction added successfully.');
            showToast('Transaction added.', 'success');
            render();
            
            console.log('✅ Transaction saved to API');
        } catch (error) {
            console.error('Failed to add transaction:', error);
            showToast('Failed to add transaction', 'error');
            setStatusNote('Failed to add transaction. Please try again.');
        }
    };
    console.log('✅ addTransaction overridden to use API');
}

// Override deleteTransaction to use API
const originalDeleteTransaction = window.deleteTransaction;
if (originalDeleteTransaction) {
    window.deleteTransaction = async function(id) {
        const tx = transactions.find(t => t.id === id);
        if (!tx) return;
        
        try {
            // Delete from API
            await deleteTransaction(id);
            
            // Update local array
            selectedTxIds.delete(id);
            deletedTransactions.push(tx);
            transactions = transactions.filter(t => t.id !== id);
            
            setStatusNote('Transaction removed. Click Undo Delete to restore.');
            showToast('Transaction removed.', 'info');
            render();
            
            console.log('✅ Transaction deleted from API');
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            showToast('Failed to delete transaction', 'error');
        }
    };
    console.log('✅ deleteTransaction overridden to use API');
}

// Initialize on load
async function initializeApp() {
    console.log('🚀 Initializing app with API integration...');
    
    // Load data from API
    await loadFromAPI();
    
    // Update the app state
    if (typeof refreshAppState === 'function') {
        refreshAppState();
    }
    
    // Render the UI
    if (typeof render === 'function') {
        render();
    }
    
    console.log('✅ App initialized successfully');
}

// Make functions available globally
window.loadFromAPI = loadFromAPI;
window.initializeApp = initializeApp;
