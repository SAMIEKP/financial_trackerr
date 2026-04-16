/* global Chart, el, fmtCurrency, fmtDateLocalized */
const CAT_COLORS = {
    Food: "#0f9d7a",
    Transport: "#2563eb",
    Housing: "#7c5ce2",
    Entertainment: "#d946ef",
    Health: "#d48806",
    Salary: "#14b8a6",
    Other: "#64748b"
};

const CAT_ICONS = {
    Food: "🍔",
    Transport: "🚗",
    Housing: "🏠",
    Entertainment: "🎬",
    Health: "💊",
    Salary: "💰",
    Other: "📦"
};

const CAT_GRADIENTS = {
    Food: "linear-gradient(135deg, #10b981, #34d399)",
    Transport: "linear-gradient(135deg, #3b82f6, #60a5fa)",
    Housing: "linear-gradient(135deg, #8b5cf6, #a78bfa)",
    Entertainment: "linear-gradient(135deg, #ec4899, #f472b6)",
    Health: "linear-gradient(135deg, #f59e0b, #fbbf24)",
    Salary: "linear-gradient(135deg, #14b8a6, #2dd4bf)",
    Other: "linear-gradient(135deg, #64748b, #94a3b8)"
};

const seedTransactions = [{
        desc: "Monthly salary",
        amount: 4500,
        type: "income",
        cat: "Salary",
        date: "2026-03-01"
    },
    {
        desc: "Rent",
        amount: 1200,
        type: "expense",
        cat: "Housing",
        date: "2026-03-02"
    },
    {
        desc: "Groceries",
        amount: 145,
        type: "expense",
        cat: "Food",
        date: "2026-03-05"
    },
    {
        desc: "Freelance project",
        amount: 800,
        type: "income",
        cat: "Other",
        date: "2026-03-08"
    },
    {
        desc: "Internet",
        amount: 70,
        type: "expense",
        cat: "Housing",
        date: "2026-03-09"
    },
    {
        desc: "Bus pass",
        amount: 80,
        type: "expense",
        cat: "Transport",
        date: "2026-03-12"
    },
    {
        desc: "Pharmacy",
        amount: 35,
        type: "expense",
        cat: "Health",
        date: "2026-03-14"
    }
];

const STORAGE_KEYS = {
    transactions: "ledger.transactions",
    budget: "ledger.monthlyBudget",
    theme: "ledger.theme",
    recurring: "ledger.recurringRules",
    preferences: "ledger.preferences"
};

const RECURRING_DEFAULTS = [{
        desc: "Rent",
        amount: 1200,
        type: "expense",
        cat: "Housing",
        day: 1
    },
    {
        desc: "Internet",
        amount: 70,
        type: "expense",
        cat: "Housing",
        day: 5
    },
    {
        desc: "Bus pass",
        amount: 80,
        type: "expense",
        cat: "Transport",
        day: 12
    }
];

const DEFAULT_PREFERENCES = {
    currency: "USD",
    dateFormat: "short"
};

const CURRENCY_SYMBOLS = {
    USD: "$",
    EUR: "EUR ",
    GBP: "GBP ",
    ZAR: "R ",
    KES: "KES "
};

let txType = "expense";
let chart = null;
let netWorthChart = null;
let spendingTrendChart = null;
let yearTrendChart = null;
let nextId = 1;
let monthlyBudget = 0;
let deletedTransactions = [];
let recurringRules = [...RECURRING_DEFAULTS];
let transactions = []; // Start empty, load from API
let currentPage = "dashboard";
let dashboardRange = "month";
let preferences = {
    ...DEFAULT_PREFERENCES
};
let selectedTxIds = new Set();
let accounts = []; // Start empty, load from API
let roundUpEnabled = false;
let privacyMode = false;
let isLedgerLoading = false;
const hiddenDonutCats = new Set();
let netZoomWindow = 6;
let trendZoomWindow = 4;
const LEDGER_PAGE_SIZE = 20;
let ledgerVisibleCount = LEDGER_PAGE_SIZE;
let activeLedgerFiltersKey = "";

const appState = {
    transactions,
    monthlyBudget,
    preferences,
    recurringRules,
    accounts,
    ui: {
        currentPage,
        dashboardRange,
        selectedTxIds,
        ledgerVisibleCount
    }
};

const el = window.el;
const fmtCurrency = window.fmtCurrency;
const fmtDateLocalized = window.fmtDateLocalized;

const SAVINGS_GOALS = [{
        name: "Emergency Fund",
        target: 10000
    },
    {
        name: "Vacation",
        target: 3000
    }
];

function fmt(n) {
    return fmtCurrency(n, preferences.currency || "USD");
}

function fmtDate(d) {
    return fmtDateLocalized(d, preferences.dateFormat);
}

function refreshAppState() {
    appState.transactions = transactions;
    appState.monthlyBudget = monthlyBudget;
    appState.preferences = preferences;
    appState.recurringRules = recurringRules;
    appState.accounts = accounts;
    appState.ui.currentPage = currentPage;
    appState.ui.dashboardRange = dashboardRange;
    appState.ui.selectedTxIds = selectedTxIds;
    appState.ui.ledgerVisibleCount = ledgerVisibleCount;
}

function emitStateUpdate(reason = "unknown") {
    refreshAppState();
    document.dispatchEvent(new CustomEvent("app:state-updated", {
        detail: {
            reason
        }
    }));
}

async function saveStateAsync() {
    await Promise.resolve();
    await saveState();
}

function updateHeader() {
    const now = new Date();
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    el("month-tag").textContent = `${months[now.getMonth()]} ${now.getFullYear()}`;
    el("tx-date").value = now.toISOString().split("T")[0];
}

function setStatusNote(message) {
    el("status-note").textContent = message;
}

function showToast(message, type = "info") {
    const host = el("toast-container");
    if (!host) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    // Add progress bar
    const progress = document.createElement("div");
    progress.className = "toast-progress";
    toast.appendChild(progress);
    
    host.appendChild(toast);
    setTimeout(() => {
        toast.classList.add("removing");
        setTimeout(() => toast.remove(), 300);
    }, 2600);
}

function setUseHref(useEl, symbolId) {
    if (!useEl) return;
    useEl.setAttribute("href", symbolId);
    useEl.setAttribute("xlink:href", symbolId);
}

function parseAmountInput(raw) {
    const value = (raw || "").trim();
    if (!value) return NaN;
    if (/^[0-9+\-*/().\s]+$/.test(value)) {
        try {
            const evaluated = Function(`"use strict"; return (${value});`)();
            return Number(evaluated);
        } catch (_error) {
            return Number(value);
        }
    }
    return Number(value);
}

function setTransactionDateShortcut(mode) {
    const now = new Date();
    if (mode === "today") {
        el("tx-date").value = now.toISOString().split("T")[0];
        return;
    }
    if (mode === "yesterday") {
        now.setDate(now.getDate() - 1);
        el("tx-date").value = now.toISOString().split("T")[0];
        return;
    }
    const payday = new Date();
    payday.setDate(payday.getDate() <= 15 ? 15 : 1);
    if (payday.getDate() === 1 && now.getDate() > 15) payday.setMonth(payday.getMonth() + 1);
    el("tx-date").value = payday.toISOString().split("T")[0];
}

function renderLedgerSkeleton() {
    const list = el("tx-list");
    list.innerHTML = Array.from({
        length: 6
    }).map(() => '<div class="tx-skeleton"></div>').join("");
}

function requestLedgerRefresh() {
    isLedgerLoading = true;
    renderLedgerSkeleton();
    setTimeout(() => {
        isLedgerLoading = false;
        updateTxList();
    }, 160);
}

