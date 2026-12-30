'use strict';
/* Data layer: dates, saved state, recurring payments, import and export. */

const STORAGE_KEY = 'daftar.v1';
const ACCOUNTS = ['Cash', 'Debit card', 'Credit card', 'Bank transfer'];
const CURRENCIES = {
  SAR: 'Saudi riyal', AED: 'UAE dirham', KWD: 'Kuwaiti dinar', BHD: 'Bahraini dinar', QAR: 'Qatari riyal',
  OMR: 'Omani rial', EGP: 'Egyptian pound', USD: 'US dollar', EUR: 'Euro', GBP: 'British pound', INR: 'Indian rupee', PKR: 'Pakistani rupee',
};
const DEFAULT_CATEGORIES = [
  ['groceries', 'Groceries', 'expense', 'cart'], ['dining', 'Dining out', 'expense', 'cup'],
  ['transport', 'Transport', 'expense', 'car'], ['housing', 'Housing', 'expense', 'home'],
  ['bills', 'Bills', 'expense', 'bolt'], ['shopping', 'Shopping', 'expense', 'bag'],
  ['health', 'Health', 'expense', 'heart'], ['fun', 'Entertainment', 'expense', 'ticket'],
  ['education', 'Education', 'expense', 'book'], ['travel', 'Travel', 'expense', 'plane'],
  ['other', 'Other', 'expense', 'tag'],
  ['salary', 'Salary', 'income', 'wallet'], ['freelance', 'Freelance', 'income', 'case'],
  ['gifts', 'Gifts', 'income', 'gift'], ['other-in', 'Other income', 'income', 'tag'],
].map(([id, name, type, icon]) => ({ id, name, type, icon }));

/* ----- Dates: always local 'YYYY-MM-DD' strings, so they sort and compare as text ----- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(toDate(s)) === s;
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const daysInMonth = s => { const d = toDate(s); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
const monthStart = s => s.slice(0, 8) + '01';
const monthEnd = s => s.slice(0, 8) + pad(daysInMonth(s));
/* `day` keeps a payment due on the 31st from drifting to the 28th after February. */
const addMonths = (s, n, day) => {
  const d = toDate(s);
  const first = iso(new Date(d.getFullYear(), d.getMonth() + n, 1));
  return first.slice(0, 8) + pad(Math.min(day || d.getDate(), daysInMonth(first)));
};
const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const round = n => Math.round(n * 1000) / 1000;
const sum = list => round(list.reduce((t, x) => t + x.amount, 0));

/* Accepts 1,250.50 and 12,50 and Arabic digits. Returns null when it is not a positive amount. */
function parseAmount(raw) {
  let s = String(raw).trim()
    .replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660)
    .replace(/٫/g, '.').replace(/[٬\s]/g, '');
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const n = round(Number(s));
  return n > 0 && n < 1e12 ? n : null;
}

/* ----- State ----- */
const blankState = () => ({
  transactions: [], rules: [], budgets: {}, categories: DEFAULT_CATEGORIES.map(c => ({ ...c })),
  settings: { currency: 'SAR', theme: 'system' }, sample: false, started: false,
});

