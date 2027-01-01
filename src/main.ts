import './style.css';
import type { FinanceState, Transaction, TransactionKind } from './types';
import { accountTotal, money, renderAccountCards } from './accounts';
import { renderBudgets } from './budgets';
import { renderCashflowChart } from './charts';
import { categories } from './categories';
import { filterTransactions, monthLabel, type Period } from './filters';
import { downloadCsv, exportData, importData } from './importExport';
import { registerShortcuts } from './keyboardShortcuts';
import { monthlyRecurringTotal, renderRecurring } from './recurring';
import { searchTransactions } from './search';
import { loadState, saveState, resetState } from './storage';
import { initTheme, toggleTheme } from './themes';
import { renderTransactions } from './transactions';

let state: FinanceState = loadState();
let period: Period = 'This month';
let selectedCategory = 'All categories';
let query = '';
let activeView = 'Overview';
let showAll = false;
const root = document.querySelector<HTMLDivElement>('#app')!;

function transactionSet() {
  const filtered = filterTransactions(state.transactions, period, selectedCategory);
  return searchTransactions(filtered, query).sort((a, b) => b.date.localeCompare(a.date));
}
function render() {
  const total = accountTotal(state.accounts);
  const visible = transactionSet();
  const monthlyIncome = visible.filter(t => t.kind === 'income').reduce((n, t) => n + t.amount, 0);
  const monthlySpend = visible.filter(t => t.kind === 'expense').reduce((n, t) => n + t.amount, 0);
  const balanceChange = monthlyIncome - monthlySpend;
  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#overview" aria-label="Pennywise home"><span class="brand-mark">p</span><span>pennywise<span class="brand-period">.</span></span></a>
        <div class="workspace-label">WORKSPACE</div>
        <nav class="primary-nav" aria-label="Main navigation">
          ${navItem('Overview', '▦')}${navItem('Transactions', '↕')}${navItem('Budgets', '▤')}${navItem('Recurring', '⟳')}
        </nav>
        <div class="sidebar-rule"></div>
        <div class="side-section-head"><span>YOUR ACCOUNTS</span><button class="icon-button" id="add-account" title="Add account">＋</button></div>
        <div class="side-accounts">${state.accounts.map(a => `<button class="side-account" data-account="${a.id}"><i style="--dot:${a.color}"></i><span>${a.name}</span><small>${money(a.balance, true)}</small></button>`).join('')}</div>
        <div class="sidebar-spacer"></div>
        <div class="side-tip"><span class="tip-spark">✦</span><strong>A little progress<br>goes a long way.</strong><p>You’ve got this. Keep building healthy money habits.</p><div class="tip-decoration">↗</div></div>
        <button class="profile-button"><span class="avatar">J</span><span class="profile-copy"><strong>Jamie Parker</strong><small>Personal account</small></span><span class="profile-more">···</span></button>
      </aside>
      <main class="main-area">
        <header class="topbar"><div class="breadcrumbs"><span>Workspace</span><span class="crumb-slash">/</span><strong>${activeView}</strong></div><div class="top-actions"><button class="search-trigger" id="search-trigger"><span class="search-glass">⌕</span><span>Search anything...</span><kbd>⌘ K</kbd></button><button class="icon-button theme-toggle" id="theme-toggle" title="Toggle theme" aria-label="Toggle dark mode">◐</button><button class="avatar mini-avatar" title="Jamie Parker">J</button></div></header>
        <div class="content-wrap">
          <section class="page-heading"><div><div class="eyebrow">SATURDAY, ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }).toUpperCase()}</div><h1>${activeView === 'Overview' ? 'Good morning, Jamie' : activeView}<span class="wave">${activeView === 'Overview' ? ' ✳' : ''}</span></h1><p>${activeView === 'Overview' ? 'Here’s what’s happening with your money.' : pageSubtitle(activeView)}</p></div><div class="heading-actions"><button class="button button-soft" id="import-button"><span>↑</span> Import</button><button class="button button-soft" id="export-json"><span>↓</span> Backup</button><button class="button button-soft" id="export-csv"><span>⇩</span> CSV</button><button class="button button-primary" id="add-transaction"><span class="plus-icon">＋</span> Add transaction</button></div></section>
          <section class="balance-row">
            <article class="balance-card"><div class="balance-card-top"><span>Total balance</span><button class="subtle-icon" title="Balance details">···</button></div><div class="balance-value">${money(total)}</div><div class="balance-change"><span class="change-arrow">↗</span><strong>${money(Math.abs(balanceChange))}</strong><span>${balanceChange >= 0 ? 'up' : 'down'} this month</span><span class="change-divider">·</span><span class="muted">across all accounts</span></div><div class="balance-wave"><svg viewBox="0 0 370 95" preserveAspectRatio="none" aria-hidden="true"><path d="M0 75 C35 68 45 83 77 63 S124 55 146 62 S188 74 219 47 S264 54 290 33 S333 42 370 8" fill="none" stroke="rgba(255,255,255,.32)" stroke-width="2"/><path d="M0 89 C35 82 45 93 77 77 S124 67 146 76 S188 86 219 62 S264 67 290 51 S333 56 370 31" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/></svg></div></article>
            <article class="stat-card"><div class="stat-top"><span>Income</span><span class="stat-icon income-icon">↙</span></div><strong>${money(monthlyIncome)}</strong><div class="stat-caption"><span class="tiny-trend positive">↗ 12.8%</span><span>vs last month</span></div><div class="mini-bars income-bars">${bars([22,32,28,45,38,53,42,63,51,70,58,78])}</div></article>
            <article class="stat-card"><div class="stat-top"><span>Expenses</span><span class="stat-icon expense-icon">↗</span></div><strong>${money(monthlySpend)}</strong><div class="stat-caption"><span class="tiny-trend negative">↘ 4.2%</span><span>vs last month</span></div><div class="mini-bars expense-bars">${bars([38,47,32,57,44,63,38,56,49,71,55,61])}</div></article>
          </section>
          <section class="accounts-section"><div class="section-heading"><div><h2>Your accounts</h2><p>All your money, in one place</p></div><button class="text-action" id="accounts-toggle">Manage accounts <span>→</span></button></div><div class="accounts-grid">${renderAccountCards(state.accounts)}</div></section>
          <section class="insights-grid">
            <article class="panel cashflow-panel"><div class="section-heading panel-heading"><div><h2>Cash flow</h2><p>Your income and spending over time</p></div><select class="select-control chart-select" id="chart-period" aria-label="Chart period"><option>Last 12 months</option><option>Last 6 months</option></select></div>${renderCashflowChart(state.transactions)}</article>
            <article class="panel budget-panel"><div class="section-heading panel-heading"><div><h2>Monthly budgets</h2><p>A little structure, a lot more freedom</p></div><button class="more-button" id="budget-options" aria-label="Budget options">···</button></div><div class="budget-list">${renderBudgets(state.budgets)}</div><button class="panel-link" id="view-budgets">View all budgets <span>→</span></button></article>
          </section>
          <section class="lower-grid">
            <article class="panel activity-panel"><div class="section-heading panel-heading activity-heading"><div><h2>${activeView === 'Transactions' ? 'All transactions' : 'Recent activity'}</h2><p>${period === 'This month' ? monthLabel() : period} · ${visible.length} transactions</p></div><button class="text-action" id="view-all">${showAll ? 'Show less' : 'View all'} <span>→</span></button></div><div class="filter-row"><label class="filter-search"><span>⌕</span><input id="transaction-search" placeholder="Search transactions" value="${escapeAttr(query)}" autocomplete="off"></label><select class="select-control" id="category-filter"><option>All categories</option>${categories.map(c => `<option ${selectedCategory === c ? 'selected' : ''}>${c}</option>`).join('')}</select><select class="select-control" id="period-filter"><option ${period === 'This month' ? 'selected' : ''}>This month</option><option ${period === 'Last month' ? 'selected' : ''}>Last month</option><option ${period === 'All time' ? 'selected' : ''}>All time</option></select></div><div id="transaction-list">${renderTransactions(showAll ? visible : visible.slice(0, 6), state.accounts)}</div></article>
            <article class="panel recurring-panel"><div class="section-heading panel-heading"><div><h2>Coming up</h2><p>Your recurring payments</p></div><button class="more-button" id="recurring-options" aria-label="Recurring payment options">···</button></div><div class="recurring-total"><div><span>Scheduled this month</span><strong>${money(monthlyRecurringTotal(state.recurring))}</strong></div><span class="calendar-mark">▦</span></div><div class="recurring-list">${renderRecurring(state.recurring)}</div><button class="panel-link" id="add-recurring">Manage recurring <span>→</span></button></article>
          </section>
          <footer class="page-footer"><span>Made for more mindful money days <span class="footer-heart">♥</span></span><span>Everything saved automatically <span class="saved-dot"></span></span></footer>
        </div>
      </main>
    </div>
    <dialog id="transaction-modal" class="modal"><form method="dialog" id="transaction-form"><div class="modal-head"><div><span class="modal-kicker">YOUR MONEY, YOUR WAY</span><h2>Add a transaction</h2><p>Keep track of where it all goes.</p></div><button class="modal-close" value="cancel" aria-label="Close">×</button></div><label class="form-label">Transaction name<input name="name" placeholder="e.g. Coffee with Alex" required maxlength="60" autofocus></label><div class="form-grid"><label class="form-label">Amount<div class="amount-input"><span>$</span><input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div></label><label class="form-label">Type<select name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></label></div><div class="form-grid"><label class="form-label">Category<select name="category">${categories.map(c => `<option>${c}</option>`).join('')}</select></label><label class="form-label">Account<select name="accountId">${state.accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select></label></div><label class="form-label">Date<input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required></label><div class="modal-actions"><button type="button" class="button button-soft" id="cancel-modal">Cancel</button><button class="button button-primary" type="submit">Save transaction <span>→</span></button></div></form></dialog>
    <dialog id="help-modal" class="modal help-modal"><div class="modal-head"><div><span class="modal-kicker">QUICK SHORTCUTS</span><h2>Move a little faster</h2><p>Handy keys for your money workspace.</p></div><button class="modal-close" id="close-help" aria-label="Close">×</button></div><div class="shortcut-row"><span>New transaction</span><kbd>N</kbd></div><div class="shortcut-row"><span>Search everything</span><kbd>⌘ K</kbd></div><div class="shortcut-row"><span>Show shortcuts</span><kbd>?</kbd></div></dialog>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
    <input id="import-file" type="file" accept="application/json,.json" hidden>
  `;
  bindEvents();
}
function navItem(label: string, icon: string) { return `<button class="nav-item ${activeView === label ? 'active' : ''}" data-view="${label}"><span class="nav-icon">${icon}</span>${label}${label === 'Budgets' ? '<span class="nav-count">4</span>' : ''}</button>`; }
function pageSubtitle(view: string) { return view === 'Budgets' ? 'Make room for the things that matter.' : view === 'Recurring' ? 'The regular stuff, all in one place.' : 'Every detail, thoughtfully organized.'; }
function bars(values: number[]) { return values.map(v => `<i style="height:${v}%"></i>`).join(''); }
function escapeAttr(value: string) { return value.replace(/[&"<>]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' }[c] ?? c)); }
function notify(message: string) { const toast = document.querySelector('#toast')!; toast.textContent = message; toast.classList.add('visible'); window.setTimeout(() => toast.classList.remove('visible'), 2600); }
function bindEvents() {
  document.querySelectorAll<HTMLElement>('[data-view]').forEach(button => button.addEventListener('click', () => { activeView = button.dataset.view ?? 'Overview'; if (activeView === 'Transactions') showAll = true; render(); }));
  document.querySelector<HTMLButtonElement>('#add-transaction')!.onclick = () => document.querySelector<HTMLDialogElement>('#transaction-modal')!.showModal();
  document.querySelector<HTMLButtonElement>('#cancel-modal')!.onclick = () => document.querySelector<HTMLDialogElement>('#transaction-modal')!.close();
  document.querySelector<HTMLButtonElement>('#theme-toggle')!.onclick = () => { toggleTheme(); notify(document.documentElement.dataset.theme === 'dark' ? 'Dark mode is on' : 'Light mode is on'); };
  document.querySelector<HTMLButtonElement>('#search-trigger')!.onclick = () => { const input = document.querySelector<HTMLInputElement>('#transaction-search')!; input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  document.querySelector<HTMLInputElement>('#transaction-search')!.oninput = event => { query = (event.target as HTMLInputElement).value; refreshTransactions(); };
  document.querySelector<HTMLSelectElement>('#category-filter')!.onchange = event => { selectedCategory = (event.target as HTMLSelectElement).value; render(); };
  document.querySelector<HTMLSelectElement>('#period-filter')!.onchange = event => { period = (event.target as HTMLSelectElement).value as Period; render(); };
  document.querySelector<HTMLButtonElement>('#view-all')!.onclick = () => { showAll = !showAll; render(); };
  document.querySelector<HTMLButtonElement>('#export-csv')!.onclick = () => { downloadCsv(state.transactions); notify('Your transaction CSV is ready.'); };
  document.querySelector<HTMLButtonElement>('#export-json')!.onclick = () => { exportData(state); notify('Your Pennywise backup is ready.'); };
  document.querySelector<HTMLButtonElement>('#import-button')!.onclick = () => document.querySelector<HTMLInputElement>('#import-file')!.click();
  document.querySelector<HTMLButtonElement>('#accounts-toggle')!.onclick = () => { document.querySelector('#add-account')!.dispatchEvent(new Event('click')); };
  document.querySelector<HTMLButtonElement>('#add-account')!.onclick = () => notify('Account linking is coming soon. Your accounts are ready to organize.');
  document.querySelector<HTMLButtonElement>('#view-budgets')!.onclick = () => { activeView = 'Budgets'; render(); };
  document.querySelector<HTMLButtonElement>('#add-recurring')!.onclick = () => { activeView = 'Recurring'; render(); };
  document.querySelector<HTMLButtonElement>('#recurring-options')!.onclick = () => notify(`You have ${state.recurring.length} scheduled payments.`);
  document.querySelector<HTMLButtonElement>('#budget-options')!.onclick = () => notify('Your monthly budget is looking good.');
  document.querySelector<HTMLButtonElement>('#close-help')!.onclick = () => document.querySelector<HTMLDialogElement>('#help-modal')!.close();
  document.querySelector<HTMLFormElement>('#transaction-form')!.onsubmit = event => { event.preventDefault(); const form = event.currentTarget as HTMLFormElement; const data = new FormData(form); const name = String(data.get('name')).trim(); const amount = Number(data.get('amount')); if (!name || !Number.isFinite(amount) || amount <= 0) return; const kind = data.get('kind') as TransactionKind; const category = String(data.get('category')); const accountId = String(data.get('accountId')); const account = state.accounts.find(a => a.id === accountId); const transaction: Transaction = { id: crypto.randomUUID(), name, merchant: name, category, date: String(data.get('date')), amount, kind, accountId, icon: kind === 'income' ? '↗' : categoryIconFor(category) }; state.transactions.unshift(transaction); if (account) account.balance += kind === 'income' ? amount : -amount; saveState(state); document.querySelector<HTMLDialogElement>('#transaction-modal')!.close(); showAll = false; render(); notify('Transaction added and saved.'); };
  document.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach(button => button.onclick = () => { const item = state.transactions.find(t => t.id === button.dataset.delete); if (!item) return; const account = state.accounts.find(a => a.id === item.accountId); if (account) account.balance += item.kind === 'income' ? -item.amount : item.amount; state.transactions = state.transactions.filter(t => t.id !== item.id); saveState(state); render(); notify('Transaction removed.'); });
  document.querySelector<HTMLInputElement>('#import-file')!.onchange = async event => { const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return; try { state = await importData(file); saveState(state); render(); notify('Backup imported successfully.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not import that file.'); } };
}
function categoryIconFor(category: string) { const icons: Record<string, string> = { Groceries: '🥑', Dining: '☕', Transport: '🚇', Shopping: '✳️', Bills: '⚡', Subscriptions: '♫', Income: '↗' }; return icons[category] ?? '◇'; }
function refreshTransactions() { const target = document.querySelector('#transaction-list'); if (target) target.innerHTML = renderTransactions(showAll ? transactionSet() : transactionSet().slice(0, 6), state.accounts); const count = document.querySelector('.activity-heading p'); if (count) count.textContent = `${period === 'This month' ? monthLabel() : period} · ${transactionSet().length} transactions`; document.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach(button => button.onclick = () => { const item = state.transactions.find(t => t.id === button.dataset.delete); if (item) { const account = state.accounts.find(a => a.id === item.accountId); if (account) account.balance += item.kind === 'income' ? -item.amount : item.amount; state.transactions = state.transactions.filter(t => t.id !== item.id); saveState(state); render(); notify('Transaction removed.'); } }); }
registerShortcuts({ add: () => document.querySelector<HTMLButtonElement>('#add-transaction')?.click(), search: () => document.querySelector<HTMLButtonElement>('#search-trigger')?.click(), help: () => document.querySelector<HTMLDialogElement>('#help-modal')?.showModal() });
initTheme();
render();