function openAttachmentModal(txId) {
    const tx = transactions.find((item) => item.id === txId);
    if (!tx || !tx.attachmentName) {
        showToast("No attachment available for this transaction.", "error");
        return;
    }
    const content = el("attachment-modal-content");
    const actions = el("attachment-modal-actions");
    content.textContent = "";
    actions.innerHTML = "";
    const label = document.createElement("div");
    label.textContent = `Attached file: ${tx.attachmentName}`;
    content.appendChild(label);

    if (tx.attachmentType.startsWith("image/") && tx.attachmentDataUrl) {
        const img = document.createElement("img");
        img.className = "attachment-preview-img";
        img.src = tx.attachmentDataUrl;
        img.alt = tx.attachmentName;
        content.appendChild(img);
    } else if (tx.attachmentType === "application/pdf" && tx.attachmentDataUrl) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "secondary-btn";
        btn.textContent = "Open PDF";
        btn.addEventListener("click", () => window.open(tx.attachmentDataUrl, "_blank", "noopener"));
        actions.appendChild(btn);
    } else {
        const note = document.createElement("div");
        note.className = "status-note";
        note.textContent = "Preview is unavailable for this file type.";
        content.appendChild(note);
    }

    el("attachment-modal").classList.add("open");
}

function closeAttachmentModal() {
    el("attachment-modal").classList.remove("open");
    el("attachment-modal-actions").innerHTML = "";
}

function zoomChartWindow(target, direction) {
    if (target === "net") {
        if (direction === "out") netZoomWindow = Math.min(12, netZoomWindow + 1);
        else netZoomWindow = 6;
        updateNetWorthChart();
        return;
    }
    if (direction === "out") trendZoomWindow = Math.min(12, trendZoomWindow + 1);
    else trendZoomWindow = 4;
    updateSpendingTrendChart();
}

function switchToPage(pageId) {
    const navButtons = document.querySelectorAll(".nav-btn");
    const pages = document.querySelectorAll(".page");
    navButtons.forEach((nav) => nav.classList.remove("active"));
    pages.forEach((page) => page.classList.remove("active"));
    const targetNav = document.querySelector(`.nav-btn[data-page="${pageId}"]`);
    const targetPage = document.getElementById(`page-${pageId}`);
    if (!targetNav || !targetPage) return;
    targetNav.classList.add("active");
    targetPage.classList.add("active");
    currentPage = pageId;
    
    // Save current page to localStorage for persistence
    try {
        localStorage.setItem('ledger.currentPage', pageId);
    } catch (error) {
        console.error('Failed to save current page:', error);
    }
}

function updateQuickActionStates() {
    const undoBtn = el("undo-delete-btn");
    const exportBtn = el("export-btn");
    if (undoBtn) undoBtn.disabled = deletedTransactions.length === 0;
    if (exportBtn) exportBtn.disabled = transactions.length === 0;
}

function triggerNumberAnimations() {
    // Add updating class to trigger animation
    const elements = [
        el("hero-bal"),
        el("s-income"),
        el("s-expenses"),
        el("s-savings"),
        el("cf-income"),
        el("cf-expense"),
        el("cf-net")
    ];
    
    elements.forEach(el => {
        if (el) {
            el.classList.add("updating");
            setTimeout(() => el.classList.remove("updating"), 500);
        }
    });
}

async function saveState() {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    localStorage.setItem(STORAGE_KEYS.budget, String(monthlyBudget));
    localStorage.setItem(STORAGE_KEYS.recurring, JSON.stringify(recurringRules));
    localStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify(preferences));
}

function loadState() {
    try {
        const savedTx = JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions) || "null");
        const savedBudget = Number(localStorage.getItem(STORAGE_KEYS.budget) || 0);
        const savedRecurring = JSON.parse(localStorage.getItem(STORAGE_KEYS.recurring) || "null");
        const savedPreferences = JSON.parse(localStorage.getItem(STORAGE_KEYS.preferences) || "null");
        if (Array.isArray(savedTx) && savedTx.length) {
            transactions = savedTx.map((tx) => ensureTransactionShape(tx));
            nextId = Math.max(...transactions.map((tx) => tx.id || 0), 0) + 1;
        }
        if (savedBudget > 0) {
            monthlyBudget = savedBudget;
            document.getElementById("budget-input").value = String(savedBudget);
        }
        if (Array.isArray(savedRecurring) && savedRecurring.length) {
            recurringRules = savedRecurring;
        }
        if (savedPreferences && typeof savedPreferences === "object") {
            preferences = {
                ...DEFAULT_PREFERENCES,
                ...savedPreferences
            };
        }
    } catch (_error) {
        transactions = seedTransactions.map((tx) => ensureTransactionShape({
            ...tx,
            id: nextId++
        }));
        recurringRules = [...RECURRING_DEFAULTS];
        preferences = {
            ...DEFAULT_PREFERENCES
        };
    }
    
    // Restore last visited page
    const savedPage = localStorage.getItem('ledger.currentPage');
    if (savedPage) {
        currentPage = savedPage;
    }
}

function syncPreferencesUI() {
    const currencySelect = el("currency-select");
    const dateFormatSelect = el("date-format-select");
    if (currencySelect) currencySelect.value = preferences.currency;
    if (dateFormatSelect) dateFormatSelect.value = preferences.dateFormat;
}

function ensureTransactionShape(tx) {
    return {
        ...tx,
        amount: Number(tx.amount) || 0,
        account: tx.account || "Checking",
        attachmentName: tx.attachmentName || "",
        attachmentType: tx.attachmentType || "",
        attachmentDataUrl: tx.attachmentDataUrl || ""
    };
}

function readAttachmentFile(file) {
    return new Promise((resolve) => {
        if (!file) {
            resolve({
                name: "",
                type: "",
                dataUrl: ""
            });
            return;
        }
        const isPreviewable = file.type.startsWith("image/") || file.type === "application/pdf";
        if (!isPreviewable) {
            resolve({
                name: file.name,
                type: file.type,
                dataUrl: ""
            });
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            resolve({
                name: file.name,
                type: file.type,
                dataUrl: String(reader.result || "")
            });
        };
        reader.onerror = () => resolve({
            name: file.name,
            type: file.type,
            dataUrl: ""
        });
        reader.readAsDataURL(file);
    });
}

function setType(t) {
    txType = t;
    el("btn-expense").className = "type-btn" + (t === "expense" ? " active-expense" : "");
    el("btn-income").className = "type-btn" + (t === "income" ? " active-income" : "");
    if (t === "income") el("tx-cat").value = "Salary";
}

function getFilters() {
    return {
        type: el("filter-type").value,
        cat: el("filter-cat").value,
        sort: el("filter-sort").value,
        account: el("filter-account").value,
        dateStart: el("filter-date-start").value,
        dateEnd: el("filter-date-end").value,
        amountMin: Number(el("filter-amount-min").value || 0),
        amountMax: Number(el("filter-amount-max").value || 0),
        query: el("search-input").value.trim().toLowerCase()
    };
}

function getFilteredTransactions() {
    const filters = getFilters();
    const filtered = [...transactions]
        .filter((t) => (filters.type === "all" ? true : t.type === filters.type))
        .filter((t) => (filters.cat === "all" ? true : t.cat === filters.cat))
        .filter((t) => (filters.account === "all" ? true : (t.account || "Checking") === filters.account))
        .filter((t) => (filters.dateStart ? (t.date || "") >= filters.dateStart : true))
        .filter((t) => (filters.dateEnd ? (t.date || "") <= filters.dateEnd : true))
        .filter((t) => (filters.amountMin > 0 ? t.amount >= filters.amountMin : true))
        .filter((t) => (filters.amountMax > 0 ? t.amount <= filters.amountMax : true))
        .filter((t) => (filters.query ? (t.desc + t.cat).toLowerCase().includes(filters.query) : true));

    switch (filters.sort) {
        case "date-asc":
            return filtered.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        case "amount-desc":
            return filtered.sort((a, b) => b.amount - a.amount);
        case "amount-asc":
            return filtered.sort((a, b) => a.amount - b.amount);
        case "date-desc":
        default:
            return filtered.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    }
}

function buildLedgerFilterKey(filters) {
    return JSON.stringify(filters);
}

function syncLedgerPaginationWithFilters() {
    const filterKey = buildLedgerFilterKey(getFilters());
    if (filterKey !== activeLedgerFiltersKey) {
        activeLedgerFiltersKey = filterKey;
        ledgerVisibleCount = LEDGER_PAGE_SIZE;
    }
}