/* Saved data and restored backups both pass through here, so a damaged file cannot break the app. */
function cleanState(raw) {
  const s = blankState();
  if (!raw || typeof raw !== 'object') return s;
  const okId = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
  const text = (v, n) => String(v ?? '').slice(0, n);
  const list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];

  for (const c of list(raw.categories)) {
    if (okId(c.id) && c.name && !s.categories.some(x => x.id === c.id))
      s.categories.push({ id: c.id, name: text(c.name, 30), type: c.type === 'income' ? 'income' : 'expense', icon: 'tag', custom: true });
  }
  const entry = e => {
    const type = e.type === 'income' ? 'income' : 'expense';
    const known = s.categories.some(c => c.id === e.category && c.type === type);
    return {
      id: okId(e.id) ? e.id : uid(), type, amount: round(Number(e.amount)), desc: text(e.desc, 80), note: text(e.note, 200),
      category: known ? e.category : type === 'income' ? 'other-in' : 'other',
      account: ACCOUNTS.includes(e.account) ? e.account : ACCOUNTS[0],
    };
  };
  const okAmount = e => Number(e.amount) > 0 && Number.isFinite(Number(e.amount));
  s.transactions = list(raw.transactions).filter(t => okAmount(t) && isDate(t.date))
    .map(t => ({ ...entry(t), date: t.date, ...(okId(t.ruleId) && { ruleId: t.ruleId }) }));
  s.rules = list(raw.rules).filter(r => okAmount(r) && isDate(r.next) && ['weekly', 'monthly', 'yearly'].includes(r.freq))
    .map(r => ({ ...entry(r), freq: r.freq, next: r.next, day: Number(r.day) >= 1 && Number(r.day) <= 31 ? Number(r.day) : toDate(r.next).getDate(), paused: !!r.paused }));
  for (const c of s.categories) {
    const limit = Number(raw.budgets?.[c.id]);
    if (c.type === 'expense' && limit > 0 && Number.isFinite(limit)) s.budgets[c.id] = limit;
  }
  if (CURRENCIES[raw.settings?.currency]) s.settings.currency = raw.settings.currency;
  if (['light', 'dark', 'system'].includes(raw.settings?.theme)) s.settings.theme = raw.settings.theme;
  s.sample = !!raw.sample;
  s.started = !!raw.started;
  return s;
}

