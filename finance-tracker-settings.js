/* ==========================================
   FINANCIAL TRACKER - ENHANCED SETTINGS
   ========================================== */

function setupEnhancedSettings() {
    const settingsPage = document.getElementById('page-settings');
    if (!settingsPage) return;
    
    // Add keyboard shortcuts section
    const shortcutsSection = document.createElement('div');
    shortcutsSection.className = 'card';
    shortcutsSection.innerHTML = `
        <div class="card-title">Keyboard Shortcuts</div>
        <div class="shortcuts-list">
            <div class="shortcut-item">
                <span>Open Command Palette</span>
                <span class="keyboard-hint">Cmd/Ctrl + K</span>
            </div>
            <div class="shortcut-item">
                <span>Close Modal/Palette</span>
                <span class="keyboard-hint">Esc</span>
            </div>
            <div class="shortcut-item">
                <span>Add Transaction</span>
                <span class="keyboard-hint">Enter (in form)</span>
            </div>
        </div>
    `;
    settingsPage.querySelector('.main-grid').appendChild(shortcutsSection);
    
    // Add about section
    const aboutSection = document.createElement('div');
    aboutSection.className = 'card';
    aboutSection.innerHTML = `
        <div class="card-title">About Finance Tracker</div>
        <p class="settings-copy" style="margin-top: 12px;">
            Version 2.0.0 - Modern Financial Management
        </p>
        <p class="settings-copy">
            Track expenses, manage budgets, set goals, and gain insights into your financial habits.
        </p>
        <div class="quick-actions" style="margin-top: 16px;">
            <button class="secondary-btn" onclick="showConfetti()">🎉 Test Confetti</button>
            <button class="secondary-btn" onclick="toggleHighContrast()">🔲 Toggle High Contrast</button>
        </div>
    `;
    settingsPage.querySelector('.main-grid').appendChild(aboutSection);
}

function exportSettings() {
    const settings = {
        preferences,
        theme: localStorage.getItem(STORAGE_KEYS.theme) || 'light',
        exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finance-tracker-settings.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Settings exported successfully', 'success');
}

function importSettings(file) {
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            
            if (imported.preferences) {
                preferences = { ...preferences, ...imported.preferences };
                syncPreferencesUI();
                saveState();
            }
            
            if (imported.theme) {
                setTheme(imported.theme);
            }
            
            render();
            showToast('Settings imported successfully', 'success');
        } catch (error) {
            showToast('Failed to import settings', 'error');
        }
    };
    reader.readAsText(file);
}

// Setup on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupEnhancedSettings);
} else {
    setupEnhancedSettings();
}