function getDashboardTransactions() {
    const now = new Date();
    const start = new Date(now);
    if (dashboardRange === "week") {
        start.setDate(now.getDate() - 6);
    } else if (dashboardRange === "month") {
        start.setDate(1);
    } else if (dashboardRange === "quarter") {
        start.setMonth(now.getMonth() - 3);
    } else {
        return [...transactions];
    }
    const startTime = start.getTime();
    return transactions.filter((t) => {
        const time = new Date(t.date).getTime();
        return !Number.isNaN(time) && time >= startTime;
    });
}

function getLastNMonthsExpenseTotals(n = 4) {
    const now = new Date();
    const labels = [];
    const totals = [];
    for (let i = n - 1; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const month = d.getMonth();
        const year = d.getFullYear();
        const label = d.toLocaleDateString("en-US", {
            month: "short"
        });
        const total = transactions
            .filter((t) => t.type === "expense")
            .filter((t) => {
                const td = new Date(t.date);
                return td.getMonth() === month && td.getFullYear() === year;
            })
            .reduce((sum, t) => sum + t.amount, 0);
        labels.push(label);
        totals.push(Math.round(total));
    }
    return {
        labels,
        totals
    };
}

function updateStats() {
    const inRange = getDashboardTransactions();
    const income = inRange.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const expenses = inRange.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
    const balance = income - expenses;
    const savings = income > 0 ? Math.round((balance / income) * 100) : null;

    const heroEl = el("hero-bal");
    heroEl.textContent = fmt(balance);
    heroEl.className = "hero-amount " + (balance >= 0 ? "positive" : "negative");

    el("s-income").textContent = fmt(income);
    el("s-expenses").textContent = fmt(expenses);
    el("s-savings").textContent = savings !== null ? `${savings}%` : "—";
    el("chart-total").textContent = fmt(expenses);
    el("cf-income").textContent = fmt(income);
    el("cf-expense").textContent = fmt(expenses);
    const cfNet = el("cf-net");
    cfNet.textContent = `${balance >= 0 ? "+" : "-"}${fmt(Math.abs(balance))}`;
    cfNet.className = `stat-value ${balance >= 0 ? "stat-income" : "stat-expense"}`;
}

function updateTxList() {
    if (isLedgerLoading) return;
    const list = el("tx-list");
    syncLedgerPaginationWithFilters();
    const filtered = getFilteredTransactions();
    const visible = filtered.slice(0, ledgerVisibleCount);

    if (!filtered.length) {
        list.innerHTML = '<div class="empty">No matching transactions</div>';
        return;
    }

    list.innerHTML = visible.map((t) => `
    <div class="tx-item" id="tx-${t.id}">
      <input class="tx-check" type="checkbox" ${selectedTxIds.has(t.id) ? "checked" : ""} onchange="toggleTransactionSelection(${t.id})">
      <div class="tx-badge" style="background:${CAT_GRADIENTS[t.cat] || CAT_GRADIENTS.Other}; color:#fff; box-shadow:0 4px 12px ${CAT_COLORS[t.cat] || '#64748b'}40;">${CAT_ICONS[t.cat] || "📦"}</div>
      <div class="tx-info">
        <div class="tx-name">${t.desc}</div>
        <div class="tx-meta">${t.cat}${t.date ? " · " + fmtDate(t.date) : ""} · ${(t.account || "Checking")}${t.attachmentName ? ` · <button class="secondary-btn" type="button" onclick="openAttachmentModal(${t.id})">📎 ${t.attachmentName}</button>` : ""}</div>
      </div>
      <div class="tx-amt" style="color:${t.type === "income" ? "var(--green)" : "var(--coral)"};">
        ${t.type === "income" ? "+" : "−"}${fmt(t.amount)}
      </div>
      <button class="tx-edit" onclick="editTransaction(${t.id})" title="Edit" type="button">✎</button>
      <button class="tx-delete" onclick="deleteTransaction(${t.id})" title="Delete" type="button">✕</button>
    </div>
  `).join("");

    if (visible.length < filtered.length) {
        list.innerHTML += `<div class="empty">Scroll to load more (${visible.length}/${filtered.length})</div>`;
    }
}

function updateChart() {
    const expenses = getDashboardTransactions().filter((t) => t.type === "expense");
    const categoryPeakDate = {};
    const totals = {};
    expenses.forEach((t) => {
        totals[t.cat] = (totals[t.cat] || 0) + t.amount;
        if (!categoryPeakDate[t.cat] || t.amount > categoryPeakDate[t.cat].amount) {
            categoryPeakDate[t.cat] = {
                amount: t.amount,
                date: t.date
            };
        }
    });
    const sorted = Object.entries(totals)
        .filter(([cat]) => !hiddenDonutCats.has(cat))
        .sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, [, value]) => sum + value, 0);

    if (chart) {
        chart.destroy();
        chart = null;
    }

    const catRows = el("cat-rows");
    if (!sorted.length) {
        catRows.innerHTML = '<div class="empty">Add expenses to see breakdown</div>';
        el("donut-legend").innerHTML = '<div class="empty">Legend will appear with data</div>';
        return;
    }

    chart = new window.Chart(el("donutChart"), {
        type: "doughnut",
        data: {
            labels: sorted.map(([cat]) => cat),
            datasets: [{
                data: sorted.map(([, value]) => Math.round(value)),
                backgroundColor: sorted.map(([cat]) => CAT_COLORS[cat] || "#64748b"),
                borderWidth: 0,
                hoverOffset: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "72%",
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const peak = categoryPeakDate[ctx.label];
                            const peakText = peak ? ` · Peak ${fmtDate(peak.date)}` : "";
                            return ` ${ctx.label}: ${fmt(ctx.raw)} (${Math.round((ctx.raw / total) * 100)}%)${peakText}`;
                        }
                    }
                }
            }
        }
    });

    catRows.innerHTML = sorted.map(([cat, amount]) => {
        const pct = Math.round((amount / total) * 100);
        return `
      <div class="cat-row">
        <div class="cat-swatch" style="background:${CAT_COLORS[cat] || "#64748b"};"></div>
        <div class="cat-body">
          <div class="cat-top">
            <span class="cat-name">${cat}</span>
            <span class="cat-fig">${fmt(amount)} · ${pct}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%; background:${CAT_COLORS[cat] || "#64748b"};"></div>
          </div>
        </div>
      </div>
    `;
    }).join("");

    el("donut-legend").innerHTML = Object.keys(totals).map((cat) => {
        const hidden = hiddenDonutCats.has(cat);
        return `<button class="secondary-btn ${hidden ? "" : "active"}" type="button" onclick="toggleDonutCategory('${cat.replace(/'/g, "\\'")}')">${cat}</button>`;
    }).join("");
}

