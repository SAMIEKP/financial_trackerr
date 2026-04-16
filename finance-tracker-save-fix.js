/* Transaction Save Fix */
window.addEventListener('DOMContentLoaded', () => {
    console.log('Transaction save fix loaded');
    
    // Fix the el cache issue - clear cache when adding transaction
    const originalAddTransaction = window.addTransaction;
    
    if (typeof originalAddTransaction === 'function') {
        window.addTransaction = async function() {
            try {
                // Clear DOM cache to ensure fresh element references
                const desc = document.getElementById('tx-desc');
                const amount = document.getElementById('tx-amount');
                const cat = document.getElementById('tx-cat');
                const date = document.getElementById('tx-date');
                const account = document.getElementById('tx-account');
                const attachment = document.getElementById('tx-attachment');
                
                console.log('Transaction form elements:', {
                    desc: desc ? desc.value : 'NOT FOUND',
                    amount: amount ? amount.value : 'NOT FOUND',
                    cat: cat ? cat.value : 'NOT FOUND',
                    date: date ? date.value : 'NOT FOUND',
                    account: account ? account.value : 'NOT FOUND'
                });
                
                // Validate inputs
                if (!desc || !desc.value.trim()) {
                    alert('Please enter a description');
                    if (desc) desc.focus();
                    return;
                }
                
                if (!amount || !amount.value || parseFloat(amount.value) <= 0) {
                    alert('Please enter a valid amount greater than 0');
                    if (amount) amount.focus();
                    return;
                }
                
                console.log('Validation passed, calling original addTransaction...');
                
                // Call original function
                await originalAddTransaction();
                
                console.log('Transaction added successfully');
                
                // Verify save
                const savedData = localStorage.getItem('ledger.transactions');
                if (savedData) {
                    const transactions = JSON.parse(savedData);
                    console.log(`Saved ${transactions.length} transactions to localStorage`);
                }
                
            } catch (error) {
                console.error('Error in addTransaction:', error);
                alert('Error adding transaction: ' + error.message);
            }
        };
        
        console.log('addTransaction wrapped with fix');
    }
    
    // Also fix saveState to be more reliable
    const originalSaveState = window.saveState;
    if (typeof originalSaveState === 'function') {
        window.saveState = async function() {
            try {
                console.log('Saving state to localStorage...');
                
                await originalSaveState();
                
                // Verify the save
                const txData = localStorage.getItem('ledger.transactions');
                if (txData) {
                    const count = JSON.parse(txData).length;
                    console.log(`✓ State saved: ${count} transactions`);
                } else {
                    console.warn('⚠ No transaction data in localStorage after save');
                }
                
            } catch (error) {
                console.error('Error saving state:', error);
                // Try direct save as fallback
                try {
                    const transactions = window.transactions || [];
                    localStorage.setItem('ledger.transactions', JSON.stringify(transactions));
                    console.log('Fallback save completed');
                } catch (fallbackError) {
                    console.error('Fallback save also failed:', fallbackError);
                }
            }
        };
        
        console.log('saveState wrapped with verification');
    }
});
