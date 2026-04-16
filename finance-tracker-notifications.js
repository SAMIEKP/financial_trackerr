/* ==========================================
   FINANCIAL TRACKER - NOTIFICATIONS SYSTEM
   ========================================== */

// Notifications data structure
let notifications = [];

const NOTIFICATION_CATEGORIES = {
    BUDGET: 'budget',
    TRANSACTION: 'transaction',
    GOAL: 'goal',
    ALERT: 'alert',
    SYSTEM: 'system'
};

const NOTIFICATION_TYPES = {
    INFO: 'info',
    WARNING: 'warning',
    SUCCESS: 'success',
    ERROR: 'error'
};

function generateNotificationId() {
    return Date.now() + Math.random();
}

function addNotification(category, type, title, message, data = {}) {
    const notification = {
        id: generateNotificationId(),
        category,
        type,
        title,
        message,
        data,
        timestamp: new Date().toISOString(),
        read: false
    };
    
    notifications.unshift(notification);
    saveNotifications();
    updateNotificationBadge();
    return notification;
}

function markAsRead(notificationId) {
    const notification = notifications.find(n => n.id === notificationId);
    if (notification) {
        notification.read = true;
        saveNotifications();
        updateNotificationBadge();
        renderNotifications();
    }
}

function markAllAsRead() {
    notifications.forEach(n => n.read = true);
    saveNotifications();
    updateNotificationBadge();
    renderNotifications();
    showToast('All notifications marked as read', 'success');
}

function deleteNotification(notificationId) {
    notifications = notifications.filter(n => n.id !== notificationId);
    saveNotifications();
    updateNotificationBadge();
    renderNotifications();
    showToast('Notification deleted', 'info');
}

function clearAllNotifications() {
    if (notifications.length === 0) {
        showToast('No notifications to clear', 'info');
        return;
    }
    
    notifications = [];
    saveNotifications();
    updateNotificationBadge();
    renderNotifications();
    showToast('All notifications cleared', 'success');
}

function getUnreadCount() {
    return notifications.filter(n => !n.read).length;
}

function updateNotificationBadge() {
    const badge = document.querySelector('.notif-dot');
    if (!badge) return;
    
    const unreadCount = getUnreadCount();
    
    if (unreadCount > 0) {
        badge.style.display = 'block';
        badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        badge.style.minWidth = '18px';
        badge.style.height = '18px';
        badge.style.padding = '0 5px';
        badge.style.fontSize = '10px';
        badge.style.fontWeight = '700';
        badge.style.display = 'flex';
        badge.style.alignItems = 'center';
        badge.style.justifyContent = 'center';
    } else {
        badge.style.display = 'none';
    }
}

function saveNotifications() {
    try {
        localStorage.setItem('ledger.notifications', JSON.stringify(notifications));
    } catch (error) {
        console.error('Failed to save notifications:', error);
    }
}

function loadNotifications() {
    try {
        const saved = localStorage.getItem('ledger.notifications');
        if (saved) {
            notifications = JSON.parse(saved);
        }
    } catch (error) {
        console.error('Failed to load notifications:', error);
        notifications = [];
    }
}