function updateNetWorthChart() {
    const {
        labels,
        totals
    } = getLastNMonthsExpenseTotals(netZoomWindow);
    const netWorthSeries = labels.map((_, index) => {
        const upTo = transactions.filter((t) => {
            const td = new Date(t.date);
            const current = new Date();
            const d = new Date(current.getFullYear(), current.getMonth() - (labels.length - 1 - index), 1);
            return td.getMonth() <= d.getMonth() || td.getFullYear() < d.getFullYear();
        });
        const inc = upTo.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
        const exp = upTo.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
        return Math.round(inc - exp);
    });

    if (netWorthChart) {
        netWorthChart.destroy();
        netWorthChart = null;
    }

    netWorthChart = new window.Chart(el("netWorthChart"), {
        type: "line",
        data: {
            labels,
            datasets: [{
                    label: "Net Worth",
                    data: netWorthSeries,
                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37,99,235,0.15)",
                    fill: true,
                    tension: 0.3,
                    pointRadius: 2
                },
                {
                    label: "Expenses",
                    data: totals,
                    borderColor: "#df4d52",
                    tension: 0.3,
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    display: false
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

function updateSpendingTrendChart() {
    const {
        labels,
        totals
    } = getLastNMonthsExpenseTotals(trendZoomWindow);
    if (spendingTrendChart) {
        spendingTrendChart.destroy();
        spendingTrendChart = null;
    }
    spendingTrendChart = new window.Chart(el("spendingTrendChart"), {
        type: "bar",
        data: {
            labels,
            datasets: [{
                data: totals,
                backgroundColor: "#2563eb",
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    display: false
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

function updateTopCategories() {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - 30);
    const totals = {};
    transactions
        .filter((t) => t.type === "expense")
        .filter((t) => new Date(t.date).getTime() >= start.getTime())
        .forEach((t) => {
            totals[t.cat] = (totals[t.cat] || 0) + t.amount;
        });

    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const totalSpent = sorted.reduce((s, [, amt]) => s + amt, 0);
    const host = el("top-cats-rows");
    if (!sorted.length) {
        host.innerHTML = '<div class="empty">No spending data.</div>';
        return;
    }
    host.innerHTML = sorted.map(([cat, amount]) => {
        const pct = totalSpent ? Math.round((amount / totalSpent) * 100) : 0;
        return `
      <div class="cat-row">
        <div class="cat-swatch" style="background:${CAT_COLORS[cat] || "#64748b"};"></div>
        <div class="cat-body">
          <div class="cat-top">
            <span class="cat-name">${cat}</span>
            <span class="cat-fig">${fmt(amount)} · ${pct}%</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${CAT_COLORS[cat] || "#64748b"};"></div></div>
        </div>
      </div>
    `;
    }).join("");
}

function updateRecurringList() {
    const now = new Date();
    const host = el("recurring-list");
    if (!recurringRules.length) {
        host.innerHTML = '<div class="empty">No recurring bills configured.</div>';
        return;
    }
    host.innerHTML = recurringRules.map((rule) => {
        const day = Math.min(28, Math.max(1, Number(rule.day) || 1));
        const dueDate = new Date(now.getFullYear(), now.getMonth(), day);
        const due = dueDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric"
        });
        return `
      <div class="cat-row">
        <div class="cat-swatch" style="background:${CAT_COLORS[rule.cat] || "#64748b"};"></div>
        <div class="cat-body">
          <div class="cat-top">
            <span class="cat-name">${rule.desc}</span>
            <span class="cat-fig">${fmt(rule.amount)} · Due ${due}</span>
          </div>
        </div>
      </div>
    `;
    }).join("");
}

function updateRecentActivity() {
    const host = el("recent-activity-list");
    const recent = [...transactions].sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 8);
    if (!recent.length) {
        host.innerHTML = '<div class="empty">No recent transactions.</div>';
        return;
    }
    host.innerHTML = recent.map((t) => `
    <div class="tx-item">
      <div class="tx-badge" style="background:${CAT_GRADIENTS[t.cat] || CAT_GRADIENTS.Other}; color:#fff; box-shadow:0 4px 12px ${CAT_COLORS[t.cat] || '#64748b'}40;">${CAT_ICONS[t.cat] || "📦"}</div>
      <div class="tx-info">
        <div class="tx-name">${t.desc}</div>
        <div class="tx-meta">${t.cat} · ${fmtDate(t.date)}</div>
      </div>
      <div class="tx-amt" style="color:${t.type === "income" ? "var(--green)" : "var(--coral)"};">${t.type === "income" ? "+" : "-"}${fmt(t.amount)}</div>
    </div>
  `).join("");
}

function updateBudgetCategoryProgress() {
    const host = el("budget-categories-rows");
    if (monthlyBudget <= 0) {
        host.innerHTML = '<div class="empty">Set a budget to see category progress.</div>';
        return;
    }
    const allocation = {
        Housing: 35,
        Food: 20,
        Transport: 15,
        Entertainment: 10,
        Health: 10,
        Other: 10
    };
    const categorySpend = {};
    transactions.filter((t) => t.type === "expense").forEach((t) => {
        categorySpend[t.cat] = (categorySpend[t.cat] || 0) + t.amount;
    });
    host.innerHTML = Object.entries(allocation).map(([cat, pct]) => {
        const limit = (monthlyBudget * pct) / 100;
        const spent = categorySpend[cat] || 0;
        const used = Math.min(100, Math.round((spent / limit) * 100));
        return `
      <div class="cat-row">
        <div class="cat-swatch" style="background:${CAT_COLORS[cat] || "#64748b"};"></div>
        <div class="cat-body">
          <div class="cat-top">
            <span class="cat-name">${cat}</span>
            <span class="cat-fig">${fmt(spent)} / ${fmt(limit)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${used}%; background:${CAT_COLORS[cat] || "#64748b"};"></div></div>
        </div>
      </div>
    `;
    }).join("");
}

function updateSavingsGoals() {
    const totalSavings = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0) -
        transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    const host = el("goals-grid");
    host.innerHTML = SAVINGS_GOALS.map((goal) => {
        const progress = Math.max(0, Math.min(100, Math.round((totalSavings / goal.target) * 100)));
        return `
      <div class="goal-card">
        <div class="goal-ring" style="background:conic-gradient(var(--blue) ${progress}%, var(--surface-3) ${progress}%);">${progress}%</div>
        <div class="goal-meta">
          <div>${goal.name}</div>
          <div>${fmt(Math.max(0, totalSavings))} / ${fmt(goal.target)}</div>
        </div>
      </div>
    `;
    }).join("");
}

function updatePredictiveAlerts() {
    const host = el("alerts-list");
    const alerts = [];
    const expenses = transactions.filter((t) => t.type === "expense");
    if (expenses.length >= 6) {
        const avg = expenses.reduce((s, t) => s + t.amount, 0) / expenses.length;
        const latest = [...expenses].sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
        if (latest && latest.amount > avg * 1.8) {
            alerts.push(`Unusual spending detected: ${latest.desc} at ${fmt(latest.amount)}.`);
        }
    }
    if (monthlyBudget > 0) {
        const spent = expenses.reduce((s, t) => s + t.amount, 0);
        if (spent > monthlyBudget * 0.9) alerts.push("You are projected to exceed this month's budget.");
    }
    if (!alerts.length) {
        host.innerHTML = '<div class="empty">No alerts right now.</div>';
        return;
    }
    host.innerHTML = alerts.map((msg) => `<div class="alert-item">${msg}</div>`).join("");
}

function updateSyncStatus() {
    const now = new Date();
    el("sync-status").textContent = `Bank sync: ${now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;
}

function toggleDonutCategory(category) {
    if (hiddenDonutCats.has(category)) hiddenDonutCats.delete(category);
    else hiddenDonutCats.add(category);
    updateChart();
}

function togglePrivacyMode() {
    privacyMode = !privacyMode;
    document.body.classList.toggle("privacy-mode", privacyMode);
    showToast(privacyMode ? "Privacy mode enabled." : "Privacy mode disabled.", "info");
}

function toggleHighContrast() {
    document.body.classList.toggle("high-contrast");
    const isHighContrast = document.body.classList.contains("high-contrast");
    showToast(isHighContrast ? "High contrast mode enabled." : "High contrast mode disabled.", "info");
}

function showConfetti() {
    const container = document.createElement("div");
    container.className = "confetti-container";
    document.body.appendChild(container);
    
    const colors = ["var(--blue)", "var(--green)", "var(--amber)", "var(--coral)", "#8b5cf6", "#ec4899"];
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement("div");
        confetti.className = "confetti";
        confetti.style.left = Math.random() * 100 + "%";
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 2 + "s";
        confetti.style.animationDuration = (Math.random() * 2 + 2) + "s";
        container.appendChild(confetti);
    }
    
    setTimeout(() => container.remove(), 5000);
}

function updateBudgetProgress() {
    const spent = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
    const fill = el("budget-fill");
    const budgetSpent = el("budget-spent");
    const budgetRemaining = el("budget-remaining");
    const budgetNote = el("budget-note");

    budgetSpent.textContent = fmt(spent);
    if (monthlyBudget <= 0) {
        budgetRemaining.textContent = "—";
        fill.style.width = "0%";
        budgetNote.textContent = "Set a budget to track spending progress.";
        el("daily-limit-note").textContent = "Daily spend limit: Set a monthly budget first.";
        return;
    }

    const remaining = monthlyBudget - spent;
    const percent = Math.min(100, Math.round((spent / monthlyBudget) * 100));
    budgetRemaining.textContent = `${remaining >= 0 ? fmt(remaining) : "-" + fmt(Math.abs(remaining))}`;
    fill.style.width = `${percent}%`;

    if (percent < 80) {
        fill.style.background = "linear-gradient(90deg, var(--green), var(--blue))";
        budgetNote.textContent = "Great! Spending is within your budget.";
    } else if (percent <= 100) {
        fill.style.background = "linear-gradient(90deg, var(--amber), #f97316)";
        budgetNote.textContent = "Warning: You are close to your monthly limit.";
    } else {
        fill.style.background = "linear-gradient(90deg, var(--coral), #b91c1c)";
        budgetNote.textContent = "Budget exceeded. Consider reducing upcoming expenses.";
    }

    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(1, daysInMonth - today.getDate());
    const safeDaily = Math.max(0, remaining / daysLeft);
    budgetNote.textContent += ` Daily safe spend: ${fmt(safeDaily)}.`;
    el("daily-limit-note").textContent = `Daily spend limit: ${fmt(safeDaily)} for next ${daysLeft} day(s).`;
}

async function addTransaction() {
    const desc = el("tx-desc").value.trim();
    const raw = el("tx-amount").value;
    const amount = parseAmountInput(raw);
    const cat = el("tx-cat").value;
    const date = el("tx-date").value;
    const account = el("tx-account").value;
    const attachmentInput = el("tx-attachment");
    const attachmentFile = attachmentInput.files && attachmentInput.files[0] ? attachmentInput.files[0] : null;

    if (!desc || !raw || Number.isNaN(amount) || amount <= 0) {
        el("tx-desc").focus();
        setStatusNote("Please enter a valid description and amount.");
        return;
    }

    const attachment = await readAttachmentFile(attachmentFile);
    transactions.push(ensureTransactionShape({
        id: nextId++,
        desc,
        amount,
        type: txType,
        cat,
        date,
        account,
        attachmentName: attachment.name,
        attachmentType: attachment.type,
        attachmentDataUrl: attachment.dataUrl
    }));
    el("tx-desc").value = "";
    el("tx-amount").value = "";
    attachmentInput.value = "";
    setStatusNote("Transaction added successfully.");
    showToast("Transaction added.", "success");
    render();
    saveState();
}

function editTransaction(id) {
    const tx = transactions.find((item) => item.id === id);
    if (!tx) return;

    const nextDesc = window.prompt("Edit description:", tx.desc);
    if (nextDesc === null) return;
    const nextAmountRaw = window.prompt("Edit amount:", String(tx.amount));
    if (nextAmountRaw === null) return;
    const nextAmount = parseAmountInput(nextAmountRaw);
    if (!nextDesc.trim() || Number.isNaN(nextAmount) || nextAmount <= 0) {
        setStatusNote("Edit cancelled: invalid values.");
        return;
    }

    tx.desc = nextDesc.trim();
    tx.amount = nextAmount;
    setStatusNote("Transaction updated.");
    showToast("Transaction updated.", "success");
    render();
    saveState();
}

function deleteTransaction(id) {
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return;
    selectedTxIds.delete(id);
    deletedTransactions.push(tx);
    transactions = transactions.filter((t) => t.id !== id);
    setStatusNote("Transaction removed. Click Undo Delete to restore.");
    showToast("Transaction removed.", "info");
    render();
    saveState();
}

function undoDelete() {
    const tx = deletedTransactions.pop();
    if (!tx) {
        setStatusNote("Nothing to undo.");
        return;
    }
    transactions.push(tx);
    setStatusNote("Transaction restored.");
    showToast("Transaction restored.", "success");
    render();
    saveState();
}

function addSampleTransaction() {
    const sample = [{
            desc: "Gym",
            amount: 45,
            type: "expense",
            cat: "Health"
        },
        {
            desc: "Part-time gig",
            amount: 300,
            type: "income",
            cat: "Other"
        },
        {
            desc: "Coffee",
            amount: 8,
            type: "expense",
            cat: "Food"
        }
    ][Math.floor(Math.random() * 3)];
    transactions.push(ensureTransactionShape({
        id: nextId++,
        date: new Date().toISOString().split("T")[0],
        ...sample
    }));
    setStatusNote("Sample transaction added.");
    if (currentPage !== "transactions") switchToPage("transactions");
    render();
    saveState();
}

function addMonthlyRecurringTransactions() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");

    let added = 0;
    recurringRules.forEach((rule) => {
        const day = String(Math.min(28, Math.max(1, Number(rule.day) || 1))).padStart(2, "0");
        const date = `${year}-${month}-${day}`;
        const exists = transactions.some((t) => t.desc === rule.desc && t.date === date && t.type === rule.type);
        if (!exists) {
            transactions.push(ensureTransactionShape({
                id: nextId++,
                desc: rule.desc,
                amount: Number(rule.amount),
                type: rule.type,
                cat: rule.cat,
                date
            }));
            added += 1;
        }
    });

    if (added === 0) {
        setStatusNote("Monthly bills are already added for this month.");
        return;
    }

    setStatusNote(`${added} recurring transaction(s) added.`);
    if (currentPage !== "transactions") switchToPage("transactions");
    render();
    saveState();
}

function clearFilters() {
    el("filter-type").value = "all";
    el("filter-cat").value = "all";
    el("filter-sort").value = "date-desc";
    el("filter-account").value = "all";
    el("filter-date-start").value = "";
    el("filter-date-end").value = "";
    el("filter-amount-min").value = "";
    el("filter-amount-max").value = "";
    el("search-input").value = "";
    selectedTxIds.clear();
    ledgerVisibleCount = LEDGER_PAGE_SIZE;
    setStatusNote("Filters cleared.");
    switchToPage("transactions");
    render();
}

function exportCsv() {
    if (!transactions.length) {
        setStatusNote("No transactions available to export.");
        showToast("No transactions to export.", "error");
        return;
    }
    const header = "id,description,amount,type,category,account,date,attachment\n";
    const body = transactions
        .map((t) => `${t.id},"${t.desc.replace(/"/g, '""')}",${t.amount},${t.type},${t.cat},${t.account || ""},${t.date || ""},"${(t.attachmentName || "").replace(/"/g, '""')}"`)
        .join("\n");
    const blob = new Blob([header + body], {
        type: "text/csv;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledger-transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
    setStatusNote("CSV exported.");
    showToast("CSV exported.", "success");
}

function savePreferences() {
    preferences.currency = el("currency-select").value;
    preferences.dateFormat = el("date-format-select").value;
    setStatusNote("Preferences saved.");
    render();
    saveState();
}

function backupDataAsJson() {
    const payload = {
        exportedAt: new Date().toISOString(),
        transactions,
        monthlyBudget,
        recurringRules,
        preferences,
        theme: localStorage.getItem(STORAGE_KEYS.theme) || "light"
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8;"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledger-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusNote("JSON backup downloaded.");
}

function importDataFromJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(String(reader.result || "{}"));
            if (!Array.isArray(imported.transactions)) {
                setStatusNote("Import failed: invalid backup format.");
                return;
            }
            transactions = imported.transactions.map((tx) => ensureTransactionShape(tx));
            monthlyBudget = Number(imported.monthlyBudget) || 0;
            recurringRules = Array.isArray(imported.recurringRules) && imported.recurringRules.length ?
                imported.recurringRules :
                [...RECURRING_DEFAULTS];
            preferences = {
                ...DEFAULT_PREFERENCES,
                ...(imported.preferences || {})
            };
            nextId = Math.max(...transactions.map((tx) => tx.id || 0), 0) + 1;
            deletedTransactions = [];
            el("budget-input").value = monthlyBudget > 0 ? String(monthlyBudget) : "";
            if (imported.theme === "dark" || imported.theme === "light") {
                setTheme(imported.theme);
            }
            syncPreferencesUI();
            render();
            saveState();
            setStatusNote("Backup imported successfully.");
        } catch (_error) {
            setStatusNote("Import failed: unable to parse file.");
        }
    };
    reader.readAsText(file);
}

function clearLocalData() {
    const yes = window.confirm("This clears all app data in local storage. Continue?");
    if (!yes) return;
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    setStatusNote("Local storage cleared. Reloading defaults.");
    window.location.reload();
}

function toggleTransactionSelection(id) {
    if (selectedTxIds.has(id)) selectedTxIds.delete(id);
    else selectedTxIds.add(id);
}

function selectVisibleTransactions() {
    getFilteredTransactions().forEach((tx) => selectedTxIds.add(tx.id));
    setStatusNote(`${selectedTxIds.size} transaction(s) selected.`);
    updateTxList();
}

function clearSelectedTransactions() {
    selectedTxIds.clear();
    setStatusNote("Selection cleared.");
    updateTxList();
}

function applyBulkCategory() {
    const cat = el("bulk-category-select").value;
    if (!cat) {
        setStatusNote("Choose a category for bulk edit.");
        return;
    }
    if (!selectedTxIds.size) {
        setStatusNote("Select transactions first.");
        return;
    }
    let updated = 0;
    transactions.forEach((tx) => {
        if (selectedTxIds.has(tx.id)) {
            tx.cat = cat;
            updated += 1;
        }
    });
    setStatusNote(`${updated} transaction(s) updated to ${cat}.`);
    selectedTxIds.clear();
    render();
    saveState();
}

function updateAccountsPage() {
    const list = el("accounts-list");
    const reconcileSelect = el("reconcile-account");
    const accountBalances = {};
    transactions.forEach((tx) => {
        const name = tx.account || "Checking";
        accountBalances[name] = (accountBalances[name] || 0) + (tx.type === "income" ? tx.amount : -tx.amount);
        if (!accounts.some((a) => a.name === name)) {
            accounts.push({
                name,
                type: "manual",
                balance: 0,
                lastSync: new Date().toISOString()
            });
        }
    });
    accounts.forEach((acc) => {
        acc.balance = Math.round(accountBalances[acc.name] || acc.balance || 0);
    });

    list.innerHTML = accounts.map((acc) => `
    <div class="cat-row">
      <div class="cat-swatch" style="background:${acc.type === "bank" ? "var(--blue)" : "var(--amber)"};"></div>
      <div class="cat-body">
        <div class="cat-top">
          <span class="cat-name">${acc.name}</span>
          <span class="cat-fig">${fmt(acc.balance)}</span>
        </div>
        <div class="tx-meta">Type: ${acc.type} · Last sync: ${new Date(acc.lastSync).toLocaleDateString("en-US")}</div>
      </div>
    </div>
  `).join("");
    el("accounts-sync-note").textContent = `Last sync: ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`;

    reconcileSelect.innerHTML = accounts.map((acc) => `<option value="${acc.name}">${acc.name}</option>`).join("");
    const accountOptions = accounts.map((acc) => `<option value="${acc.name}">${acc.name}</option>`).join("");
    el("tx-account").innerHTML = accountOptions;
    el("filter-account").innerHTML = `<option value="all">All Accounts</option>${accountOptions}`;
}

function addManualAccount() {
    const name = el("manual-account-name").value.trim();
    const balance = Number(el("manual-account-balance").value || 0);
    if (!name) {
        setStatusNote("Enter an account name.");
        return;
    }
    if (accounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) {
        setStatusNote("Account already exists.");
        return;
    }
    accounts.push({
        name,
        type: "manual",
        balance,
        lastSync: new Date().toISOString()
    });
    el("manual-account-name").value = "";
    el("manual-account-balance").value = "";
    updateAccountsPage();
    setStatusNote(`Manual account "${name}" added.`);
}

function runReconciliation() {
    const accountName = el("reconcile-account").value;
    const statement = Number(el("reconcile-balance").value || 0);
    const acc = accounts.find((a) => a.name === accountName);
    if (!acc) return;
    const delta = Math.round(statement - acc.balance);
    const result = el("reconcile-result");
    if (delta === 0) result.textContent = "Reconciliation complete: account matches statement.";
    else result.textContent = `Difference detected: ${delta > 0 ? "+" : "-"}${fmt(Math.abs(delta))}. Review transactions.`;
}

function updateAnalyticsPage() {
    const ratioRows = el("ratio-rows");
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i -= 1) {
        months.push(new Date(now.getFullYear(), now.getMonth() - i, 1));
    }
    ratioRows.innerHTML = months.map((d) => {
        const month = d.getMonth();
        const year = d.getFullYear();
        const inc = transactions.filter((t) => t.type === "income").filter((t) => {
            const td = new Date(t.date);
            return td.getMonth() === month && td.getFullYear() === year;
        }).reduce((s, t) => s + t.amount, 0);
        const exp = transactions.filter((t) => t.type === "expense").filter((t) => {
            const td = new Date(t.date);
            return td.getMonth() === month && td.getFullYear() === year;
        }).reduce((s, t) => s + t.amount, 0);
        const savePct = inc > 0 ? Math.max(0, Math.round(((inc - exp) / inc) * 100)) : 0;
        return `<div class="cat-row"><div class="cat-body"><div class="cat-top"><span class="cat-name">${d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })}</span><span class="cat-fig">Save ${savePct}%</span></div><div class="tx-meta">Income ${fmt(inc)} · Expense ${fmt(exp)}</div></div></div>`;
    }).join("");

    const currentYear = now.getFullYear();
    const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const thisYear = labels.map((_, m) => transactions.filter((t) => t.type === "expense").filter((t) => {
        const td = new Date(t.date);
        return td.getFullYear() === currentYear && td.getMonth() === m;
    }).reduce((s, t) => s + t.amount, 0));
    const prevYear = labels.map((_, m) => transactions.filter((t) => t.type === "expense").filter((t) => {
        const td = new Date(t.date);
        return td.getFullYear() === currentYear - 1 && td.getMonth() === m;
    }).reduce((s, t) => s + t.amount, 0));

    if (yearTrendChart) yearTrendChart.destroy();
    yearTrendChart = new window.Chart(el("yearTrendChart"), {
        type: "line",
        data: {
            labels,
            datasets: [{
                    label: "This Year",
                    data: thisYear,
                    borderColor: "#2563eb",
                    tension: 0.3
                },
                {
                    label: "Last Year",
                    data: prevYear,
                    borderColor: "#94a3b8",
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            }
        }
    });

    const heat = el("heatmap-grid");
    const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const totals = Array.from({
        length: 7
    }, () => 0);
    transactions.filter((t) => t.type === "expense").forEach((t) => {
        const day = new Date(t.date).getDay();
        totals[day] += t.amount;
    });
    const max = Math.max(...totals, 1);
    heat.innerHTML = weekDays.map((d, i) => {
        const intensity = Math.round((totals[i] / max) * 100);
        return `<div class="heat-cell" style="background:rgba(37,99,235,${0.08 + intensity / 150});">${d}<strong>${fmt(totals[i])}</strong></div>`;
    }).join("");
}

function updateGoalsPage() {
    const forecast = el("goals-forecast-rows");
    const milestones = el("milestone-rows");
    const monthlyContribution = transactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0) / 6;
    const totalSavings = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0) -
        transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

    forecast.innerHTML = SAVINGS_GOALS.map((goal) => {
        const current = Math.max(0, totalSavings * 0.5);
        const remaining = Math.max(0, goal.target - current);
        const months = monthlyContribution > 0 ? Math.ceil(remaining / monthlyContribution) : 0;
        const completion = months ? new Date(new Date().setMonth(new Date().getMonth() + months)) : new Date();
        return `<div class="cat-row"><div class="cat-body"><div class="cat-top"><span class="cat-name">${goal.name}</span><span class="cat-fig">${fmt(current)} / ${fmt(goal.target)}</span></div><div class="tx-meta">Forecast: ${completion.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</div></div></div>`;
    }).join("");

    milestones.innerHTML = SAVINGS_GOALS.map((goal) => {
        const current = Math.max(0, totalSavings * 0.5);
        const pct = Math.min(100, Math.round((current / goal.target) * 100));
        const badge = pct >= 75 ? "Gold Badge" : pct >= 50 ? "Silver Badge" : pct >= 25 ? "Bronze Badge" : "No badge yet";
        return `<div class="cat-row"><div class="cat-body"><div class="cat-top"><span class="cat-name">${goal.name}</span><span class="cat-fig">${pct}%</span></div><div class="tx-meta">${badge}</div></div></div>`;
    }).join("");
}

function toggleRoundup() {
    roundUpEnabled = !roundUpEnabled;
    el("roundup-toggle-btn").textContent = `Round-up: ${roundUpEnabled ? "On" : "Off"}`;
    el("roundup-note").textContent = roundUpEnabled ?
        "Round-up enabled. Use simulate to add spare change." :
        "Enable round-up to move spare change into savings goals.";
}

function simulateRoundup() {
    if (!roundUpEnabled) {
        setStatusNote("Enable round-up first.");
        return;
    }
    let added = 0;
    transactions.forEach((tx) => {
        if (tx.type === "expense") {
            added += Math.ceil(tx.amount) - tx.amount;
        }
    });
    if (added <= 0) {
        setStatusNote("No round-up amount available.");
        return;
    }
    transactions.push({
        id: nextId++,
        desc: "Round-up to goals",
        amount: Number(added.toFixed(2)),
        type: "income",
        cat: "Other",
        date: new Date().toISOString().split("T")[0],
        account: "Savings",
        attachmentName: ""
    });
    setStatusNote(`Round-up added ${fmt(added)} to goals.`);
    render();
    saveState();
}

function transferFunds() {
    const raw = window.prompt("Transfer amount:", "250");
    if (raw === null) return;
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount <= 0) {
        setStatusNote("Transfer cancelled: invalid amount.");
        return;
    }
    const date = new Date().toISOString().split("T")[0];
    transactions.push(ensureTransactionShape({
        id: nextId++,
        desc: "Transfer to savings",
        amount,
        type: "expense",
        cat: "Other",
        date,
        account: "Checking"
    }));
    transactions.push(ensureTransactionShape({
        id: nextId++,
        desc: "Transfer from checking",
        amount,
        type: "income",
        cat: "Other",
        date,
        account: "Savings"
    }));
    setStatusNote(`Transfer recorded: ${fmt(amount)} moved between accounts.`);
    switchToPage("transactions");
    render();
    saveState();
}

function saveBudget() {
    const input = el("budget-input");
    const amount = parseFloat(input.value);
    if (Number.isNaN(amount) || amount <= 0) {
        el("budget-note").textContent = "Enter a valid budget amount.";
        return;
    }
    monthlyBudget = amount;
    el("budget-note").textContent = "Budget saved.";
    setStatusNote("Budget updated.");
    updateBudgetProgress();
    saveState();
}

function resetData() {
    const yes = window.confirm("Reset all transactions and budget to demo values?");
    if (!yes) return;
    nextId = 1;
    transactions = seedTransactions.map((tx) => ensureTransactionShape({
        ...tx,
        id: nextId++
    }));
    monthlyBudget = 0;
    deletedTransactions = [];
    recurringRules = [...RECURRING_DEFAULTS];
    el("budget-input").value = "";
    setStatusNote("Demo data restored.");
    render();
    saveState();
}

function setTheme(theme) {
    if (theme === "dark") {
        document.body.classList.add("professional-dark");
    } else {
        document.body.classList.remove("professional-dark");
    }
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    setUseHref(el("theme-toggle-icon"), theme === "dark" ? "#i-sun" : "#i-moon");
}

function setupPages() {
    const navButtons = document.querySelectorAll(".nav-btn");
    navButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            switchToPage(btn.dataset.page);
        });
    });
}

function setupDashboardFilters() {
    const buttons = document.querySelectorAll("#dashboard-range-filters button");
    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            dashboardRange = btn.dataset.range || "month";
            buttons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            render();
        });
    });
}

function setupLedgerInfiniteScroll() {
    const txList = el("tx-list");
    txList.addEventListener("scroll", () => {
        const nearBottom = txList.scrollTop + txList.clientHeight >= txList.scrollHeight - 24;
        if (!nearBottom) return;
        const totalFiltered = getFilteredTransactions().length;
        if (ledgerVisibleCount >= totalFiltered) return;
        ledgerVisibleCount = Math.min(totalFiltered, ledgerVisibleCount + LEDGER_PAGE_SIZE);
        updateTxList();
    });
}

function setupButtonActions() {
    el("add-sample-btn").addEventListener("click", addSampleTransaction);
    el("add-recurring-btn").addEventListener("click", addMonthlyRecurringTransactions);
    el("clear-filters-btn").addEventListener("click", clearFilters);
    el("export-btn").addEventListener("click", exportCsv);
    el("transfer-funds-btn").addEventListener("click", transferFunds);
    el("undo-delete-btn").addEventListener("click", undoDelete);
    el("bulk-select-all-btn").addEventListener("click", selectVisibleTransactions);
    el("bulk-clear-btn").addEventListener("click", clearSelectedTransactions);
    el("bulk-apply-btn").addEventListener("click", applyBulkCategory);
    el("save-budget-btn").addEventListener("click", saveBudget);
    el("add-account-btn").addEventListener("click", addManualAccount);
    el("reconcile-btn").addEventListener("click", runReconciliation);
    el("roundup-toggle-btn").addEventListener("click", toggleRoundup);
    el("simulate-roundup-btn").addEventListener("click", simulateRoundup);
    el("privacy-toggle-btn").addEventListener("click", togglePrivacyMode);
    
    // Notification bell button
    const notifBtn = document.querySelector('[aria-label="Notifications"]');
    if (notifBtn) {
        notifBtn.addEventListener("click", () => {
            switchToPage("notifications");
        });
    }
    el("attachment-modal-close-btn").addEventListener("click", closeAttachmentModal);
    el("attachment-modal").addEventListener("click", (event) => {
        if (event.target.id === "attachment-modal") closeAttachmentModal();
    });
    el("net-zoom-out-btn").addEventListener("click", () => zoomChartWindow("net", "out"));
    el("net-zoom-reset-btn").addEventListener("click", () => zoomChartWindow("net", "reset"));
    el("trend-zoom-out-btn").addEventListener("click", () => zoomChartWindow("trend", "out"));
    el("trend-zoom-reset-btn").addEventListener("click", () => zoomChartWindow("trend", "reset"));
    el("date-today-btn").addEventListener("click", () => setTransactionDateShortcut("today"));
    el("date-yesterday-btn").addEventListener("click", () => setTransactionDateShortcut("yesterday"));
    el("date-payday-btn").addEventListener("click", () => setTransactionDateShortcut("payday"));
    el("save-preferences-btn").addEventListener("click", savePreferences);
    el("reset-btn").addEventListener("click", resetData);
    el("backup-json-btn").addEventListener("click", backupDataAsJson);
    el("import-json-btn").addEventListener("click", () => {
        el("import-file-input").click();
    });
    el("import-file-input").addEventListener("change", (event) => {
        const [file] = event.target.files || [];
        importDataFromJsonFile(file);
        event.target.value = "";
    });
    el("clear-local-btn").addEventListener("click", clearLocalData);
    el("notifications-btn").addEventListener("click", () => {
        showToast("No new notifications.", "info");
    });
    el("theme-toggle-btn").addEventListener("click", () => {
        const isDark = document.body.classList.contains("professional-dark");
        setTheme(isDark ? "light" : "dark");
        setStatusNote(`Theme switched to ${isDark ? "light" : "dark"}.`);
    });
    el("default-theme-btn").addEventListener("click", () => {
        setTheme("dark");
        setStatusNote("Professional dark theme applied.");
    });
    el("clean-theme-btn").addEventListener("click", () => {
        setTheme("light");
        setStatusNote("Clean light theme applied.");
    });
    el("high-contrast-btn").addEventListener("click", toggleHighContrast);

    el("search-input").addEventListener("input", requestLedgerRefresh);
    el("filter-type").addEventListener("change", requestLedgerRefresh);
    el("filter-cat").addEventListener("change", requestLedgerRefresh);
    el("filter-sort").addEventListener("change", requestLedgerRefresh);
    el("filter-account").addEventListener("change", requestLedgerRefresh);
    el("filter-date-start").addEventListener("change", requestLedgerRefresh);
    el("filter-date-end").addEventListener("change", requestLedgerRefresh);
    el("filter-amount-min").addEventListener("input", requestLedgerRefresh);
    el("filter-amount-max").addEventListener("input", requestLedgerRefresh);
    el("global-search-input").addEventListener("input", (event) => {
        el("search-input").value = event.target.value;
        if (currentPage !== "transactions") switchToPage("transactions");
        requestLedgerRefresh();
    });
}

function setupKeyboardActions() {
    document.addEventListener("keydown", (e) => {
        const active = document.activeElement.id;
        if (e.key === "Enter" && (active === "tx-desc" || active === "tx-amount")) addTransaction();
        
        // Command Palette (Cmd/Ctrl + K)
        if ((e.metaKey || e.ctrlKey) && e.key === "k") {
            e.preventDefault();
            toggleCommandPalette();
        }
        
        // Escape to close command palette
        if (e.key === "Escape") {
            closeCommandPalette();
        }
    });
}

// Command Palette Functions
function toggleCommandPalette() {
    const palette = document.getElementById("command-palette");
    if (!palette) return;
    
    if (palette.classList.contains("open")) {
        closeCommandPalette();
    } else {
        openCommandPalette();
    }
}

function openCommandPalette() {
    const palette = document.getElementById("command-palette");
    const input = document.getElementById("command-palette-input");
    if (!palette || !input) return;
    
    palette.classList.add("open");
    input.value = "";
    input.focus();
    updateCommandPaletteResults("");
}

function closeCommandPalette() {
    const palette = document.getElementById("command-palette");
    if (!palette) return;
    palette.classList.remove("open");
}

function updateCommandPaletteResults(query) {
    const results = document.getElementById("command-palette-results");
    if (!results) return;
    
    const commands = [
        { icon: "📊", title: "Dashboard", desc: "Go to dashboard", action: () => switchToPage("dashboard"), shortcut: "" },
        { icon: "💳", title: "Transactions", desc: "View all transactions", action: () => switchToPage("transactions"), shortcut: "" },
        { icon: "🎯", title: "Budgets", desc: "Manage budgets", action: () => switchToPage("budgets"), shortcut: "" },
        { icon: "🏦", title: "Accounts", desc: "View accounts", action: () => switchToPage("accounts"), shortcut: "" },
        { icon: "📈", title: "Analytics", desc: "View analytics", action: () => switchToPage("analytics"), shortcut: "" },
        { icon: "🎯", title: "Goals", desc: "View savings goals", action: () => switchToPage("goals"), shortcut: "" },
        { icon: "⚙️", title: "Settings", desc: "App settings", action: () => switchToPage("settings"), shortcut: "" },
        { icon: "➕", title: "Add Transaction", desc: "Quick add transaction", action: () => { switchToPage("transactions"); el("tx-desc").focus(); }, shortcut: "" },
        { icon: "🌙", title: "Dark Mode", desc: "Toggle dark theme", action: () => { setTheme("dark"); showToast("Dark mode enabled", "info"); }, shortcut: "" },
        { icon: "☀️", title: "Light Mode", desc: "Toggle light theme", action: () => { setTheme("light"); showToast("Light mode enabled", "info"); }, shortcut: "" },
        { icon: "👁️", title: "Privacy Mode", desc: "Toggle privacy mode", action: () => togglePrivacyMode(), shortcut: "" },
        { icon: "📥", title: "Export CSV", desc: "Export transactions", action: () => exportCsv(), shortcut: "" },
        { icon: "💾", title: "Backup Data", desc: "Download JSON backup", action: () => backupDataAsJson(), shortcut: "" },
    ];
    
    const filtered = query
        ? commands.filter(cmd => 
            cmd.title.toLowerCase().includes(query.toLowerCase()) ||
            cmd.desc.toLowerCase().includes(query.toLowerCase())
          )
        : commands;
    
    results.innerHTML = filtered.map((cmd, index) => `
        <div class="command-palette-item ${index === 0 ? 'active' : ''}" onclick="executeCommand(${commands.indexOf(cmd)})">
            <div class="command-palette-icon">${cmd.icon}</div>
            <div class="command-palette-text">
                <div class="command-palette-title">${cmd.title}</div>
                <div class="command-palette-desc">${cmd.desc}</div>
            </div>
            ${cmd.shortcut ? `<div class="command-palette-shortcut">${cmd.shortcut}</div>` : ''}
        </div>
    `).join("");
}

function executeCommand(index) {
    const commands = [
        () => switchToPage("dashboard"),
        () => switchToPage("transactions"),
        () => switchToPage("budgets"),
        () => switchToPage("accounts"),
        () => switchToPage("analytics"),
        () => switchToPage("goals"),
        () => switchToPage("settings"),
        () => { switchToPage("transactions"); el("tx-desc").focus(); },
        () => { setTheme("dark"); showToast("Dark mode enabled", "info"); },
        () => { setTheme("light"); showToast("Light mode enabled", "info"); },
        () => togglePrivacyMode(),
        () => exportCsv(),
        () => backupDataAsJson(),
    ];
    
    if (commands[index]) {
        commands[index]();
        closeCommandPalette();
    }
}

// Setup command palette input listener
function setupCommandPalette() {
    const input = document.getElementById("command-palette-input");
    if (input) {
        input.addEventListener("input", (e) => {
            updateCommandPaletteResults(e.target.value);
        });
    }
    
    // Close on backdrop click
    const palette = document.getElementById("command-palette");
    if (palette) {
        palette.addEventListener("click", (e) => {
            if (e.target === palette) closeCommandPalette();
        });
    }
}

function render() {
    updateStats();
    updateTxList();
    updateChart();
    updateTopCategories();
    updateRecurringList();
    updateRecentActivity();
    updateBudgetCategoryProgress();
    updateSavingsGoals();
    updatePredictiveAlerts();
    updateNetWorthChart();
    updateSpendingTrendChart();
    updateSyncStatus();
    updateBudgetProgress();
    updateAccountsPage();
    updateAnalyticsPage();
    updateGoalsPage();
    updateQuickActionStates();
    emitStateUpdate("render");
    
    // Trigger animation on stat updates
    triggerNumberAnimations();
}

updateHeader();
// Load from API instead of localStorage
if (typeof initializeApp === 'function') {
    // Will be called by api-integration.js
    window.addEventListener('DOMContentLoaded', () => {
        initializeApp();
    });
} else {
    loadState();
}
loadNotifications();
syncPreferencesUI();
setupPages();

// Restore last visited page
const savedPage = localStorage.getItem('ledger.currentPage');
if (savedPage) {
    currentPage = savedPage;
    // Delay to ensure pages are set up
    setTimeout(() => {
        const switchToPageFn = window.switchToPage;
        if (typeof switchToPageFn === 'function') {
            switchToPageFn(savedPage);
        }
    }, 50);
}

setupDashboardFilters();
setupLedgerInfiniteScroll();
setupButtonActions();
setupKeyboardActions();
setupCommandPalette();
setupNotificationsPage();
generateAllNotifications();

// Apply theme BEFORE render to prevent flash
const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "light";
setTheme(savedTheme);

render();

window.setType = setType;
window.addTransaction = addTransaction;
window.deleteTransaction = deleteTransaction;
window.editTransaction = editTransaction;
window.toggleTransactionSelection = toggleTransactionSelection;
window.toggleDonutCategory = toggleDonutCategory;
window.openAttachmentModal = openAttachmentModal;