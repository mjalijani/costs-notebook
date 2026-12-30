const HEADERS = ['id', 'date', 'amount', 'category', 'note', 'createdAt'];
const DEFAULT_CATEGORIES = ['خوراک و خرید خانه', 'حمل‌ونقل', 'قبض و اینترنت', 'خانه و اجاره', 'سلامت', 'تفریح', 'پوشاک', 'سایر'];

function doGet() {
  authorize_();
  const template = HtmlService.createTemplateFromFile('Index');
  template.initialTheme = getThemePreference_();
  return template.evaluate()
    .setTitle('دفتر هزینه')
    .setFaviconUrl('https://fonts.gstatic.com/s/e/noto3demoji/latest/1fa99/512.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getThemePreference_() {
  const preference = PropertiesService.getUserProperties().getProperty('THEME');
  return ['system', 'light', 'dark'].includes(preference) ? preference : 'system';
}

function saveThemePreference(theme) {
  authorize_();
  theme = String(theme || '');
  if (!['system', 'light', 'dark'].includes(theme)) throw new Error('حالت نمایش معتبر نیست.');
  const properties = PropertiesService.getUserProperties();
  if (theme === 'system') properties.deleteProperty('THEME');
  else properties.setProperty('THEME', theme);
  return theme;
}

// Run once in the Apps Script editor before deploying. Access stays owner-only.
function setup() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const owner = Session.getEffectiveUser().getEmail();
    if (!owner) throw new Error('حساب گوگل شما شناسایی نشد.');
    const savedOwner = props.getProperty('OWNER_EMAIL');
    if (savedOwner && savedOwner !== owner) throw new Error('فقط مالک می‌تواند تنظیمات را تغییر دهد.');
    props.setProperty('OWNER_EMAIL', owner);
    let id = props.getProperty('SPREADSHEET_ID');
    if (!id) {
      const book = SpreadsheetApp.create('دفتر هزینه شخصی');
      const sheet = book.getSheets()[0];
      sheet.setName('Transactions');
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
      sheet.setFrozenRows(1);
      sheet.getRange('B:B').setNumberFormat('@');
      sheet.getRange('D:E').setNumberFormat('@');
      id = book.getId();
      props.setProperty('SPREADSHEET_ID', id);
    }
    if (!props.getProperty('CATEGORIES')) props.setProperty('CATEGORIES', JSON.stringify(DEFAULT_CATEGORIES));
    console.log('فایل اطلاعات: https://docs.google.com/spreadsheets/d/' + id);
  } finally {
    lock.releaseLock();
  }
}

function authorize_() {
  const owner = PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL');
  const active = Session.getActiveUser().getEmail();
  const effective = Session.getEffectiveUser().getEmail();
  if (!owner || effective !== owner || (active && active !== owner)) {
    throw new Error('دسترسی مجاز نیست. تنظیمات مالک و استقرار را بررسی کنید.');
  }
}

function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('ابتدا تابع setup را اجرا کنید.');
  return SpreadsheetApp.openById(id).getSheetByName('Transactions');
}

function categories_() {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty('CATEGORIES') || JSON.stringify(DEFAULT_CATEGORIES));
}

function records_() {
  const sheet = sheet_();
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues().map(function(row) {
    return {id: String(row[0]), date: String(row[1]), amount: Number(row[2]), category: String(row[3]), note: String(row[4]), createdAt: String(row[5])};
  });
}

function getData() {
  authorize_();
  return {transactions: records_(), categories: categories_(), currency: 'تومان'};
}