function renderNotifications(filter = 'all') {
    const container = document.getElementById('notifications-list');
    if (!container) return;
    
    let filtered = notifications;
    if (filter !== 'all') {
        filtered = notifications.filter(n => n.category === filter);
    }
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty">
                <div class="empty-illustration">🔔</div>
                <div class="empty-title">No notifications</div>
                <div class="empty-description">You're all caught up! We'll notify you when something important happens.</div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filtered.map(notification => {
        const timeAgo = getTimeAgo(new Date(notification.timestamp));
        const categoryIcon = getCategoryIcon(notification.category);
        const typeColor = getTypeColor(notification.type);
        
        return `
            <div class="notification-item ${notification.read ? 'read' : 'unread'}" data-id="${notification.id}">
                <div class="notification-icon" style="background: ${typeColor}20; color: ${typeColor};">
                    ${categoryIcon}
                </div>
                <div class="notification-content">
                    <div class="notification-header">
                        <div class="notification-title">${notification.title}</div>
                        <div class="notification-time">${timeAgo}</div>
                    </div>
                    <div class="notification-message">${notification.message}</div>
                    <div class="notification-actions">
                        ${!notification.read ? `<button class="notification-action-btn" onclick="markAsRead(${notification.id})">Mark as read</button>` : ''}
                        <button class="notification-action-btn" onclick="deleteNotification(${notification.id})">Delete</button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function getCategoryIcon(category) {
    const icons = {
        [NOTIFICATION_CATEGORIES.BUDGET]: '💰',
        [NOTIFICATION_CATEGORIES.TRANSACTION]: '💳',
        [NOTIFICATION_CATEGORIES.GOAL]: '🎯',
        [NOTIFICATION_CATEGORIES.ALERT]: '⚠️',
        [NOTIFICATION_CATEGORIES.SYSTEM]: '⚙️'
    };
    return icons[category] || '🔔';
}

function getTypeColor(type) {
    const colors = {
        [NOTIFICATION_TYPES.INFO]: '#3b82f6',
        [NOTIFICATION_TYPES.WARNING]: '#f59e0b',
        [NOTIFICATION_TYPES.SUCCESS]: '#10b981',
        [NOTIFICATION_TYPES.ERROR]: '#ef4444'
    };
    return colors[type] || '#3b82f6';
}

function getTimeAgo(date) {
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function generateBudgetNotifications() {
    if (monthlyBudget <= 0) return;
    
    const spent = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const percentage = (spent / monthlyBudget) * 100;
    
    if (percentage >= 100) {
        addNotification(
            NOTIFICATION_CATEGORIES.BUDGET,
            NOTIFICATION_TYPES.ERROR,
            'Budget Exceeded!',
            `You've exceeded your monthly budget by ${fmt(spent - monthlyBudget)}. Consider reducing expenses.`,
            { spent, budget: monthlyBudget }
        );
    } else if (percentage >= 90) {
        addNotification(
            NOTIFICATION_CATEGORIES.BUDGET,
            NOTIFICATION_TYPES.WARNING,
            'Budget Warning',
            `You've used ${Math.round(percentage)}% of your monthly budget. ${fmt(monthlyBudget - spent)} remaining.`,
            { spent, budget: monthlyBudget }
        );
    } else if (percentage >= 75) {
        addNotification(
            NOTIFICATION_CATEGORIES.BUDGET,
            NOTIFICATION_TYPES.INFO,
            'Budget Update',
            `You've used ${Math.round(percentage)}% of your monthly budget. ${fmt(monthlyBudget - spent)} remaining.`,
            { spent, budget: monthlyBudget }
        );
    }
}

function generateGoalNotifications() {
    const totalSavings = transactions
        .filter(t => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0) -
        transactions
        .filter(t => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);
    
    SAVINGS_GOALS.forEach(goal => {
        const progress = (totalSavings / goal.target) * 100;
        
        if (progress >= 100) {
            addNotification(
                NOTIFICATION_CATEGORIES.GOAL,
                NOTIFICATION_TYPES.SUCCESS,
                `🎉 Goal Achieved: ${goal.name}!`,
                `Congratulations! You've reached your ${goal.name} goal of ${fmt(goal.target)}!`,
                { goal: goal.name, target: goal.target }
            );
        } else if (progress >= 75 && progress < 100) {
            addNotification(
                NOTIFICATION_CATEGORIES.GOAL,
                NOTIFICATION_TYPES.INFO,
                `Goal Progress: ${goal.name}`,
                `You're ${Math.round(progress)}% of the way to your ${goal.name} goal! Keep it up!`,
                { goal: goal.name, progress: Math.round(progress) }
            );
        } else if (progress >= 50 && progress < 75) {
            addNotification(
                NOTIFICATION_CATEGORIES.GOAL,
                NOTIFICATION_TYPES.INFO,
                `Halfway There: ${goal.name}`,
                `You've reached the halfway point for your ${goal.name} goal!`,
                { goal: goal.name, progress: Math.round(progress) }
            );
        }
    });
}

function generateTransactionNotifications() {
    const today = new Date().toISOString().split('T')[0];
    const todayTransactions = transactions.filter(t => t.date === today);
    
    if (todayTransactions.length > 0) {
        const totalExpense = todayTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        if (totalExpense > 500) {
            addNotification(
                NOTIFICATION_CATEGORIES.TRANSACTION,
                NOTIFICATION_TYPES.WARNING,
                'High Spending Today',
                `You've spent ${fmt(totalExpense)} today. Consider tracking your expenses.`,
                { amount: totalExpense, date: today }
            );
        }
    }
}

