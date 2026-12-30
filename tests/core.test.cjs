const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('Index.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const script = scripts.at(-1);
const server = fs.readFileSync('Code.gs', 'utf8');

test('both browser and Apps Script sources parse', () => {
  for (const [index, source] of scripts.entries()) new vm.Script(source, { filename: `Index.html script ${index + 1}` });
  new vm.Script(server, { filename: 'Code.gs' });
  JSON.parse(fs.readFileSync('appsscript.json', 'utf8'));
});

test('theme toggle persists preference and supports reduced-motion fallback', () => {
  assert.match(html, /id="themeToggle"/);
  assert.match(html, /:root\[data-theme="dark"\]/);
  assert.match(html, /\.theme-snapshot/);
  assert.match(html, /expense-book-theme-v1/);
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(script, /document\.startViewTransition/);
  assert.match(script, /createThemeSnapshot/);
  assert.match(script, /getNextThemeMode/);
  assert.match(script, /پیروی از تنظیم دستگاه/);
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /theme-fallback-transition/);
  assert.match(script, /saveThemePreference/);
});

const calendar = vm.createContext({ window: {}, document: { documentElement: { dataset: { themeMode: 'system', theme: 'light' } } }, Intl, Date });
vm.runInContext(script.slice(0, script.indexOf("  language = localStorage.getItem('expense-book-language-v1')")), calendar);
const run = code => vm.runInContext(code, calendar);

test('theme mode cycles between device, light and dark choices', () => {
  assert.equal(run("themeMode = 'system'; theme = 'dark'; getNextThemeMode()"), 'light');
  assert.equal(run("themeMode = 'light'; getNextThemeMode()"), 'dark');
  assert.equal(run("themeMode = 'dark'; getNextThemeMode()"), 'system');
});

test('Jalali dates accept Persian, Arabic and Latin digits', () => {
  for (const date of ['۱۴۰۵/۱۰/۰۸', '١٤٠٥/١٠/٠٨', '1405/10/08']) {
    assert.equal(run(`parsePersianDate(${JSON.stringify(date)})`), '2026-12-29');
  }
});

test('month boundaries follow the Persian calendar', () => {
  assert.equal(run("monthStart('2026-12-29')"), '2026-12-22');
  assert.equal(run("monthStart('2026-03-21')"), '2026-03-21');
  assert.equal(run("persianInput('2026-12-29')"), '۱۴۰۵/۱۰/۰۸');
});

test('leap days and invalid dates are handled without rollover', () => {
  assert.equal(run("parsePersianDate('1403/12/30')"), '2025-03-20');
  for (const date of ['1404/12/30', '1405/07/31', '1405/13/01', 'invalid']) {
    assert.equal(run(`parsePersianDate(${JSON.stringify(date)})`), null);
  }
});

test('Jalali date picker month lengths respect leap years', () => {
  assert.equal(run('jalaliMonthLength(1405, 1)'), 31);
  assert.equal(run('jalaliMonthLength(1405, 7)'), 30);
  assert.equal(run('jalaliMonthLength(1403, 12)'), 30);
  assert.equal(run('jalaliMonthLength(1404, 12)'), 29);
});

test('all grouped numbers use ASCII commas', () => {
  assert.equal(run('number(1256000)'), '1,256,000');
});

test('English labels keep Jalali dates and switch date digits to Latin', () => {
  run("language = 'en'");
  assert.equal(run("t('دفتر هزینه')"), 'Expense Notebook');
  assert.equal(run("t('هزینه جدید')"), 'New expense');
  assert.equal(run("jalaliInput('2026-12-29')"), '1405/10/08');
  assert.match(run("pretty('2026-12-29')"), /1405/);
  run("language = 'fa'");
  assert.equal(run("jalaliInput('2026-12-29')"), '۱۴۰۵/۱۰/۰۸');
});

const userProperties = {};
const context = vm.createContext({
  PropertiesService: {
    getScriptProperties: () => ({ getProperty: key =>
      key === 'CATEGORIES' ? '["سایر"]' : key === 'OWNER_EMAIL' ? 'owner@example.test' : null }),
    getUserProperties: () => ({
      getProperty: key => userProperties[key] || null,
      setProperty: (key, value) => { userProperties[key] = value; },
      deleteProperty: key => { delete userProperties[key]; },
    }),
  },
  Session: { getActiveUser: () => ({ getEmail: () => 'owner@example.test' }),
    getEffectiveUser: () => ({ getEmail: () => 'owner@example.test' }) },
});
vm.runInContext(server, context);
const record = { id: 'tx-synthetic-001', date: '2026-12-29', amount: 1256000, category: 'سایر', note: 'demo' };

test('transaction validation preserves valid records and neutralizes formulas', () => {
  assert.equal(context.validate_(record).amount, 1256000);
  assert.equal(context.validate_({ ...record, note: '=1+1' }).note, '\u200b=1+1');
});

test('invalid amounts, calendar dates and categories are rejected', () => {
  for (const amount of [0, -1, 1.5, 1000000000001, NaN]) {
    assert.throws(() => context.validate_({ ...record, amount }));
  }
  assert.throws(() => context.validate_({ ...record, date: '2026-02-30' }));
  assert.throws(() => context.validate_({ ...record, category: 'missing' }));
});

test('server access checks reject a different Google account', () => {
  context.authorize_();
  context.Session.getActiveUser = () => ({ getEmail: () => 'other@example.test' });
  assert.throws(() => context.authorize_());
});

test('theme preferences persist only valid modes for the authorized owner', () => {
  context.Session.getActiveUser = () => ({ getEmail: () => 'owner@example.test' });
  assert.equal(context.getThemePreference_(), 'system');
  assert.equal(context.saveThemePreference('dark'), 'dark');
  assert.equal(context.getThemePreference_(), 'dark');
  assert.equal(context.saveThemePreference('system'), 'system');
  assert.equal(context.getThemePreference_(), 'system');
  assert.throws(() => context.saveThemePreference('blue'));
  context.Session.getActiveUser = () => ({ getEmail: () => 'other@example.test' });
  assert.throws(() => context.saveThemePreference('light'));
});

test('lending amount validation uses integer tomans', () => {
  assert.equal(context.loanAmount_(1256000), 1256000);
  for (const amount of [0, -100, 1.25]) assert.throws(() => context.loanAmount_(amount));
});