function validate_(input) {
  if (!input || !/^[a-zA-Z0-9-]{12,80}$/.test(input.id || '')) throw new Error('شناسهٔ تراکنش معتبر نیست.');
  const date = String(input.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('تاریخ معتبر نیست.');
  const parsed = new Date(date + 'T12:00:00Z');
  if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error('تاریخ معتبر نیست.');
  const amount = Number(input.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 1000000000000) throw new Error('مبلغ باید عدد صحیح مثبت و حداکثر هزار میلیارد تومان باشد.');
  if (categories_().indexOf(input.category) === -1) throw new Error('دسته‌بندی معتبر نیست.');
  const note = String(input.note || '').trim();
  if (note.length > 300) throw new Error('توضیح حداکثر ۳۰۰ نویسه است.');
  // Prevent spreadsheet formulas from being interpreted as executable formulas.
  const safeNote = /^[=+\-@]/.test(note) ? '\u200b' + note : note;
  return {id: input.id, date: date, amount: amount, category: input.category, note: safeNote};
}

function saveTransaction(input) {
  authorize_();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const record = validate_(input);
    const sheet = sheet_();
    const rows = records_();
    const index = rows.findIndex(function(row) { return row.id === record.id; });
    // Reusing an ID on network retries prevents duplicate rows.
    const createdAt = index >= 0 ? rows[index].createdAt : new Date().toISOString();
    const values = [[record.id, record.date, record.amount, record.category, record.note, createdAt]];
    sheet.getRange(index >= 0 ? index + 2 : sheet.getLastRow() + 1, 1, 1, HEADERS.length).setValues(values);
    SpreadsheetApp.flush();
    return {transactions: records_(), categories: categories_(), currency: 'تومان'};
  } finally {
    lock.releaseLock();
  }
}

function deleteTransaction(id) {
  authorize_();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const rows = records_();
    const index = rows.findIndex(function(row) { return row.id === id; });
    if (index >= 0) sheet_().deleteRow(index + 2);
    return {transactions: records_(), categories: categories_(), currency: 'تومان'};
  } finally {
    lock.releaseLock();
  }
}

function addCategory(name) {
  authorize_();
  name = String(name || '').trim();
  if (!name || name.length > 40 || /^[=+\-@]/.test(name)) throw new Error('نام دسته‌بندی معتبر نیست؛ حداکثر ۴۰ نویسه.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const categories = categories_();
    if (categories.indexOf(name) === -1) categories.push(name);
    PropertiesService.getScriptProperties().setProperty('CATEGORIES', JSON.stringify(categories));
    return categories;
  } finally {
    lock.releaseLock();
  }
}

function renameCategory(input) {
  authorize_();
  const oldName = String(input && input.oldName || '').trim();
  const name = String(input && input.name || '').trim();
  if (!name || name.length > 40 || /^[=+\-@]/.test(name)) throw new Error('نام دسته‌بندی معتبر نیست؛ حداکثر ۴۰ نویسه.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const categories = categories_();
    const index = categories.indexOf(oldName);
    if (index < 0) throw new Error('دسته‌بندی پیدا نشد. اطلاعات را به‌روزرسانی کنید.');
    if (oldName !== name && categories.indexOf(name) >= 0) throw new Error('این نام از قبل وجود دارد.');
    if (oldName !== name) {
      const sheet = sheet_();
      const count = sheet.getLastRow() - 1;
      if (count > 0) {
        const range = sheet.getRange(2, 4, count, 1);
        const values = range.getValues();
        values.forEach(function(row) { if (String(row[0]) === oldName) row[0] = name; });
        range.setValues(values);
        SpreadsheetApp.flush();
      }
      categories[index] = name;
      PropertiesService.getScriptProperties().setProperty('CATEGORIES', JSON.stringify(categories));
    }
    return {transactions: records_(), categories: categories_(), currency: 'تومان'};
  } finally { lock.releaseLock(); }
}

function moveCategory(input) {
  authorize_();
  if (!input || (input.direction !== -1 && input.direction !== 1)) throw new Error('جهت جابه‌جایی معتبر نیست.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const categories = categories_();
    const index = categories.indexOf(input.name);
    if (index < 0) throw new Error('دسته‌بندی پیدا نشد. اطلاعات را به‌روزرسانی کنید.');
    const target = index + input.direction;
    if (target >= 0 && target < categories.length) {
      const name = categories[index]; categories[index] = categories[target]; categories[target] = name;
      PropertiesService.getScriptProperties().setProperty('CATEGORIES', JSON.stringify(categories));
    }
    return categories;
  } finally { lock.releaseLock(); }
}

