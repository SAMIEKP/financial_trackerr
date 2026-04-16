/* Theme Toggle Fix & Page Persistence */
// This script fixes the theme toggle button and adds page persistence

window.addEventListener('DOMContentLoaded', () => {
    console.log('Theme fix loaded');
    
    // Override setTheme function
    const originalSetTheme = window.setTheme;
    
    if (typeof originalSetTheme === 'function') {
        window.setTheme = function(theme) {
            console.log('Setting theme to:', theme);
            
            if (theme === "dark") {
                document.body.classList.add("professional-dark");
                console.log('Added professional-dark class');
            } else {
                document.body.classList.remove("professional-dark");
                console.log('Removed professional-dark class');
            }
            
            localStorage.setItem('ledger.theme', theme);
            console.log('Saved theme to localStorage');
            
            // Update the toggle icon
            const themeIcon = document.getElementById('theme-toggle-icon');
            if (themeIcon) {
                const useEl = themeIcon.querySelector('use');
                if (useEl) {
                    useEl.setAttribute('href', theme === "dark" ? "#i-sun" : "#i-moon");
                    console.log('Updated icon');
                }
            }
            
            // Force re-render
            document.body.style.opacity = '0.99';
            setTimeout(() => {
                document.body.style.opacity = '1';
            }, 50);
            
            console.log('Theme set successfully');
        };
        
        console.log('setTheme function overridden');
    }
    
    // Immediately apply saved theme on load
    const savedTheme = localStorage.getItem('ledger.theme');
    if (savedTheme) {
        console.log('Applying saved theme on load:', savedTheme);
        if (savedTheme === 'dark') {
            document.body.classList.add('professional-dark');
        } else {
            document.body.classList.remove('professional-dark');
        }
    }
    
    // Add event listener to theme toggle button
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
        // Remove old listeners by cloning
        const newBtn = themeToggleBtn.cloneNode(true);
        themeToggleBtn.parentNode.replaceChild(newBtn, themeToggleBtn);
        
        newBtn.addEventListener('click', () => {
            console.log('Theme toggle button clicked');
            const isDark = document.body.classList.contains("professional-dark");
            const newTheme = isDark ? "light" : "dark";
            console.log('Current theme is dark:', isDark, 'Switching to:', newTheme);
            window.setTheme(newTheme);
        });
        
        console.log('Theme toggle button listener added');
    }
    
    // Restore last visited page after a short delay
    setTimeout(() => {
        const savedPage = localStorage.getItem('ledger.currentPage');
        if (savedPage && savedPage !== 'dashboard') {
            console.log('Restoring page:', savedPage);
            const switchToPageFn = window.switchToPage;
            if (typeof switchToPageFn === 'function') {
                switchToPageFn(savedPage);
            }
        }
    }, 100);
});
