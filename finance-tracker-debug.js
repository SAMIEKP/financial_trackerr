/* Debug Transaction Save Issue */
window.addEventListener('DOMContentLoaded', () => {
    console.log('Transaction save debug script loaded');
    
    // Monitor the addTransaction function
    const originalAddTransaction = window.addTransaction;
    
    if (typeof originalAddTransaction === 'function') {
        window.addTransaction = async function() {
            console.log('=== ADD TRANSACTION CALLED ===');
            
            // Check if elements exist
            const descEl = document.getElementById('tx-desc');
            const amountEl = document.getElementById('tx-amount');
            const catEl = document.getElementById('tx-cat');
            const dateEl = document.getElementById('tx-date');
            const accountEl = document.getElementById('tx-account');
            
            console.log('Elements found:', {
                desc: !!descEl,
                amount: !!amountEl,
                cat: !!catEl,
                date: !!dateEl,
                account: !!accountEl
            });
            
            if (descEl && amountEl) {
                const desc = descEl.value.trim();
                const amount = amountEl.value;
                
                console.log('Input values:', {
                    description: desc,
                    amount: amount,
                    category: catEl ? catEl.value : 'N/A',
                    date: dateEl ? dateEl.value : 'N/A',
                    account: accountEl ? accountEl.value : 'N/A'
                });
                
                if (!desc || !amount) {
                    console.warn('Validation failed: Missing description or amount');
                }
            }
            
            // Call original function
            try {
                await originalAddTransaction();
                console.log('=== TRANSACTION ADDED SUCCESSFULLY ===');
                
                // Verify it was saved
                const savedTx = localStorage.getItem('ledger.transactions');
                if (savedTx) {
                    const parsed = JSON.parse(savedTx);
                    console.log('Transactions in localStorage:', parsed.length, 'items');
                    console.log('Last transaction:', parsed[parsed.length - 1]);
                }
            } catch (error) {
                console.error('=== ERROR ADDING TRANSACTION ===', error);
            }
        };
        
        console.log('addTransaction function wrapped with debug logging');
    }
    
    // Monitor saveState function
    const originalSaveState = window.saveState;
    if (typeof originalSaveState === 'function') {
        window.saveState = async function() {
            console.log('=== SAVE STATE CALLED ===');
            try {
                await originalSaveState();
                console.log('State saved successfully');
                
                // Verify localStorage
                const keys = ['ledger.transactions', 'ledger.monthlyBudget', 'ledger.preferences'];
                keys.forEach(key => {
                    const value = localStorage.getItem(key);
                    console.log(`${key}:`, value ? value.substring(0, 100) + '...' : 'null');
                });
            } catch (error) {
                console.error('=== ERROR SAVING STATE ===', error);
            }
        };
        console.log('saveState function wrapped with debug logging');
    }
    
    // Add button click monitor
    const addBtn = document.querySelector('button[onclick="addTransaction()"]');
    if (addBtn) {
        addBtn.addEventListener('click', (e) => {
            console.log('Add Transaction button clicked!', e);
        }, { once: true });
    }
});