// Independent snapshots in the owner's Google Drive, using the existing Sheets permission.
function backupRecords_(label) {
  const rows=records_(), categories=categories_(), createdAt=new Date().toISOString();
  const name='دفتر هزینه — '+(label||'پشتیبان')+' — '+Utilities.formatDate(new Date(),'Asia/Tehran','yyyy-MM-dd HH-mm-ss');
  const book=SpreadsheetApp.create(name,Math.max(rows.length+1,100),HEADERS.length);
  book.setSpreadsheetTimeZone('Asia/Tehran');
  const sheet=book.getSheets()[0];sheet.setName('Transactions');
  sheet.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);sheet.setFrozenRows(1);
  sheet.getRange(1,2,sheet.getMaxRows(),1).setNumberFormat('@');
  sheet.getRange(1,4,sheet.getMaxRows(),3).setNumberFormat('@');
  if(rows.length)sheet.getRange(2,1,rows.length,HEADERS.length).setValues(rows.map(function(row){return [row.id,row.date,row.amount,row.category,row.note,row.createdAt];}));
  sheet.getRange(2,3,Math.max(rows.length,1),1).setNumberFormat('#,##0');
  const loansSource=sheet_().getParent().getSheetByName('Loans');if(loansSource)loansSource.copyTo(book).setName('Loans');
  const cats=book.insertSheet('Categories');cats.getRange(1,1).setValue('category');
  if(categories.length)cats.getRange(2,1,categories.length,1).setNumberFormat('@').setValues(categories.map(function(name){return [name];}));
  cats.setFrozenRows(1);
  const meta=book.insertSheet('Metadata');meta.getRange(1,1,7,2).setValues([
    ['schemaVersion','1'],['createdAt',createdAt],['currency','تومان'],['timeZone','Asia/Tehran'],
    ['transactionCount',String(rows.length)],['categoryCount',String(categories.length)],['dateStorage','Gregorian ISO date; displayed as Persian in the web app']
  ]);
  SpreadsheetApp.flush();
  const info={id:book.getId(),url:book.getUrl(),name:name,createdAt:createdAt,count:rows.length,total:rows.reduce(function(sum,row){return sum+row.amount;},0)};
  PropertiesService.getScriptProperties().setProperty('LAST_BACKUP',JSON.stringify(info));
  console.log('BACKUP '+JSON.stringify(info));return info;
}
function createBackup() {
  authorize_();const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{return backupRecords_('پشتیبان');}finally{lock.releaseLock();}
}
function getBackupInfo() {
  authorize_();return JSON.parse(PropertiesService.getScriptProperties().getProperty('LAST_BACKUP')||'null');
}

