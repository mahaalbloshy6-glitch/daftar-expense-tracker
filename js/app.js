'use strict';
/* Screens and interactions. */

const $ = (s, root = document) => root.querySelector(s);
const esc = Charts.esc;
const view = $('#view');

const ICONS = {
  overview: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  transactions: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
  analytics: '<path d="M5 20v-7M12 20V4M19 20v-10"/>',
  budgets: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l5.5 5.5"/>',
  recurring: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
  settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>',
  pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.5v13l10-6.5z"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M10 10v9"/>',
  check: '<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  alert: '<path d="M12 4.5 21 20H3zM12 10v4.5M12 17.2v.1"/>',
  up: '<path d="M5 17 10.5 11l3 3L19 8M14.5 8H19v4.5"/>', down: '<path d="m5 8 5.5 6 3-3 5.5 6M14.5 17H19v-4.5"/>',
  filter: '<path d="M4 6h16l-6 7.500V19l-4-2v-3.500z"/>',
  star: '<path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11"/>', calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 11h16M8 3.5V7M16 3.5V7"/>',
  cart: '<path d="M3 5h2.5l2 10h10l2-7H6.3"/><circle cx="9" cy="19" r="1.3"/><circle cx="16" cy="19" r="1.3"/>',
  cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.500 3v2.500M12.500 3v2.500"/>',
  car: '<path d="M4 16v-4l2-5.500h12l2 5.500v4zM4 12h16M6 16v2.500M18 16v2.500"/>',
  home: '<path d="M4 11.500 12 5l8 6.500M6 10v10h12V10M10 20v-5h4v5"/>',
  bolt: '<path d="M13 3 5 13.500h6L10.500 21 19 10.500h-6z"/>',
  bag: '<path d="M5.500 8h13l1 12h-15zM9 10.500V7a3 3 0 0 1 6 0v3.500"/>',
  heart: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10"/>',
  book: '<path d="M12 7c-2-1.500-5-2-8-2v13c3 0 6 .5 8 2 2-1.500 5-2 8-2V5c-3 0-6 .5-8 2zM12 7v13"/>',
  plane: '<path d="M20.500 3.500 3 10.500l6.500 3.500L13 20.500zM9.500 14l5-5"/>',
  tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.200"/>',
  wallet: '<path d="M4 7.500V18a1.500 1.500 0 0 0 1.500 1.500H20V8.500H5.500a1.500 1.500 0 0 1 0-4H18v4M16 14h.1"/>',
  case: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V5h6v3M4 13h16"/>',
  gift: '<path d="M4 9h16v4H4zM5.500 13v7h13v-7M12 9v11M12 9C9 9 7.500 7.500 8 6s3-1.500 4 3c1-4.500 3.500-4.500 4-3s-1 3-4 3z"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.tag}</svg>`;

/* ----- Formatting ----- */
const money = (n, whole) => new Intl.NumberFormat('en', {
  style: 'currency', currency: state.settings.currency, ...(whole && { maximumFractionDigits: 0, minimumFractionDigits: 0 }),
}).format(n).replace(/^-/, '−');
const signed = t => (t.type === 'income' ? '+' : '−') + money(t.amount);
const fmtDate = (s, o) => toDate(s).toLocaleDateString('en-GB', o);
const monthName = s => fmtDate(s, { month: 'long', year: 'numeric' });
const shortDate = s => fmtDate(s, { day: 'numeric', month: 'short' });
const dayTitle = s => {
  const d = daysBetween(s, today());
  return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long', ...(s.slice(0, 4) !== today().slice(0, 4) && { year: 'numeric' }) });
};
const pct = (now, before) => Math.round((now - before) / before * 100);
const plural = (n, w) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;
const nameOf = t => t.desc || category(t.category).name;

/* ----- Screen state (not saved) ----- */
const PAGES = { overview: 'Overview', transactions: 'Transactions', analytics: 'Analytics', budgets: 'Budgets', recurring: 'Recurring', settings: 'Settings' };
const blankFilters = () => ({ q: '', type: '', cat: '', account: '', from: '', to: '', limit: 60 });
const ui = { month: monthStart(today()), range: 'month', filters: blankFilters(), editing: null };
const page = () => PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';

/* ----- Shared pieces ----- */
const addButton = (label = 'Add transaction', action = 'new-entry') => `<button class="btn primary" data-action="${action}">${icon('plus')}${label}</button>`;
const pageHead = (title, controls = '') => `<header class="page-head"><h1>${title}</h1>
  <div class="page-controls ${/stepper|segmented/.test(controls) ? 'wide' : ''}">${controls}</div>
  ${title === 'Settings' ? '' : `<a class="icon-btn mobile-only" href="#settings" aria-label="Settings">${icon('settings')}</a>`}</header>
  ${state.sample ? `<div class="banner"><span>You’re looking at made-up sample data.</span><button class="link" data-action="start-fresh">Clear it and start my own</button></div>` : ''}`;
const monthStepper = () => `<div class="stepper">
  <button class="icon-btn" data-action="month" data-step="-1" aria-label="Previous month">${icon('left')}</button>
  <span aria-live="polite">${monthName(ui.month)}</span>
  <button class="icon-btn" data-action="month" data-step="1" aria-label="Next month" ${ui.month >= monthStart(today()) ? 'disabled' : ''}>${icon('right')}</button></div>`;
const chartCard = (id, title, span, extra = '') => `<section class="card ${span}"><div class="card-head"><h2>${title}</h2>${extra}
  <button class="icon-btn" data-action="toggle-table" aria-pressed="false" aria-label="Show ${esc(title.toLowerCase())} as a table" title="Show as table">${icon('table')}</button></div><div id="${id}"></div></section>`;
const empty = (text, button = '') => `<div class="empty"><p>${text}</p>${button}</div>`;

function txRow(t) {
  const c = category(t.category);
  return `<div class="row"><button class="row-main" data-action="edit-entry" data-id="${t.id}">
    <span class="cat-icon ${t.type === 'income' ? 'in' : ''}">${icon(c.icon)}</span>
    <span class="row-text"><b><bdi>${esc(nameOf(t))}</bdi></b><small>${esc(c.name)} · ${t.account}${t.note ? ` · <bdi>${esc(t.note)}</bdi>` : ''}</small></span>
    <span class="row-amt ${t.type === 'income' ? 'in' : ''}">${signed(t)}</span></button>
    <button class="icon-btn row-delete" data-action="delete-tx" data-id="${t.id}" aria-label="Delete ${esc(nameOf(t))}">${icon('trash')}</button></div>`;
}

function byCategory(list) {
  const totals = {};
  for (const t of list) totals[t.category] = round((totals[t.category] || 0) + t.amount);
  return Object.entries(totals).map(([id, total]) => ({ c: category(id), total })).sort((a, b) => b.total - a.total);
}
function rankList(rows, total, from, to) {
  const max = rows[0]?.total || 1;
  return `<div class="rank">${rows.map(r => `<button class="rank-row" data-action="show-category" data-id="${r.c.id}" data-from="${from}" data-to="${to}">
    <span class="rank-name">${icon(r.c.icon)}<bdi>${esc(r.c.name)}</bdi></span>
    <span class="rank-val">${money(r.total, true)}<small>${Math.round(r.total / total * 100)}%</small></span>
    <span class="rank-bar"><i style="width:${r.total / max * 100}%"></i></span></button>`).join('')}</div>`;
}
function dailySpend(from, to) {
  const totals = {};
  for (const t of between(from, to, 'expense')) totals[t.date] = round((totals[t.date] || 0) + t.amount);
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push({ date: d, total: totals[d] || 0 });
  return days;
}
function mountCashFlow(id, endMonth, count) {
  const months = Array.from({ length: count }, (_, i) => addMonths(endMonth, i - count + 1));
  const total = type => months.map(m => sum(between(m, monthEnd(m), type)));
  Charts.mount($('#' + id), {
    kind: 'columns', label: 'Money in and out by month', axis: 'Month', format: n => money(n),
    labels: months.map(m => fmtDate(m, { month: 'short' })), titles: months.map(monthName),
    series: [{ name: 'Money in', color: 'var(--money-in)', values: total('income') }, { name: 'Money out', color: 'var(--money-out)', values: total('expense') }],
    onPick: i => showTransactions({ from: months[i], to: monthEnd(months[i]) }),
  });
}
function budgetStatus(spent, limit) {
  const used = spent / limit;
  if (used > 1) return { cls: 'over', icon: 'alert', text: 'Over budget', fill: 'var(--bad)' };
  if (used >= .85) return { cls: 'near', icon: 'alert', text: 'Close to limit', fill: 'var(--warn)' };
  return { cls: '', icon: 'check', text: 'On track', fill: 'var(--accent)' };
}
const meter = (spent, limit, label) => `<div class="meter" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(spent / limit * 100))}" style="--fill:${budgetStatus(spent, limit).fill}"><i style="width:${Math.min(100, spent / limit * 100)}%"></i></div>`;
const budgetRows = month => Object.entries(state.budgets).map(([id, limit]) => ({
  c: category(id), limit, spent: sum(between(month, monthEnd(month), 'expense').filter(t => t.category === id)),
})).sort((a, b) => b.spent / b.limit - a.spent / a.limit);

/* ----- Screens ----- */
const screens = {
  welcome() {
    view.innerHTML = `<div class="welcome"><h1>Know where your money goes.</h1>
      <p>Record what you spend and earn, set monthly limits, and see the patterns. Everything stays in this browser.</p>
      <div class="welcome-actions">${addButton('Add my first transaction')}<button class="btn ghost" data-action="load-sample">Explore with sample data</button></div>
      <p class="welcome-restore">Moving from another device? <button class="link" data-action="restore">Restore a backup</button></p>
      <label class="field"><span>Currency</span>${currencySelect()}</label></div>`;
  },

  overview() {
    const m = ui.month, end = monthEnd(m), now = today(), current = m === monthStart(now);
    const list = between(m, end);
    const earned = sum(list.filter(t => t.type === 'income')), spentList = list.filter(t => t.type === 'expense'), spent = sum(spentList);
    const left = round(earned - spent);
    const [cur, num] = splitMoney(left);

    const cut = current ? addMonths(now, -1) : monthEnd(addMonths(m, -1));
    const before = sum(between(addMonths(m, -1), cut, 'expense'));
    const soFar = current ? sum(between(m, now, 'expense')) : spent;
    const diff = round(soFar - before);
    const note = !before ? '' : `<p class="hero-note">${diff === 0 ? 'Spending matches' : `<b>${money(Math.abs(diff), true)} ${diff > 0 ? 'more' : 'less'}</b> spent than`} ${current ? 'by this point last month' : 'the month before'}.</p>`;

    const cats = byCategory(spentList);
    const recent = [...list].sort(newestFirst).slice(0, 6);
    const budgets = budgetRows(m).slice(0, 4);
    const upcoming = state.rules.filter(r => !r.paused).sort((a, b) => a.next < b.next ? -1 : 1).slice(0, 4);
    const barTotal = Math.max(earned, spent) || 1;

    view.innerHTML = pageHead('Overview', monthStepper() + addButton()) + `<div class="grid">
      <section class="card hero span-12">
        <div><p class="hero-label">${left < 0 ? 'Overspent' : current ? 'Left this month' : 'Left over'}</p>
          <p class="hero-number"><small>${cur}</small>${num}</p>
          <div class="split" aria-hidden="true">${spent ? `<i style="flex:${spent / barTotal};background:var(--money-out)"></i>` : ''}${left > 0 ? `<i style="flex:${left / barTotal};background:var(--money-in)"></i>` : ''}${!earned && !spent ? '<i style="flex:1;background:var(--sunken)"></i>' : ''}</div>
          <dl class="kv"><div><dt>Money in</dt><dd>${money(earned)}</dd></div>
            <div><i class="key" style="background:var(--money-out)"></i><dt>Money out</dt><dd>${money(spent)}</dd></div>
            ${earned > 0 && left > 0 ? `<div><i class="key" style="background:var(--money-in)"></i><dt>Kept</dt><dd>${Math.round(left / earned * 100)}%</dd></div>` : ''}</dl>${note}</div>
        <div><div class="card-head"><h2>Spending day by day</h2><button class="icon-btn" data-action="toggle-table" aria-pressed="false" aria-label="Show daily spending as a table" title="Show as table">${icon('table')}</button></div><div id="chartDaily"></div></div>
      </section>
      ${chartCard('chartFlow', 'Money in and out', 'span-7')}
      <section class="card span-5"><div class="card-head"><h2>Where it went</h2>${cats.length ? '<a class="link" href="#analytics">Analytics</a>' : ''}</div>
        ${cats.length ? rankList(cats.slice(0, 5), spent, m, end) : empty('No spending recorded this month.')}</section>
      <section class="card span-7"><div class="card-head"><h2>Recent transactions</h2>${recent.length ? `<button class="link" data-action="show-month">See all</button>` : ''}</div>
        ${recent.length ? recent.map(t => txRow(t).replace('<small>', `<small>${shortDate(t.date)} · `)).join('') : empty('Nothing recorded this month.', addButton())}</section>
      <div class="stack span-5">
        <section class="card"><div class="card-head"><h2>Budgets</h2><a class="link" href="#budgets">${budgets.length ? 'Manage' : 'Set one'}</a></div>
          ${budgets.length ? budgets.map(b => `<div class="mini-budget"><div><bdi>${esc(b.c.name)}</bdi>${statusTag(b)}</div>${meter(b.spent, b.limit, b.c.name)}</div>`).join('') : '<p class="muted">Set a monthly limit for a category to watch it here.</p>'}</section>
        <section class="card"><div class="card-head"><h2>Coming up</h2><a class="link" href="#recurring">Recurring</a></div>
          ${upcoming.length ? `<dl class="kv">${upcoming.map(r => `<div><dt><bdi>${esc(nameOf(r))}</bdi> · ${shortDate(r.next)}</dt><dd>${signed(r)}</dd></div>`).join('')}</dl>` : '<p class="muted">Rent, subscriptions and salary can be recorded for you automatically.</p>'}</section>
      </div></div>`;

    const days = dailySpend(m, end);
    Charts.mount($('#chartDaily'), {
      kind: 'columns', label: 'Spending by day', height: 220, format: n => money(n),
      labels: days.map(d => String(+d.date.slice(8))), titles: days.map(d => fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })),
      series: [{ name: 'Spent', color: 'var(--money-out)', values: days.map(d => d.date > now && !d.total ? null : d.total) }],
      onPick: i => showTransactions({ from: days[i].date, to: days[i].date }),
    });
    mountCashFlow('chartFlow', m, 6);
  },

  transactions() {
    const f = ui.filters;
    const option = (v, label, sel) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(label)}</option>`;
    view.innerHTML = pageHead('Transactions', `<button class="btn ghost" data-action="export-csv">Export CSV</button>${addButton()}`) + `<section class="card">
      <form class="filters ${ui.filtersOpen ? 'open' : ''}" id="filters">
        <label class="search"><span>Search</span><input type="search" name="q" value="${esc(f.q)}" placeholder="Search transactions" dir="auto" enterkeyhint="search"></label>
        <button type="button" class="btn ghost mobile-only" data-action="toggle-filters" aria-expanded="${!!ui.filtersOpen}">${icon('filter')}<span id="filterCount"></span></button>
        <label><span>Type</span><select name="type">${option('', 'All', f.type)}${option('expense', 'Expenses', f.type)}${option('income', 'Income', f.type)}</select></label>
        <label><span>Category</span><select name="cat">${option('', 'All', f.cat)}${state.categories.map(c => option(c.id, c.name, f.cat)).join('')}</select></label>
        <label><span>Account</span><select name="account">${option('', 'All', f.account)}${ACCOUNTS.map(a => option(a, a, f.account)).join('')}</select></label>
        <label><span>From</span><input type="date" name="from" value="${f.from}"></label>
        <label><span>To</span><input type="date" name="to" value="${f.to}"></label>
      </form><div id="txList"></div></section>`;
    renderTxList();
  },

  analytics() {
    const p = periodFor(ui.range);
    const now = between(p.from, p.to), prev = between(p.prevFrom, p.prevTo);
    const exp = now.filter(t => t.type === 'expense'), prevExp = prev.filter(t => t.type === 'expense');
    const spent = sum(exp), prevSpent = sum(prevExp), earned = sum(now.filter(t => t.type === 'income')), prevEarned = sum(prev.filter(t => t.type === 'income'));
    const days = daysBetween(p.from, p.to) + 1;
    const cats = byCategory(exp), prevCats = Object.fromEntries(byCategory(prevExp).map(x => [x.c.id, x.total]));
    const delta = (a, b, upIsGood) => {
      if (!b) return 'Nothing earlier to compare';
      const d = pct(a, b);
      return d === 0 ? `Same as ${p.prevLabel}` : `<b class="${(d > 0) === upIsGood ? 'good' : 'bad'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}%</b> vs ${p.prevLabel}`;
    };
    const payees = {};
    for (const t of exp) { const k = nameOf(t); (payees[k] ||= { n: 0, total: 0 }).n++; payees[k].total = round(payees[k].total + t.amount); }
    const topPayees = Object.entries(payees).sort((a, b) => b[1].total - a[1].total).slice(0, 7);

    const ranges = [['month', 'This month'], ['last', 'Last month'], ['3', '3 months'], ['6', '6 months'], ['12', '12 months'], ['year', 'This year']];
    view.innerHTML = pageHead('Analytics', `<div class="segmented" role="radiogroup" aria-label="Period">${ranges.map(([v, l]) => `<label><input type="radio" name="range" value="${v}" ${v === ui.range ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`) +
      (!now.length ? `<section class="card">${empty(`Nothing recorded from ${shortDate(p.from)} to ${shortDate(p.to)}. Pick another period or add a transaction.`, addButton())}</section>` : `<div class="grid">
      <section class="card stats span-12">
        <div><p>Money out</p><strong>${money(spent, true)}</strong><small>${delta(spent, prevSpent, false)}</small></div>
        <div><p>Money in</p><strong>${money(earned, true)}</strong><small>${delta(earned, prevEarned, true)}</small></div>
        <div><p>Average per day</p><strong>${money(spent / days, true)}</strong><small>over ${plural(days, 'day')}</small></div>
        <div><p>Savings rate</p><strong>${earned ? `${Math.round((earned - spent) / earned * 100)}%`.replace('-', '−') : '–'}</strong><small>${earned ? `${money(round(earned - spent), true)} ${earned >= spent ? 'kept' : 'short'}` : 'No income recorded'}</small></div>
      </section>
      ${chartCard('chartPace', 'Spending pace', 'span-8')}
      <section class="card span-4"><div class="card-head"><h2>Worth noticing</h2></div><ul class="insights">${insights(p, exp, spent, cats, prevCats, days).map(([i, t]) => `<li>${icon(i)}<span>${t}</span></li>`).join('')}</ul></section>
      <section class="card span-6"><div class="card-head"><h2>By category</h2></div>${cats.length ? rankList(cats, spent, p.from, p.to) : empty('No spending in this period.')}</section>
      <div class="stack span-6">
        ${chartCard('chartWeekday', 'Average spend by weekday', '')}
        <section class="card"><div class="card-head"><h2>Where you spend most</h2></div>${topPayees.length ? `<dl class="kv">${topPayees.map(([n, x]) => `<div><dt><bdi>${esc(n)}</bdi> · ${plural(x.n, 'time')}</dt><dd>${money(x.total, true)}</dd></div>`).join('')}</dl>` : empty('No spending in this period.')}</section>
      </div>
      ${chartCard('chartFlow', 'Money in and out', 'span-12')}</div>`);
    if (!now.length) return;

    const run = list => { let t = 0; return list.map(d => (t = round(t + d.total))); };
    const cur = dailySpend(p.from, p.to), old = dailySpend(p.prevFrom, p.prevTo);
    const n = Math.max(cur.length, old.length), curRun = run(cur), oldRun = run(old);
    const at = i => addDays(p.from, i);
    Charts.mount($('#chartPace'), {
      kind: 'line', label: 'Total spent so far, compared with the period before', height: 260, axis: 'Day', format: v => money(v),
      labels: Array.from({ length: n }, (_, i) => n > 31 ? shortDate(at(i)) : String(i + 1)),
      titles: Array.from({ length: n }, (_, i) => n > 31 ? shortDate(at(i)) : `Day ${i + 1}`),
      series: [{ name: 'This period', color: 'var(--money-out)', values: Array.from({ length: n }, (_, i) => curRun[i] ?? null), area: true },
        ...(prevSpent ? [{ name: p.prevLabel[0].toUpperCase() + p.prevLabel.slice(1), color: 'var(--compare)', values: Array.from({ length: n }, (_, i) => oldRun[i] ?? null) }] : [])],
    });
    const week = Array.from({ length: 7 }, () => ({ t: 0, n: 0 }));
    for (const d of cur) { const w = week[toDate(d.date).getDay()]; w.t += d.total; w.n++; }
    Charts.mount($('#chartWeekday'), {
      kind: 'columns', label: 'Average spend by weekday', axis: 'Weekday', height: 200, format: v => money(v),
      labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], titles: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      series: [{ name: 'Average', color: 'var(--money-out)', values: week.map(w => w.n ? round(w.t / w.n) : 0) }],
    });
    mountCashFlow('chartFlow', monthStart(p.to), Math.max(6, p.months));
  },

  budgets() {
    const rows = budgetRows(ui.month), current = ui.month === monthStart(today());
    const limit = round(rows.reduce((t, r) => t + r.limit, 0)), spent = round(rows.reduce((t, r) => t + r.spent, 0));
    const daysLeft = daysInMonth(today()) - +today().slice(8) + 1;
    view.innerHTML = pageHead('Budgets', monthStepper() + addButton('Set a budget', 'new-budget')) + (!rows.length
      ? `<section class="card">${empty('No budgets yet. Choose a category and the most you want to spend on it each month.', addButton('Set a budget', 'new-budget'))}</section>`
      : `<section class="card" style="margin-bottom:20px"><div class="budget-top"><h2>All budgets</h2>${statusTag({ spent, limit })}</div>${meter(spent, limit, 'All budgets')}
          <div class="budget-nums"><span><b>${money(spent)}</b> of ${money(limit)}</span><span>${spent > limit ? `${money(round(spent - limit))} over` : `${money(round(limit - spent))} left${current ? `, about ${money((limit - spent) / daysLeft, true)} a day` : ''}`}</span></div></section>
        <div class="budget-grid">${rows.map(b => `<button class="card budget" data-action="edit-budget" data-id="${b.c.id}">
          <span class="budget-top"><span class="cat-icon">${icon(b.c.icon)}</span><bdi>${esc(b.c.name)}</bdi>${statusTag(b)}</span>${meter(b.spent, b.limit, b.c.name)}
          <span class="budget-nums"><span><b>${money(b.spent)}</b> of ${money(b.limit)}</span><span>${b.spent > b.limit ? `${money(round(b.spent - b.limit), true)} over` : `${money(round(b.limit - b.spent), true)} left`}</span></span></button>`).join('')}</div>`);
  },

  recurring() {
    const monthly = type => round(state.rules.filter(r => r.type === type && !r.paused).reduce((t, r) => t + r.amount * { weekly: 52 / 12, monthly: 1, yearly: 1 / 12 }[r.freq], 0));
    const freq = { weekly: 'Every week', monthly: 'Every month', yearly: 'Every year' };
    const rules = [...state.rules].sort((a, b) => a.paused - b.paused || (a.next < b.next ? -1 : 1));
    view.innerHTML = pageHead('Recurring', addButton('Add recurring', 'new-rule')) + `<section class="card">${!rules.length
      ? empty('Add rent, subscriptions or your salary once, and they’ll be recorded on their due dates.', addButton('Add recurring', 'new-rule'))
      : `<div class="filter-summary" style="margin-top:0"><span>Going out <b>${money(monthly('expense'))}</b> a month</span><span>Coming in <b>${money(monthly('income'))}</b> a month</span></div>
        ${rules.map(r => `<div class="row"><button class="row-main" data-action="edit-rule" data-id="${r.id}">
          <span class="cat-icon ${r.type === 'income' ? 'in' : ''}">${icon(category(r.category).icon)}</span>
          <span class="row-text"><b><bdi>${esc(nameOf(r))}</bdi></b><small>${freq[r.freq]} · ${r.paused ? 'Paused' : `Next ${fmtDate(r.next, { day: 'numeric', month: 'short', year: 'numeric' })}`}</small></span>
          <span class="row-amt ${r.type === 'income' ? 'in' : ''}">${signed(r)}</span></button>
          <button class="icon-btn" data-action="pause-rule" data-id="${r.id}" aria-label="${r.paused ? 'Resume' : 'Pause'} ${esc(nameOf(r))}" title="${r.paused ? 'Resume' : 'Pause'}">${icon(r.paused ? 'play' : 'pause')}</button></div>`).join('')}`}</section>`;
  },

  settings() {
    const s = state.settings;
    const custom = state.categories.filter(c => c.custom);
    view.innerHTML = pageHead('Settings') + `<div class="grid"><section class="card span-7"><div class="card-head"><h2>Preferences</h2></div>
        <div class="setting"><div><b>Currency</b><p>Changes how amounts are shown. It doesn’t convert them.</p></div>${currencySelect()}</div>
        <div class="setting"><div><b>Appearance</b></div><div class="segmented" role="radiogroup" aria-label="Appearance">${[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<label><input type="radio" name="theme" value="${v}" ${s.theme === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
      </section>
      <section class="card span-5"><div class="card-head"><h2>Your categories</h2></div><p class="muted">Add your own alongside the built-in ones.</p>
        <div class="tag-list">${custom.map(c => `<span class="tag">${icon('tag')}<bdi>${esc(c.name)}</bdi><button class="icon-btn" data-action="delete-category" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">${icon('close')}</button></span>`).join('')}</div>
        <form class="inline-form" id="categoryForm"><input name="name" maxlength="30" placeholder="e.g. Pets" aria-label="Category name" dir="auto" autocomplete="off"><select name="type" aria-label="Category type"><option value="expense">Expense</option><option value="income">Income</option></select><button class="btn ghost">Add</button></form></section>
      <section class="card span-12"><div class="card-head"><h2>Your data</h2></div>
        <div class="setting"><div><b>Backup</b><p>Clearing your browser data erases your records, so save a copy now and then. Restoring replaces what’s here.</p></div><div class="setting-actions"><button class="btn primary" data-action="backup">Download backup</button><button class="btn ghost" data-action="restore">Restore</button></div></div>
        <div class="setting"><div><b>Spreadsheet</b><p>Import a CSV with Date and Amount columns. Type, Description, Category, Account and Note are optional.</p></div><div class="setting-actions"><button class="btn ghost" data-action="export-all">Export CSV</button><button class="btn ghost" data-action="import-csv">Import CSV</button></div></div>
        <div class="setting"><div><b>Erase everything</b><p>Deletes all transactions, budgets, recurring payments and categories.</p></div><button class="btn danger-ghost" data-action="erase">Erase all data</button></div>
      </section></div>`;
  },
};

const newestFirst = (a, b) => a.date === b.date ? state.transactions.indexOf(b) - state.transactions.indexOf(a) : a.date < b.date ? 1 : -1;
const statusTag = b => { const s = budgetStatus(b.spent, b.limit); return `<span class="status ${s.cls}">${icon(s.icon)}${s.text}</span>`; };
const currencySelect = () => `<select data-setting="currency" aria-label="Currency">${Object.entries(CURRENCIES).map(([k, n]) => `<option value="${k}" ${k === state.settings.currency ? 'selected' : ''}>${k} · ${n}</option>`).join('')}</select>`;
function splitMoney(n) {
  const parts = new Intl.NumberFormat('en', { style: 'currency', currency: state.settings.currency }).formatToParts(Math.abs(n));
  const cur = parts.find(p => p.type === 'currency').value;
  return [cur, (n < 0 ? '−' : '') + parts.filter(p => !['currency', 'literal'].includes(p.type)).map(p => p.value).join('')];
}

function periodFor(key) {
  const t = today();
  if (key === 'last') {
    const from = addMonths(monthStart(t), -1), prevFrom = addMonths(from, -1);
    return { from, to: monthEnd(from), prevFrom, prevTo: monthEnd(prevFrom), months: 1, prevLabel: 'the month before' };
  }
  const months = key === 'month' ? 1 : key === 'year' ? +t.slice(5, 7) : +key;
  const shift = key === 'year' ? 12 : months;
  const from = addMonths(monthStart(t), 1 - months);
  return { from, to: t, prevFrom: addMonths(from, -shift), prevTo: addMonths(t, -shift), months,
    prevLabel: key === 'month' ? 'same days last month' : key === 'year' ? 'same time last year' : `previous ${months} months` };
}

function insights(p, exp, spent, cats, prevCats, days) {
  const out = [];
  if (ui.range === 'month' && spent && p.to < monthEnd(p.to)) {
    const rest = sum(between(addDays(p.prevTo, 1), monthEnd(p.prevTo), 'expense').filter(t => t.date > p.prevTo));
    if (rest) out.push(['calendar', `If the rest of the month goes like last month, you’ll spend about <b>${money(spent + rest, true)}</b>.`]);
  }
  const moves = cats.filter(x => prevCats[x.c.id]).map(x => ({ ...x, d: round(x.total - prevCats[x.c.id]) })).sort((a, b) => b.d - a.d);
  const gone = Object.entries(prevCats).filter(([id]) => !cats.some(x => x.c.id === id)).map(([id, v]) => ({ c: category(id), d: -v }));
  const up = moves[0], down = [...moves, ...gone].sort((a, b) => a.d - b.d)[0];
  if (up?.d > 0) out.push(['up', `<b><bdi>${esc(up.c.name)}</bdi></b> rose the most, up ${money(up.d, true)} from the ${p.prevLabel.replace(/^the /, '')}.`]);
  if (down?.d < 0) out.push(['down', `<b><bdi>${esc(down.c.name)}</bdi></b> fell the most, down ${money(-down.d, true)}.`]);
  const big = [...exp].sort((a, b) => b.amount - a.amount)[0];
  if (big) out.push(['star', `Largest expense: <b><bdi>${esc(nameOf(big))}</bdi></b>, ${money(big.amount, true)} on ${shortDate(big.date)}.`]);
  const quiet = days - new Set(exp.map(t => t.date)).size;
  out.push(['check', quiet ? `You spent nothing on <b>${plural(quiet, 'day')}</b> out of ${days}.` : 'You spent something every day.']);
  return out.slice(0, 5);
}

/* ----- Transaction list and filters ----- */
function filtered() {
  const f = ui.filters, q = f.q.trim().toLowerCase();
  return state.transactions.filter(t =>
    (!f.type || t.type === f.type) && (!f.cat || t.category === f.cat) && (!f.account || t.account === f.account) &&
    (!f.from || t.date >= f.from) && (!f.to || t.date <= f.to) &&
    (!q || `${t.desc} ${t.note} ${category(t.category).name} ${t.amount}`.toLowerCase().includes(q)));
}
function renderTxList() {
  const f = ui.filters, all = filtered();
  const order = new Map(state.transactions.map((t, i) => [t, i]));
  all.sort((a, b) => a.date === b.date ? order.get(b) - order.get(a) : a.date < b.date ? 1 : -1);
  const active = Object.entries(f).some(([k, v]) => k !== 'limit' && v);
  const total = type => sum(all.filter(t => t.type === type));
  const set = ['type', 'cat', 'account', 'from', 'to'].filter(k => f[k]).length;
  $('#filterCount').textContent = set ? `Filters (${set})` : 'Filters';
  let html = `<div class="filter-summary" aria-live="polite"><b>${plural(all.length, 'transaction')}</b><span>In <b>${money(total('income'))}</b></span><span>Out <b>${money(total('expense'))}</b></span>${active ? '<button class="link" data-action="clear-filters">Clear filters</button>' : ''}</div>`;
  if (!all.length) html += active ? empty('No transactions match these filters.') : empty('No transactions yet.', addButton());
  let day = '';
  for (const t of all.slice(0, f.limit)) {
    if (t.date !== day) {
      day = t.date;
      const out = sum(all.filter(x => x.date === day && x.type === 'expense'));
      html += `<div class="day-head"><span>${dayTitle(day)}</span><span>${out ? `${money(out)} out` : ''}</span></div>`;
    }
    html += txRow(t);
  }
  if (all.length > f.limit) html += `<div class="more"><button class="btn ghost" data-action="more">Show more</button></div>`;
  $('#txList').innerHTML = html;
}
function showTransactions(filters) {
  ui.filters = { ...blankFilters(), ...filters };
  if (page() === 'transactions') render(); else location.hash = 'transactions';
}

/* ----- Render ----- */
function applyTheme() {
  const t = state.settings.theme;
  const theme = t === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.theme = theme;
  $('meta[name=theme-color]').content = theme === 'dark' ? '#0c1210' : '#f2f5f4';
}
function render() {
  Charts.reset();
  const p = page();
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, l]) => `<a href="#${k}" ${k === p ? 'aria-current="page"' : ''}>${icon(k)}<span>${l}</span></a>`).join('');
  document.title = `${PAGES[p]} – Daftar`;
  const welcome = !state.started && p === 'overview';
  $('#fab').hidden = welcome || !['overview', 'transactions', 'analytics'].includes(p);
  (welcome ? screens.welcome : screens[p])();
  /* Keep the chosen period in view where the row of periods scrolls sideways. */
  const picked = $('.page-controls input:checked'), strip = picked?.closest('.segmented');
  if (strip) strip.scrollLeft = picked.parentElement.offsetLeft - (strip.clientWidth - picked.parentElement.offsetWidth) / 2;
}
/* Save, then redraw. `undo` is a snapshot taken before the change. */
function commit(message, undo) {
  const ok = saveState();
  render();
  if (!ok) toast('Your browser wouldn’t save this change. Download a backup from Settings.');
  else if (message) toast(message, undo);
  else $('#toast').hidden = true; /* an older Undo would also revert this change */
}
const snapshot = () => JSON.stringify(state);

let toastTimer;
function toast(message, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(message)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) $('button', el).onclick = () => { state = JSON.parse(undo); el.hidden = true; applyTheme(); commit(); };
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 8000 : 4000);
}
function confirmThen(title, text, button, run) {
  $('#confirmTitle').textContent = title;
  $('#confirmText').textContent = text;
  const ok = $('#confirmOk');
  ok.textContent = button;
  ok.onclick = () => { $('#confirmDialog').close(); run(); };
  $('#confirmDialog').showModal();
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ----- Add / edit dialog ----- */
const entryForm = $('#entryForm'), budgetForm = $('#budgetForm');

function fillChips(type, selected) {
  const cats = state.categories.filter(c => c.type === type);
  const pick = cats.some(c => c.id === selected) ? selected : cats[0].id;
  $('#categoryChips').innerHTML = cats.map(c => `<label><input type="radio" name="category" value="${c.id}" ${c.id === pick ? 'checked' : ''}><span>${icon(c.icon)}<bdi>${esc(c.name)}</bdi></span></label>`).join('');
}
/* mode: 'tx' for a transaction, 'rule' for a recurring payment */
function openEntry(mode, item) {
  ui.editing = { mode, id: item?.id };
  const f = entryForm.elements, rule = mode === 'rule';
  entryForm.reset();
  $('#entryError').textContent = '';
  f.account.innerHTML = ACCOUNTS.map(a => `<option>${a}</option>`).join('');
  $('#payees').innerHTML = [...new Set(state.transactions.map(t => t.desc).filter(Boolean))].slice(-150).map(d => `<option value="${esc(d)}">`).join('');
  $('#amountCurrency').textContent = splitMoney(0)[0];
  f.type.value = item?.type || 'expense';
  fillChips(f.type.value, item?.category);
  f.amount.value = item?.amount ?? '';
  f.desc.value = item?.desc || '';
  f.note.value = item?.note || '';
  f.account.value = item?.account || ACCOUNTS[1];
  f.date.value = item ? item.date || item.next : today();
  f.freq.options[0].hidden = f.freq.options[0].disabled = rule;
  f.freq.value = rule ? item?.freq || 'monthly' : '';
  $('#repeatField').hidden = !rule && !!item;
  $('#dateLabel').textContent = rule ? 'Next date' : 'Date';
  const noun = rule ? 'recurring payment' : 'transaction';
  $('#entryTitle').textContent = `${item ? 'Edit' : 'Add'} ${noun}`;
  $('#entrySubmit').textContent = item ? 'Save changes' : `Add ${noun}`;
  $('#entryDelete').hidden = !item;
  $('#entryDialog').showModal();
  f.amount.focus();
}

entryForm.addEventListener('submit', e => {
  e.preventDefault();
  const f = entryForm.elements, { mode, id } = ui.editing;
  const amount = parseAmount(f.amount.value);
  const fail = (msg, field) => { $('#entryError').textContent = msg; field.focus(); };
  if (!amount) return fail('Enter an amount greater than zero, such as 45.50.', f.amount);
  if (!isDate(f.date.value) || f.date.value < '2000-01-01') return fail('Choose a date from 2000 onwards.', f.date);
  const undo = snapshot();
  const data = { type: f.type.value, amount, desc: f.desc.value.trim(), note: f.note.value.trim(), category: f.category.value, account: f.account.value };
  const date = f.date.value, freq = f.freq.value;
  let message;
  if (id) {
    const item = (mode === 'rule' ? state.rules : state.transactions).find(x => x.id === id);
    if (item) Object.assign(item, data, mode === 'rule' ? { freq, next: date, ...(item.next !== date && { day: +date.slice(8) }) } : { date });
    message = 'Changes saved';
  } else if (freq) {
    state.rules.push({ id: uid(), ...data, freq, next: date, day: +date.slice(8), paused: false });
    message = 'Recurring payment added';
  } else {
    state.transactions.push({ id: uid(), ...data, date });
    message = `${data.type === 'income' ? 'Income' : 'Expense'} added`;
    if (page() === 'overview') ui.month = date > monthEnd(today()) ? ui.month : monthStart(date);
  }
  if (freq) {
    const n = postDueRules();
    if (n) message += ` and ${plural(n, 'due transaction')} recorded`;
  }
  state.started = true;
  /* Ask the browser not to clear these records when it runs low on space. */
  navigator.storage?.persist?.().catch(() => {});
  $('#entryDialog').close();
  commit(message, undo);
});

function openBudget(id) {
  const f = budgetForm.elements;
  const cats = state.categories.filter(c => c.type === 'expense');
  budgetForm.reset();
  $('#budgetError').textContent = '';
  f.category.innerHTML = cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  f.category.value = id || cats.find(c => !state.budgets[c.id])?.id || cats[0].id;
  f.category.disabled = !!id;
  $('#budgetTitle').textContent = id ? 'Edit budget' : 'Set a budget';
  $('#budgetDelete').hidden = !id;
  syncBudget();
  $('#budgetDialog').showModal();
  f.limit.focus();
}
function syncBudget() {
  const f = budgetForm.elements, id = f.category.value, m = monthStart(today());
  f.limit.value = state.budgets[id] || '';
  const total = sum(between(addMonths(m, -3), addDays(m, -1), 'expense').filter(t => t.category === id));
  $('#budgetHint').textContent = total ? `You averaged ${money(total / 3, true)} a month over the last 3 months.` : '';
}
budgetForm.addEventListener('submit', e => {
  e.preventDefault();
  const f = budgetForm.elements, limit = parseAmount(f.limit.value);
  if (!limit) { $('#budgetError').textContent = 'Enter a limit greater than zero.'; return f.limit.focus(); }
  const undo = snapshot();
  state.budgets[f.category.value] = limit;
  state.started = true;
  $('#budgetDialog').close();
  commit('Budget saved', undo);
});

/* ----- Actions ----- */
const find = (list, id) => list.find(x => x.id === id);
const actions = {
  skip: () => view.focus(),
  'new-entry': () => openEntry('tx'),
  'new-rule': () => openEntry('rule'),
  'edit-entry': d => openEntry('tx', find(state.transactions, d.id)),
  'edit-rule': d => openEntry('rule', find(state.rules, d.id)),
  'close-dialog': (d, el) => el.closest('dialog').close(),
  'delete-tx': d => {
    const undo = snapshot();
    state.transactions = state.transactions.filter(t => t.id !== d.id);
    commit('Transaction deleted', undo);
  },
  'delete-entry': () => {
    const { mode, id } = ui.editing;
    $('#entryDialog').close();
    if (mode === 'tx') return actions['delete-tx']({ id });
    const undo = snapshot();
    state.rules = state.rules.filter(r => r.id !== id);
    commit('Recurring payment deleted. Past transactions were kept.', undo);
  },
  'pause-rule': d => {
    const undo = snapshot(), r = find(state.rules, d.id);
    r.paused = !r.paused;
    /* Resuming picks up from the next future date and does not back-fill the pause. */
    if (!r.paused) while (r.next < today()) r.next = nextDate(r, r.next);
    postDueRules();
    commit(r.paused ? 'Paused' : 'Resumed', undo);
  },
  'new-budget': () => openBudget(),
  'edit-budget': d => openBudget(d.id),
  'delete-budget': () => {
    const undo = snapshot();
    delete state.budgets[budgetForm.elements.category.value];
    $('#budgetDialog').close();
    commit('Budget removed', undo);
  },
  month: d => {
    ui.month = addMonths(ui.month, +d.step);
    render();
    const b = $(`[data-action=month][data-step="${d.step}"]`);
    (b.disabled ? $('[data-action=month]') : b).focus();
  },
  'show-month': () => showTransactions({ from: ui.month, to: monthEnd(ui.month) }),
  'show-category': d => showTransactions({ cat: d.id, from: d.from, to: d.to }),
  'clear-filters': () => { ui.filters = blankFilters(); render(); },
  'toggle-filters': (d, el) => {
    ui.filtersOpen = !ui.filtersOpen;
    $('#filters').classList.toggle('open', ui.filtersOpen);
    el.setAttribute('aria-expanded', ui.filtersOpen);
  },
  more: () => { ui.filters.limit += 100; renderTxList(); },
  'toggle-table': (d, el) => {
    const card = el.closest('.card-head').parentElement, table = $('.table-wrap', card);
    table.hidden = !table.hidden;
    $('.chart', card).hidden = !table.hidden;
    el.setAttribute('aria-pressed', !table.hidden);
  },
  'load-sample': () => { state = sampleState(); ui.month = monthStart(today()); commit(); },
  'start-fresh': () => confirmThen('Clear the sample data?', 'This removes everything in the app, including anything you added while exploring.', 'Clear and start', reset),
  erase: () => confirmThen('Erase all data?', 'This deletes every record in this browser and can’t be undone. Download a backup first if you might need it.', 'Erase everything', reset),
  'export-csv': () => exportCSV(filtered()),
  'export-all': () => exportCSV(state.transactions),
  'import-csv': () => $('#csvFile').click(),
  backup: () => { download(`daftar-backup-${today()}.json`, JSON.stringify(state, null, 2), 'application/json'); toast('Backup downloaded'); },
  restore: () => $('#backupFile').click(),
  'delete-category': d => {
    const c = category(d.id), undo = snapshot(), fallback = c.type === 'income' ? 'other-in' : 'other';
    let n = 0;
    for (const t of [...state.transactions, ...state.rules]) if (t.category === c.id) { t.category = fallback; n++; }
    delete state.budgets[c.id];
    state.categories = state.categories.filter(x => x !== c);
    commit(n ? `${c.name} deleted. Its records moved to ${category(fallback).name}.` : `${c.name} deleted`, undo);
  },
};
function reset() {
  const settings = state.settings;
  state = { ...blankState(), settings };
  ui.month = monthStart(today());
  ui.filters = blankFilters();
  location.hash = 'overview';
  commit();
}
function exportCSV(list) {
  if (!list.length) return toast('There are no transactions to export.');
  download(`transactions-${today()}.csv`, toCSV([...list].sort((a, b) => a.date < b.date ? -1 : 1)), 'text/csv;charset=utf-8');
  toast(`${plural(list.length, 'transaction')} exported`);
}

/* ----- Events ----- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (el) actions[el.dataset.action](el.dataset, el);
  else if (e.target.nodeName === 'DIALOG' && e.target.id === 'confirmDialog') e.target.close();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.closest('#filters')) { ui.filters[el.name] = el.value; ui.filters.limit = 60; renderTxList(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.name === 'range') { ui.range = el.value; render(); $('input[name=range]:checked').focus(); }
  else if (el.name === 'theme') { state.settings.theme = el.value; applyTheme(); commit(); $('input[name=theme]:checked').focus(); }
  else if (el.dataset.setting === 'currency') { state.settings.currency = el.value; commit(); }
  else if (el.name === 'type' && el.form === entryForm) fillChips(el.value);
  else if (el.name === 'category' && el.form === budgetForm) syncBudget();
});
document.addEventListener('submit', e => {
  if (e.target.id === 'filters') e.preventDefault();
  if (e.target.id !== 'categoryForm') return;
  e.preventDefault();
  const f = e.target.elements, name = f.name.value.trim(), type = f.type.value;
  if (!name) return f.name.focus();
  if (state.categories.some(c => c.type === type && c.name.toLowerCase() === name.toLowerCase())) return toast(`You already have a category called ${name}.`);
  const undo = snapshot();
  state.categories.push({ id: uid(), name, type, icon: 'tag', custom: true });
  commit(`${name} added`, undo);
});
$('#csvFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const undo = snapshot();
  const r = importCSV(await file.text());
  if (r.error) return toast(r.error);
  if (r.added) state.started = true;
  commit(`${plural(r.added, 'transaction')} imported${r.skipped ? `, ${plural(r.skipped, 'row')} skipped for a missing date or amount` : ''}`, r.added ? undo : null);
});
$('#backupFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let raw;
  try { raw = JSON.parse(await file.text()); } catch { /* handled below */ }
  if (!raw || !Array.isArray(raw.transactions)) return toast('That isn’t a Daftar backup file.');
  const undo = snapshot();
  state = cleanState(raw);
  state.started = true;
  postDueRules();
  applyTheme();
  commit(`Backup restored with ${plural(state.transactions.length, 'transaction')}`, undo);
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || /INPUT|SELECT|TEXTAREA/.test(e.target.nodeName)) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openEntry('tx'); }
});
addEventListener('hashchange', () => {
  if (!PAGES[location.hash.slice(1)] && location.hash) return;
  render(); scrollTo(0, 0); view.focus({ preventScroll: true });
});
/* Keep a second open tab in step, and record due payments if the app is left open overnight. */
addEventListener('storage', e => { if (e.key === STORAGE_KEY) { state = loadState(); applyTheme(); render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('dialog[open]') && postDueRules()) commit(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* ----- Start ----- */
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
applyTheme();
{
  const due = postDueRules();
  if (due) commit(`${plural(due, 'recurring payment')} recorded`); else render();
}