function loadState() {
  try { return cleanState(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch { return blankState(); }
}
let state = loadState();

/* Returns false when the browser refuses to save (private mode, storage full). */
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

const category = id => state.categories.find(c => c.id === id) || state.categories.find(c => c.id === 'other');
const between = (from, to, type) => state.transactions.filter(t => t.date >= from && t.date <= to && (!type || t.type === type));

/* ----- Recurring payments ----- */
const nextDate = (rule, from) =>
  rule.freq === 'weekly' ? addDays(from, 7) : addMonths(from, rule.freq === 'monthly' ? 1 : 12, rule.day);

/* Records every payment that has come due since the app was last open. */
function postDueRules() {
  const now = today();
  let added = 0;
  for (const rule of state.rules) {
    if (rule.paused) continue;
    while (rule.next <= now && added < 2000) {
      const { type, amount, desc, note, category, account } = rule;
      state.transactions.push({ id: uid(), type, amount, desc, note, category, account, date: rule.next, ruleId: rule.id });
      rule.next = nextDate(rule, rule.next);
      added++;
    }
  }
  return added;
}

/* ----- CSV ----- */
function toCSV(transactions) {
  /* A leading = + - @ would run as a formula in Excel, so it is escaped with an apostrophe. */
  const cell = v => { const s = String(v).replace(/^([=+\-@\t\r])/, "'$1"); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = transactions.map(t => [t.date, t.type, t.desc, category(t.category).name, t.account, t.amount, t.note].map(cell).join(','));
  return '\ufeff' + ['Date,Type,Description,Category,Account,Amount,Note', ...rows].join('\r\n');
}

function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}

function importCSV(text) {
  const rows = parseCSV(text);
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  const col = (...names) => head.findIndex(h => names.includes(h));
  const c = {
    date: col('date'), amount: col('amount'), type: col('type'), desc: col('description', 'payee', 'name'),
    cat: col('category'), account: col('account'), note: col('note', 'notes'),
  };
  if (c.date < 0 || c.amount < 0) return { error: 'The file needs a header row with at least Date and Amount columns.' };

  let added = 0, skipped = 0;
  for (const r of rows) {
    const get = i => i < 0 ? '' : (r[i] || '').trim().replace(/^'(?=[=+\-@])/, '');
    let date = get(c.date);
    const dmy = date.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (dmy) date = `${dmy[3]}-${pad(dmy[2])}-${pad(dmy[1])}`;
    const rawAmount = get(c.amount);
    const amount = parseAmount(rawAmount.replace(/^[+\-−]/, ''));
    if (!isDate(date) || !amount) { skipped++; continue; }
    const kind = get(c.type).toLowerCase();
    const type = ['income', 'credit'].includes(kind) || (!kind && !/^[-−]/.test(rawAmount) && rows.some(x => /^\s*'?[-−]/.test(x[c.amount] || ''))) ? 'income' : 'expense';
    const name = get(c.cat).slice(0, 30);
    let cat = state.categories.find(x => x.type === type && x.name.toLowerCase() === name.toLowerCase());
    if (!cat && name) {
      cat = { id: uid(), name, type, icon: 'tag', custom: true };
      state.categories.push(cat);
    }
    state.transactions.push({
      id: uid(), type, amount, date, desc: get(c.desc).slice(0, 80), note: get(c.note).slice(0, 200),
      category: cat ? cat.id : type === 'income' ? 'other-in' : 'other',
      account: ACCOUNTS.find(a => a.toLowerCase() === get(c.account).toLowerCase()) || ACCOUNTS[0],
    });
    added++;
  }
  return { added, skipped };
}

/* ----- Sample data: a repeatable, invented year, so every screen has something to show ----- */
function sampleState() {
  const s = blankState();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const now = today();
  const add = (date, type, cat, desc, amount, account) => {
    if (date <= now) s.transactions.push({ id: uid(), type, category: cat, desc, amount: round(amount), account, date, note: '' });
  };
  const near = (n, spread) => Math.round(n * (1 - spread + rnd() * spread * 2) * 2) / 2;
  const start = monthStart(addMonths(now, -11));

  for (let d = start; d <= now; d = addDays(d, 1)) {
    const day = +d.slice(8), week = toDate(d).getDay(), month = +d.slice(5, 7);
    if (day === 1) add(d, 'income', 'salary', 'Monthly salary', 14500, 'Bank transfer');
    if (day === 2) add(d, 'expense', 'housing', 'Apartment rent', 3800, 'Bank transfer');
    if (day === 5) add(d, 'expense', 'bills', 'Internet', 287.5, 'Credit card');
    if (day === 12) add(d, 'expense', 'bills', 'Electricity', near([6, 7, 8, 9].includes(month) ? 520 : 240, .15), 'Debit card');
    if (day === 15) add(d, 'expense', 'fun', 'Streaming subscription', 49, 'Credit card');
    if (day === 18 && month % 3 === 0) add(d, 'income', 'freelance', 'Design project', near(2600, .3), 'Bank transfer');
    if (week === 5) add(d, 'expense', 'groceries', 'Weekly groceries', near(390, .25), 'Debit card');
    if (rnd() < .42) add(d, 'expense', 'dining', pick(['Coffee', 'Lunch with team', 'Breakfast']), near(34, .5), 'Debit card');
    if ((week === 4 || week === 5) && rnd() < .5) add(d, 'expense', 'dining', 'Dinner out', near(175, .35), 'Credit card');
    if (week === 0 || rnd() < .06) add(d, 'expense', 'transport', pick(['Fuel', 'Ride share', 'Fuel']), near(82, .35), 'Debit card');
    if (rnd() < .07) add(d, 'expense', 'shopping', pick(['Clothes', 'Home supplies', 'Online order']), near(290, .55), 'Credit card');
    if (rnd() < .025) add(d, 'expense', 'health', pick(['Pharmacy', 'Clinic visit']), near(170, .5), 'Cash');
    if (rnd() < .03) add(d, 'expense', 'fun', pick(['Cinema', 'Weekend outing']), near(130, .4), 'Cash');
    if (day === 20 && (month === 3 || month === 8)) add(d, 'expense', 'travel', 'Flight tickets', near(1750, .2), 'Credit card');
    if (day === 8 && month % 4 === 0) add(d, 'expense', 'education', 'Online course', near(350, .2), 'Credit card');
  }
  const rule = (desc, cat, amount, day, type = 'expense', account = 'Credit card') => {
    let next = monthStart(now).slice(0, 8) + pad(day);
    if (next <= now) next = addMonths(next, 1);
    s.rules.push({ id: uid(), type, desc, category: cat, amount, account, note: '', freq: 'monthly', next, day, paused: false });
  };
  rule('Monthly salary', 'salary', 14500, 1, 'income', 'Bank transfer');
  rule('Apartment rent', 'housing', 3800, 2, 'expense', 'Bank transfer');
  rule('Internet', 'bills', 287.5, 5);
  rule('Streaming subscription', 'fun', 49, 15);
  s.budgets = { groceries: 1800, dining: 1200, transport: 600, shopping: 800, bills: 700, fun: 300 };
  s.sample = s.started = true;
  s.settings = { ...state.settings };
  return s;
}