// Personal lending ledger; stored independently of expense transactions.
const LOAN_HEADERS = ['id','type','person','amount','date','dueDate','note','payments','createdAt'];
function loanSheet_() {
  const book=sheet_().getParent(); let s=book.getSheetByName('Loans');
  if(!s){s=book.insertSheet('Loans');s.getRange(1,1,1,LOAN_HEADERS.length).setValues([LOAN_HEADERS]);s.setFrozenRows(1);s.getRange('A:C').setNumberFormat('@');s.getRange('E:I').setNumberFormat('@');s.getRange('D:D').setNumberFormat('#,##0');}return s;
}
function loanRecords_(){
  const s=sheet_().getParent().getSheetByName('Loans');if(!s||s.getLastRow()<2)return [];
  return s.getRange(2,1,s.getLastRow()-1,9).getValues().map(function(r){return {id:String(r[0]),type:String(r[1]),person:String(r[2]),amount:Number(r[3]),date:String(r[4]),dueDate:String(r[5]),note:String(r[6]),payments:JSON.parse(String(r[7])||'[]'),createdAt:String(r[8])};});
}
function loanDate_(value,optional){const v=String(value||'');if(optional&&!v)return '';const d=new Date(v+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||isNaN(d.getTime())||d.toISOString().slice(0,10)!==v)throw new Error('تاریخ معتبر نیست.');return v;}
function loanAmount_(value){const n=Number(value);if(!Number.isSafeInteger(n)||n<=0||n>1000000000000)throw new Error('مبلغ باید صحیح، مثبت و حداکثر هزار میلیارد تومان باشد.');return n;}
function loanText_(value,max){const s=String(value||'').trim();if(s.length>max)throw new Error('متن بیش از حد طولانی است.');return /^[=+\-@]/.test(s)?'​'+s:s;}
function getLoans(){authorize_();return loanRecords_();}
function saveLoan(input){
 authorize_();const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  if(!input||!/^tx-[a-zA-Z0-9-]{8,75}$/.test(input.id||''))throw new Error('شناسه معتبر نیست.');
  if(['receivable','payable'].indexOf(input.type)<0)throw new Error('نوع حساب معتبر نیست.');
  const person=loanText_(input.person,80);if(!person)throw new Error('نام شخص را وارد کنید.');
  const rows=loanRecords_(), index=rows.findIndex(function(x){return x.id===input.id;}), old=index<0?null:rows[index];
  const amount=loanAmount_(input.amount),date=loanDate_(input.date),due=loanDate_(input.dueDate,true),note=loanText_(input.note,300);
  if(due&&due<date)throw new Error('سررسید نباید قبل از تاریخ ثبت باشد.');
  const payments=old?old.payments:[],paid=payments.reduce(function(sum,p){return sum+p.amount;},0);
  if(amount<paid)throw new Error('مبلغ نمی‌تواند کمتر از بازپرداخت‌های ثبت‌شده باشد.');
  if(payments.some(function(p){return p.date<date;}))throw new Error('تاریخ ثبت نباید بعد از بازپرداخت‌ها باشد.');
  if(old&&payments.length&&old.type!==input.type)throw new Error('نوع حساب دارای بازپرداخت قابل تغییر نیست.');
  const s=loanSheet_();s.getRange(index<0?s.getLastRow()+1:index+2,1,1,9).setValues([[input.id,input.type,person,amount,date,due,note,JSON.stringify(payments),old?old.createdAt:new Date().toISOString()]]);
  SpreadsheetApp.flush();return loanRecords_();
 }finally{lock.releaseLock();}
}
function addLoanPayment(input){
 authorize_();const lock=LockService.getScriptLock();lock.waitLock(30000);
 try{
  if(!input||!/^tx-[a-zA-Z0-9-]{8,75}$/.test(input.paymentId||''))throw new Error('شناسه بازپرداخت معتبر نیست.');
  const rows=loanRecords_(),index=rows.findIndex(function(x){return x.id===input.id;});if(index<0)throw new Error('حساب پیدا نشد.');
  const x=rows[index];if(x.payments.some(function(p){return p.id===input.paymentId;}))return rows;
  const amount=loanAmount_(input.amount),date=loanDate_(input.date),paid=x.payments.reduce(function(sum,p){return sum+p.amount;},0);
  if(amount>x.amount-paid)throw new Error('بازپرداخت بیشتر از مانده حساب است.');if(date<x.date)throw new Error('تاریخ بازپرداخت قبل از تاریخ حساب است.');
  x.payments.push({id:input.paymentId,amount:amount,date:date,note:loanText_(input.note,300)});
  const json=JSON.stringify(x.payments);if(json.length>45000)throw new Error('تعداد بازپرداخت‌های این حساب به سقف رسیده است.');
  loanSheet_().getRange(index+2,8).setValue(json);SpreadsheetApp.flush();return loanRecords_();
 }finally{lock.releaseLock();}
}