function generateAlertNotifications() {
    const expenses = transactions.filter(t => t.type === 'expense');
    
    if (expenses.length >= 6) {
        const avg = expenses.reduce((s, t) => s + t.amount, 0) / expenses.length;
        const latest = [...expenses].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
        
        if (latest && latest.amount > avg * 1.8) {
            addNotification(
                NOTIFICATION_CATEGORIES.ALERT,
                NOTIFICATION_TYPES.WARNING,
                'Unusual Spending Detected',
                `${latest.desc} at ${fmt(latest.amount)} is significantly higher than your average.`,
                { transaction: latest.desc, amount: latest.amount, average: avg }
            );
        }
    }
}

function generateAllNotifications() {
    notifications = [];
    generateBudgetNotifications();
    generateGoalNotifications();
    generateTransactionNotifications();
    generateAlertNotifications();
    generateSystemNotifications();
    saveNotifications();
    updateNotificationBadge();
}

function generateSystemNotifications() {
    addNotification(
        NOTIFICATION_CATEGORIES.SYSTEM,
        NOTIFICATION_TYPES.INFO,
        'Welcome to Finance Tracker!',
        'Your financial dashboard is ready. Start tracking your expenses and reach your goals!',
        {}
    );
}

function setupNotificationsPage() {
    // Create notifications page if it doesn't exist
    let notificationsPage = document.getElementById('page-notifications');
    
    if (!notificationsPage) {
        const pagesWrap = document.querySelector('.pages-wrap');
        notificationsPage = document.createElement('section');
        notificationsPage.id = 'page-notifications';
        notificationsPage.className = 'page';
        
        notificationsPage.innerHTML = `
            <div class="main-grid">
                <div class="card" style="grid-column: 1 / -1;">
                    <div class="card-head">
                        <div class="card-title">🔔 Notifications</div>
                        <div class="quick-actions">
                            <button class="secondary-btn" onclick="markAllAsRead()">✓ Mark All Read</button>
                            <button class="secondary-btn" onclick="clearAllNotifications()">🗑️ Clear All</button>
                            <button class="secondary-btn" onclick="generateAllNotifications()">🔄 Refresh</button>
                        </div>
                    </div>
                    
                    <div class="notification-filters">
                        <button class="notification-filter-btn active" onclick="filterNotifications('all')">All</button>
                        <button class="notification-filter-btn" onclick="filterNotifications('budget')">💰 Budget</button>
                        <button class="notification-filter-btn" onclick="filterNotifications('transaction')">💳 Transactions</button>
                        <button class="notification-filter-btn" onclick="filterNotifications('goal')">🎯 Goals</button>
                        <button class="notification-filter-btn" onclick="filterNotifications('alert')">⚠️ Alerts</button>
                        <button class="notification-filter-btn" onclick="filterNotifications('system')">⚙️ System</button>
                    </div>
                    
                    <div id="notifications-list" class="notifications-list"></div>
                </div>
            </div>
        `;
        
        pagesWrap.appendChild(notificationsPage);
        
        // Add notifications button to sidebar
        const navTabs = document.getElementById('page-tabs');
        if (navTabs) {
            const separator = navTabs.querySelector('.sidebar-separator');
            const notificationsBtn = document.createElement('button');
            notificationsBtn.className = 'nav-btn';
            notificationsBtn.dataset.page = 'notifications';
            notificationsBtn.type = 'button';
            notificationsBtn.innerHTML = `
                <svg class="ui-icon" aria-hidden="true"><use href="#i-bell"></use></svg>
                <span>Notifications</span>
            `;
            notificationsBtn.addEventListener('click', () => switchToPage('notifications'));
            
            if (separator) {
                navTabs.insertBefore(notificationsBtn, separator);
            } else {
                navTabs.appendChild(notificationsBtn);
            }
        }
    }
    
    renderNotifications();
}

function filterNotifications(category) {
    // Update active button
    document.querySelectorAll('.notification-filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    renderNotifications(category);
}

// Make functions globally accessible
window.markAsRead = markAsRead;
window.markAllAsRead = markAllAsRead;
window.deleteNotification = deleteNotification;
window.clearAllNotifications = clearAllNotifications;
window.filterNotifications = filterNotifications;
window.generateAllNotifications = generateAllNotifications;
