/* VendaMais — aplicação local de gestão comercial */
const STORE = 'vendamais_local_v1';
const STORAGE_VERSION = 10;
const USER_SESSION = 'vendamais_user_session_v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icons = ['◈', '◇', '◉', '◆', '✦', '⬡'];
const FIXED_COST_LABELS = ['Renda', 'Energia', 'Água', 'Internet', 'Salários', 'Segurança', 'Outros'];
const BRAND_THEMES = Object.freeze([
  { id: 'esmeralda', name: 'Esmeralda', primary: '#126951', deep: '#123e35', secondary: '#36b987', light: '#a7ead0', soft: '#e6f4ee' },
  { id: 'oceano', name: 'Oceano', primary: '#0e7490', deep: '#083344', secondary: '#22b8cf', light: '#9be7f1', soft: '#e0f7fb' },
  { id: 'safira', name: 'Safira', primary: '#2563eb', deep: '#172554', secondary: '#7c9cff', light: '#b7c9ff', soft: '#eaf0ff' },
  { id: 'violeta', name: 'Violeta', primary: '#7e22ce', deep: '#3b0764', secondary: '#c084fc', light: '#e2b8ff', soft: '#f5eaff' },
  { id: 'ameixa', name: 'Ameixa', primary: '#9d174d', deep: '#500724', secondary: '#ec4899', light: '#f7b2d0', soft: '#fce9f1' },
  { id: 'coral', name: 'Coral', primary: '#c2410c', deep: '#7c2d12', secondary: '#fb7185', light: '#fdba9b', soft: '#fff0e8' },
  { id: 'por-do-sol', name: 'Pôr do sol', primary: '#b45309', deep: '#78350f', secondary: '#f59e0b', light: '#fbd38d', soft: '#fff7df' },
  { id: 'limao', name: 'Lima', primary: '#4d7c0f', deep: '#365314', secondary: '#a3cf3d', light: '#d0ee8d', soft: '#f2f9df' },
  { id: 'turquesa', name: 'Turquesa', primary: '#0f766e', deep: '#134e4a', secondary: '#2dd4bf', light: '#9ff1df', soft: '#ddfaf3' },
  { id: 'ardosia', name: 'Ardósia', primary: '#334155', deep: '#0f172a', secondary: '#7c8ca3', light: '#c8d2df', soft: '#eef2f6' },
  { id: 'cereja', name: 'Cereja', primary: '#b91c1c', deep: '#7f1d1d', secondary: '#f05252', light: '#ffb5b5', soft: '#fff0f0' },
  { id: 'noite-azul', name: 'Noite azul', primary: '#4338ca', deep: '#1e1b4b', secondary: '#6d8dff', light: '#b9c7ff', soft: '#eef0ff' }
]);
let cart = [];
let previouslyFocused = null;

function dateISO(offset = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}
function dateTime(offset = 0, hour = 10) {
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString();
}
function uid(prefix) { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; }
function money(value) { return `${Number(value || 0).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kz`; }
function roundMoney(value) { return window.VendaMaisFinance?.roundMoney(Number(value) || 0) ?? Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100; }
function captureDataSnapshot() { return JSON.stringify(data); }
function persistOrRollback(snapshot, rerender = true) { if (saveData()) return true; data = normaliseData(JSON.parse(snapshot)); currentUser = getSessionUser(); if (rerender) renderAll(); return false; }
function number(value) { return Number(value || 0).toLocaleString('pt-PT', { maximumFractionDigits: 2 }); }
function shortDate(value) { return new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value.slice(0, 10)}T12:00:00`)); }
function fullDate(value) { return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: value.length > 10 ? 'short' : undefined }).format(new Date(value.length > 10 ? value : `${value}T12:00:00`)); }
function escapeHtml(value = '') { return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]); }
function emptyRow(columns, label = 'Ainda não existem registos.') { return `<tr><td colspan="${columns}"><div class="empty-state">${label}</div></td></tr>`; }
function brandTheme(id) { return BRAND_THEMES.find(theme => theme.id === id) || BRAND_THEMES[0]; }
function themePickerHtml(name, selected, title = 'Cores da empresa', note = 'Escolha uma combinação que represente o seu negócio.') {
  const active = brandTheme(selected).id;
  return `<fieldset class="theme-picker"><legend>${escapeHtml(title)}</legend><p>${escapeHtml(note)}</p><div class="theme-choices">${BRAND_THEMES.map(theme => `<label class="theme-choice" title="${escapeHtml(theme.name)}"><input type="radio" name="${escapeHtml(name)}" value="${theme.id}" ${theme.id === active ? 'checked' : ''} /><span class="theme-choice-card" style="--choice-a:${theme.primary};--choice-b:${theme.secondary};--choice-c:${theme.light}"><span class="theme-swatch"><i></i><i></i><i></i></span><b>${escapeHtml(theme.name)}</b></span></label>`).join('')}</div></fieldset>`;
}
function applyLocationAccent(locationId = data?.settings?.activeLocationId) {
  const location = (data?.locations || []).find(item => item.id === locationId);
  const colour = brandTheme(location?.colorId);
  const root = document.documentElement;
  root.style.setProperty('--location-color', colour.primary);
  root.style.setProperty('--location-soft', colour.soft);
  root.style.setProperty('--location-light', colour.light);
}
function applyBrandTheme(themeId = data?.settings?.themeId) {
  const theme = brandTheme(themeId);
  const root = document.documentElement;
  root.style.setProperty('--green', theme.primary);
  root.style.setProperty('--green-deep', theme.deep);
  root.style.setProperty('--green-soft', theme.soft);
  root.style.setProperty('--brand-light', theme.light);
  root.style.setProperty('--brand-secondary', theme.secondary);
  root.style.setProperty('--brand-gradient', `linear-gradient(155deg, ${theme.deep} 0%, ${theme.primary} 54%, ${theme.secondary} 145%)`);
  document.body?.setAttribute('data-brand-theme', theme.id);
  applyLocationAccent();
}

function demoData() {
  const products = [
    { id: 'p_agua', code: 'BEB-001', name: 'Água mineral 1,5L', category: 'Bebidas', price: 350, cost: 210, stock: 34, minStock: 10 },
    { id: 'p_sumol', code: 'BEB-002', name: 'Sumo tropical 33cl', category: 'Bebidas', price: 500, cost: 310, stock: 6, minStock: 8 },
    { id: 'p_arroz', code: 'ALI-001', name: 'Arroz agulha 5kg', category: 'Alimentação', price: 4950, cost: 3750, stock: 18, minStock: 6 },
    { id: 'p_oleo', code: 'ALI-002', name: 'Óleo alimentar 1L', category: 'Alimentação', price: 1900, cost: 1450, stock: 4, minStock: 8 },
    { id: 'p_caderno', code: 'PAP-001', name: 'Caderno A5 pautado', category: 'Papelaria', price: 750, cost: 400, stock: 41, minStock: 12 },
    { id: 'p_sabao', code: 'HIG-001', name: 'Sabão em pó 1kg', category: 'Higiene', price: 2450, cost: 1810, stock: 13, minStock: 5 },
    { id: 'p_caneta', code: 'PAP-002', name: 'Caneta azul', category: 'Papelaria', price: 250, cost: 110, stock: 3, minStock: 10 },
    { id: 'p_leite', code: 'ALI-003', name: 'Leite UHT 1L', category: 'Alimentação', price: 850, cost: 570, stock: 22, minStock: 8 }
  ];
  const line = (id, qty) => {
    const p = products.find(item => item.id === id);
    return { productId: p.id, name: p.name, code: p.code, price: p.price, cost: p.cost, quantity: qty };
  };
  const makeSale = (id, offset, customerId, payment, items, discount = 0, operatorId = 'u_caixa') => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountValue = subtotal * discount / 100;
    const tax = (subtotal - discountValue) * .14;
    return { id, reference: `VD-${id.slice(-4).toUpperCase()}`, date: dateTime(offset, 9 + Math.abs(offset) % 7), locationId: 'loc_main', customerId, payment, operatorId, operatorName: operatorId === 'u_gerente' ? 'Gestor da loja' : 'Vendedor principal', items, subtotal, discount, discountValue, tax, total: subtotal - discountValue + tax, status: 'Concluída' };
  };
  const sales = [
    makeSale('sale_1001', -6, 'c_ana', 'Multicaixa', [line('p_agua', 2), line('p_arroz', 1)]),
    makeSale('sale_1002', -5, '', 'Dinheiro', [line('p_sumol', 3), line('p_caneta', 2)]),
    makeSale('sale_1003', -4, 'c_lucas', 'Transferência', [line('p_sabao', 1), line('p_oleo', 2)], 3, 'u_gerente'),
    makeSale('sale_1004', -3, '', 'Multicaixa', [line('p_leite', 4), line('p_caderno', 3)]),
    makeSale('sale_1005', -2, 'c_ana', 'Multicaixa', [line('p_arroz', 2), line('p_agua', 4)]),
    makeSale('sale_1006', -1, '', 'Dinheiro', [line('p_sumol', 2), line('p_caneta', 5)]),
    makeSale('sale_1007', 0, 'c_lucas', 'Multicaixa', [line('p_leite', 2), line('p_sabao', 1)], 0, 'u_gerente')
  ];
  return {
    meta: { schemaVersion: STORAGE_VERSION, lastUpdated: new Date().toISOString() },
    settings: { company: 'Comercial Horizonte, Lda.', nif: '5412345678', phone: '+244 923 000 000', email: 'geral@comercialhorizonte.ao', address: 'Luanda, Angola', taxRate: 14, stockLimit: 5, defaultWarehouse: 'Armazém principal', activeLocationId: 'loc_main', themeId: 'esmeralda' },
    locations: [
      { id: 'loc_main', name: 'Loja principal', type: 'Loja', address: 'Luanda, Angola', active: true, colorId: 'oceano', fixedCosts: { Renda: 150000, Energia: 25000, Internet: 15000, Salários: 220000 } },
      { id: 'loc_central', name: 'Armazém central', type: 'Armazém', address: 'Luanda, Angola', active: true, colorId: 'por-do-sol' }
    ],
    products,
    customers: [
      { id: 'c_ana', type: 'Particular', name: 'Ana Manuel', phone: '+244 923 444 120', email: 'ana.manuel@email.ao', nif: '003456789LA012', address: 'Viana, Luanda', creditLimit: 0 },
      { id: 'c_lucas', type: 'Particular', name: 'Lucas Tavares', phone: '+244 922 181 222', email: '', nif: '002116789LA037', address: 'Maianga, Luanda', creditLimit: 0 },
      { id: 'c_maria', type: 'Empresa', name: 'Maria & Filhos, Lda.', phone: '+244 924 860 110', email: 'compras@mariafilhos.ao', nif: '5001123901', address: 'Cacuaco, Luanda', creditLimit: 250000 }
    ],
    suppliers: [
      { id: 's_kimb', name: 'Kimbos Distribuição', phone: '+244 222 300 210', email: 'vendas@kimbos.ao', nif: '5000872165', address: 'Luanda' },
      { id: 's_papel', name: 'Papelaria Nacional', phone: '+244 924 305 020', email: '', nif: '5400943831', address: 'Benfica, Luanda' },
      { id: 's_alim', name: 'Alimenta Angola', phone: '+244 222 724 450', email: 'comercial@alimenta.ao', nif: '5411982312', address: 'Viana, Luanda' }
    ],
    sales,
    receipts: [],
    supplierPayments: [],
    users: [
      { id: 'u_admin', name: 'Administrador', initials: 'AD', role: 'Administrador', active: true, pin: '0000', pinMustChange: true },
      { id: 'u_caixa', name: 'Vendedor principal', initials: 'VP', role: 'Vendedor', active: true, pin: '0000', pinMustChange: true },
      { id: 'u_gerente', name: 'Gestor da loja', initials: 'GL', role: 'Gerente', active: true, pin: '0000', pinMustChange: true }
    ],
    cashSessions: [],
    cashMovements: [],
    expenses: [],
    returns: [],
    transfers: [],
    auditLog: [],
    integrations: { thermalPrinter: false, barcodeScanner: true, multicaixa: false, accountingExport: false },
    purchases: [
      { id: 'buy_201', reference: 'CP-0201', date: dateISO(-7), supplierId: 's_kimb', payment: 'Transferência', total: 52000, items: [{ productId: 'p_agua', name: 'Água mineral 1,5L', quantity: 100, unitCost: 210 }, { productId: 'p_sumol', name: 'Sumo tropical 33cl', quantity: 100, unitCost: 310 }] },
      { id: 'buy_202', reference: 'CP-0202', date: dateISO(-3), supplierId: 's_alim', payment: 'Crédito', total: 132600, items: [{ productId: 'p_oleo', name: 'Óleo alimentar 1L', quantity: 60, unitCost: 1450 }, { productId: 'p_leite', name: 'Leite UHT 1L', quantity: 80, unitCost: 570 }] }
    ],
    movements: [
      { id: 'm_1', date: dateTime(-7, 10), productId: 'p_agua', productName: 'Água mineral 1,5L', type: 'Entrada', quantity: 100, note: 'Compra CP-0201' },
      { id: 'm_2', date: dateTime(-7, 10), productId: 'p_sumol', productName: 'Sumo tropical 33cl', type: 'Entrada', quantity: 100, note: 'Compra CP-0201' },
      { id: 'm_3', date: dateTime(-3, 11), productId: 'p_oleo', productName: 'Óleo alimentar 1L', type: 'Entrada', quantity: 60, note: 'Compra CP-0202' },
      { id: 'm_4', date: dateTime(-3, 11), productId: 'p_leite', productName: 'Leite UHT 1L', type: 'Entrada', quantity: 80, note: 'Compra CP-0202' }
    ]
  };
}

function emptyBusinessData(previous = {}) {
  const base = blankData(previous);
  base.settings = { ...base.settings, ...(previous.settings || {}) };
  base.locations = (Array.isArray(previous.locations) && previous.locations.length ? previous.locations : base.locations)
    .map(location => normaliseLocation({ ...location, fixedCosts: Object.fromEntries(FIXED_COST_LABELS.map(label => [label, 0])) }));
  base.settings.activeLocationId = base.locations.find(location => location.active)?.id || base.locations[0].id;
  base.users = (Array.isArray(previous.users) && previous.users.length ? previous.users : base.users)
    .filter(user => user.active).map(user => normaliseUser(user, base.settings.activeLocationId));
  if (!base.users.some(user => user.role === 'Administrador')) base.users.unshift(normaliseUser({ id: uid('usr'), name: 'Administrador', initials: 'AD', role: 'Administrador', active: true, pin: '0000', pinMustChange: true }, base.settings.activeLocationId));
  return normaliseData(base);
}

function customerSnapshot(customer) {
  if (!customer) return { id: '', type: 'Consumidor final', name: 'Consumidor final', nif: '', phone: '', email: '', address: '' };
  return { id: customer.id || '', type: customer.type === 'Empresa' ? 'Empresa' : 'Particular', name: customer.name || 'Cliente sem nome', nif: customer.nif || '', phone: customer.phone || '', email: customer.email || '', address: customer.address || '' };
}
function normaliseCustomer(customer = {}) {
  return { ...customer, type: customer.type === 'Empresa' ? 'Empresa' : 'Particular', name: String(customer.name || '').trim(), phone: String(customer.phone || '').trim(), email: String(customer.email || '').trim(), nif: String(customer.nif || '').trim().toUpperCase(), address: String(customer.address || '').trim(), creditLimit: Math.max(0, Number(customer.creditLimit || 0)) };
}
function normaliseRole(role) { return role === 'Caixa' ? 'Vendedor' : ['Administrador', 'Gerente', 'Vendedor'].includes(role) ? role : 'Vendedor'; }
function normaliseUser(user = {}, fallbackLocationId = 'loc_main') {
  const pin = String(user.pin || ''); const hasValidPin = /^\d{4,8}$/.test(pin);
  return { ...user, name: String(user.name || 'Utilizador').trim(), initials: String(user.initials || '').trim().toUpperCase().slice(0, 3), role: normaliseRole(user.role), viewPermissions: user.viewPermissions && typeof user.viewPermissions === 'object' ? { ...user.viewPermissions } : {}, locationId: String(user.locationId || fallbackLocationId), active: user.active !== false, pin: hasValidPin ? pin : '0000', pinMustChange: hasValidPin ? Boolean(user.pinMustChange) : true };
}
function normaliseLocation(location = {}) {
  const fixedCosts = Object.fromEntries(FIXED_COST_LABELS.map(label => [label, Math.max(0, Number(location.fixedCosts?.[label] || 0))]));
  return { ...location, id: String(location.id || uid('loc')), name: String(location.name || 'Local sem nome').trim(), type: location.type === 'Armazém' ? 'Armazém' : 'Loja', address: String(location.address || '').trim(), active: location.active !== false, colorId: brandTheme(location.colorId).id, dailyTarget: Math.max(0, Number(location.dailyTarget || 0)), monthlyTarget: Math.max(0, Number(location.monthlyTarget || 0)), fixedCosts };
}
function normaliseStockMap(value, fallbackLocationId, legacyStock = 0) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : { [fallbackLocationId]: legacyStock };
  const mapped = {};
  Object.entries(source).forEach(([locationId, stock]) => { mapped[String(locationId)] = Math.max(0, Number(stock || 0)); });
  if (!Object.keys(mapped).length) mapped[fallbackLocationId] = 0;
  return mapped;
}
function totalStock(product) { return sum(Object.values(product.stockByLocation || {}), value => value); }
function normaliseProduct(product = {}, fallbackLocationId = 'loc_main') {
  const stockByLocation = normaliseStockMap(product.stockByLocation, fallbackLocationId, product.stock);
  return { ...product, stockByLocation, stock: totalStock({ stockByLocation }), unit: product.unit || 'un.', barcode: String(product.barcode || '').trim(), warehouse: product.warehouse || 'Armazém principal', expiryDate: product.expiryDate || '', lot: String(product.lot || '').trim(), fiscalTreatment: product.fiscalTreatment || 'UNCLASSIFIED_INTERNAL', fiscalRate: product.fiscalRate === '' || product.fiscalRate === undefined || product.fiscalRate === null ? '' : Number(product.fiscalRate), fiscalReason: String(product.fiscalReason || '').trim() };
}
function normaliseLedgerSettlement(totalValue, paidValue, balanceValue, isCredit) {
  const total = roundMoney(Math.max(0, Number(totalValue) || 0));
  const hasPaid = paidValue !== undefined && paidValue !== null;
  const hasBalance = balanceValue !== undefined && balanceValue !== null;
  const rawBalance = hasBalance ? Number(balanceValue) : (isCredit ? total : 0);
  const rawPaid = hasPaid ? Number(paidValue) : (total - (Number.isFinite(rawBalance) ? rawBalance : 0));
  const settlementIntegrityWarning = (hasPaid && (!Number.isFinite(rawPaid) || rawPaid < 0 || rawPaid > total + 0.01)) || (hasBalance && (!Number.isFinite(rawBalance) || rawBalance < 0 || rawBalance > total + 0.01)) || (hasPaid && hasBalance && Math.abs(roundMoney(rawPaid + rawBalance) - total) > 0.01);
  let balanceDue = roundMoney(Math.min(total, Math.max(0, Number.isFinite(rawBalance) ? rawBalance : 0)));
  let amountPaid = roundMoney(Math.min(total, Math.max(0, Number.isFinite(rawPaid) ? rawPaid : total - balanceDue)));
  // Corrige a exibição de dados antigos, mas mantém um alerta para revisão manual.
  if (Math.abs(roundMoney(amountPaid + balanceDue) - total) > 0.01) balanceDue = roundMoney(Math.max(0, total - amountPaid));
  return { total, amountPaid, balanceDue, settlementIntegrityWarning, paymentStatus: balanceDue <= 0 ? 'Pago' : (amountPaid > 0 ? 'Parcial' : 'Pendente') };
}
function normaliseSale(sale = {}, customers = []) {
  const credit = sale.payment === 'Crédito' || sale.paymentStatus === 'Pendente' || Number(sale.balanceDue || 0) > 0;
  const settlement = normaliseLedgerSettlement(sale.total, sale.amountPaid, sale.balanceDue, credit);
  const customer = sale.customer?.name ? sale.customer : customerSnapshot(customers.find(item => item.id === sale.customerId));
  return { ...sale, ...settlement, locationId: sale.locationId || '', operatorId: sale.operatorId || '', operatorName: String(sale.operatorName || '').trim(), customer, documentType: sale.documentType || (credit ? 'Factura' : 'Factura-Recibo'), dueDate: sale.dueDate || '' };
}
function normalisePurchase(purchase = {}) {
  const credit = purchase.payment === 'Crédito' || purchase.paymentStatus === 'Pendente' || Number(purchase.balanceDue || 0) > 0;
  return { ...purchase, ...normaliseLedgerSettlement(purchase.total, purchase.amountPaid, purchase.balanceDue, credit) };
}

function blankData(previous = {}) {
  const settings = { company: '', nif: '', phone: '', email: '', address: '', taxRate: 0, stockLimit: 5, defaultWarehouse: 'Armazém principal', activeLocationId: 'loc_main', themeId: 'esmeralda', ...(previous.settings || {}) };
  const zeroCosts = Object.fromEntries(FIXED_COST_LABELS.map(label => [label, 0]));
  const locations = Array.isArray(previous.locations) && previous.locations.length
    ? previous.locations.map(location => ({ ...location, fixedCosts: { ...zeroCosts } }))
    : [{ id: 'loc_main', name: 'Loja principal', type: 'Loja', address: '', active: true, colorId: 'esmeralda', fixedCosts: { ...zeroCosts } }];
  const admin = (Array.isArray(previous.users) ? previous.users : []).find(user => user.role === 'Administrador' && user.active);
  const users = admin ? [{ ...admin, locationId: locations[0].id, pinMustChange: true }] : [{ id: 'u_admin', name: 'Administrador', initials: 'AD', role: 'Administrador', active: true, pin: '0000', pinMustChange: true, locationId: locations[0].id }];
  return { meta: { schemaVersion: STORAGE_VERSION, lastUpdated: new Date().toISOString() }, settings, locations, products: [], customers: [], suppliers: [], sales: [], purchases: [], purchaseOrders: [], movements: [], receipts: [], supplierPayments: [], expensePayments: [], transfers: [], cashSessions: [], cashMovements: [], cashMovementRequests: [], treasuryMovements: [], treasuryReconciliations: [], treasuryStatementLines: [], treasuryOpeningBalances: {}, expenses: [], journalEntries: [], returns: [], auditLog: [], employees: [], attendance: [], salaryPayments: [], inventoryCounts: [], users, integrations: { thermalPrinter: false, barcodeScanner: true, multicaixa: false, accountingExport: false } };
}

function normaliseData(candidate) {
  const base = blankData();
  const source = candidate && typeof candidate === 'object' && candidate.settings ? candidate : base;
  const collections = ['employees', 'attendance', 'salaryPayments', 'assets', 'assetMaintenance', 'inventoryCounts', 'purchaseOrders', 'deliveries', 'contracts', 'suppliers', 'movements', 'receipts', 'supplierPayments', 'expensePayments', 'cashSessions', 'cashMovements', 'cashMovementRequests', 'treasuryMovements', 'treasuryReconciliations', 'treasuryStatementLines', 'returns', 'auditLog', 'transfers', 'expenses', 'journalEntries', 'restaurantTables', 'restaurantOrders'];
  const restored = { ...base, ...source, settings: { ...base.settings, ...source.settings }, meta: { ...base.meta, ...source.meta, schemaVersion: STORAGE_VERSION } };
  collections.forEach(key => { restored[key] = Array.isArray(source[key]) ? source[key] : []; });
  restored.locations = (Array.isArray(source.locations) && source.locations.length ? source.locations : base.locations).map(normaliseLocation);
  const fallbackLocationId = restored.locations.find(location => location.id === restored.settings.activeLocationId && location.active)?.id || restored.locations.find(location => location.active)?.id || restored.locations[0].id;
  restored.settings.activeLocationId = fallbackLocationId;
  restored.settings.themeId = brandTheme(restored.settings.themeId).id;
  restored.users = (Array.isArray(source.users) ? source.users : base.users).map(user => normaliseUser(user, fallbackLocationId)).map(user => ({ ...user, locationId: restored.locations.some(location => location.id === user.locationId && location.active) ? user.locationId : fallbackLocationId }));
  restored.products = (Array.isArray(source.products) ? source.products : []).map(product => normaliseProduct(product, fallbackLocationId));
  restored.products.forEach(product => {
    product.stockByLocation = Object.fromEntries(Object.entries(product.stockByLocation || {}).filter(([locationId]) => restored.locations.some(location => location.id === locationId)));
    if (!Object.keys(product.stockByLocation).length) product.stockByLocation[fallbackLocationId] = 0;
    syncProductStock(product);
  });
  restored.purchases = (Array.isArray(source.purchases) ? source.purchases : []).map(purchase => ({ ...normalisePurchase(purchase), locationId: purchase.locationId || fallbackLocationId }));
  restored.customers = (Array.isArray(source.customers) ? source.customers : []).map(normaliseCustomer);
  restored.sales = (Array.isArray(source.sales) ? source.sales : []).map(sale => ({ ...normaliseSale(sale, restored.customers), locationId: sale.locationId || fallbackLocationId }));
  restored.movements = restored.movements.map(movement => ({ ...movement, locationId: movement.locationId || fallbackLocationId }));
  restored.cashSessions = restored.cashSessions.map(session => ({ ...session, locationId: session.locationId || fallbackLocationId }));
  restored.transfers = restored.transfers.map(transfer => ({ ...transfer, fromLocationId: transfer.fromLocationId || fallbackLocationId, toLocationId: transfer.toLocationId || fallbackLocationId, items: Array.isArray(transfer.items) ? transfer.items : [] }));
  restored.integrations = { ...base.integrations, ...(source.integrations || {}) };
  restored.settings.enabledModules = Array.isArray(source.settings?.enabledModules) ? [...new Set(source.settings.enabledModules.filter(key => ['commerce', 'restaurant', 'accounting', 'hr', 'logistics', 'contracts', 'assets'].includes(key)))] : ['commerce'];
  restored.restaurantTables = restored.restaurantTables.map(table => ({ ...table, id: String(table.id || uid('table')), name: String(table.name || 'Mesa').trim(), locationId: String(table.locationId || fallbackLocationId), capacity: Math.max(1, Number(table.capacity || 4)), status: ['Livre', 'Ocupada', 'Reservada'].includes(table.status) ? table.status : 'Livre', active: table.active !== false }));
  restored.restaurantOrders = restored.restaurantOrders.map(order => ({ ...order, id: String(order.id || uid('order')), tableId: String(order.tableId || ''), locationId: String(order.locationId || fallbackLocationId), status: ['Recebido', 'Em preparação', 'Pronto', 'Servido', 'Cancelado'].includes(order.status) ? order.status : 'Recebido', items: Array.isArray(order.items) ? order.items : [] }));
  backfillFinancialJournal(restored);
  return restored;
}
function financialEntryExists(key) { return (data.journalEntries || []).some(entry => entry.idempotencyKey === key); }
function postFinancialEntry(entry) {
  data.journalEntries ||= [];
  const key = String(entry.idempotencyKey || `${entry.sourceType}:${entry.sourceId}:${entry.eventType}`);
  if (financialEntryExists(key)) return false;
  const amount = roundMoney(Math.abs(Number(entry.amount || 0)));
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError('Valor inválido para o diário financeiro.');
  const flow = roundMoney(Number(entry.cashImpact || 0)); const split = window.VendaMaisFinance?.splitPaymentImpact(flow, entry.payment) || { cash: flow, bank: 0 }; const cashAccountImpact = entry.cashAccountImpact !== undefined ? roundMoney(Number(entry.cashAccountImpact || 0)) : split.cash; const bankAccountImpact = entry.bankAccountImpact !== undefined ? roundMoney(Number(entry.bankAccountImpact || 0)) : split.bank; data.journalEntries.push({ id: uid('journal'), idempotencyKey: key, date: entry.date || new Date().toISOString(), createdAt: new Date().toISOString(), locationId: entry.locationId || currentLocationId(), sourceType: entry.sourceType || 'manual', sourceId: entry.sourceId || '', eventType: entry.eventType || 'Movimento', category: entry.category || 'Operação', description: entry.description || '', amount, cashImpact: flow, cashAccountImpact, bankAccountImpact, profitImpact: roundMoney(Number(entry.profitImpact || 0)), inventoryImpact: roundMoney(Number(entry.inventoryImpact || 0)), liabilityImpact: roundMoney(Number(entry.liabilityImpact || 0)), receivableImpact: roundMoney(Number(entry.receivableImpact || 0)), payment: entry.payment || '', userId: entry.userId || currentUser?.id || '', note: entry.note || '' });
  return true;
}
function backfillFinancialJournal(target) {
  const rows = Array.isArray(target.journalEntries) ? target.journalEntries : [];
  const has = key => rows.some(entry => entry.idempotencyKey === key);
  const add = entry => { if (!has(entry.idempotencyKey)) rows.push({ id: uid('journal'), date: entry.date || '', locationId: entry.locationId || '', sourceType: entry.sourceType, sourceId: entry.sourceId, eventType: entry.eventType, category: entry.category, description: entry.description, amount: roundMoney(Math.abs(Number(entry.amount || 0))), cashImpact: roundMoney(Number(entry.cashImpact || 0)), profitImpact: roundMoney(Number(entry.profitImpact || 0)), inventoryImpact: roundMoney(Number(entry.inventoryImpact || 0)), liabilityImpact: roundMoney(Number(entry.liabilityImpact || 0)), receivableImpact: roundMoney(Number(entry.receivableImpact || 0)), payment: entry.payment || '', userId: entry.userId || '', note: entry.note || '', idempotencyKey: entry.idempotencyKey }); };
  (target.sales || []).forEach(sale => { const cost = (sale.items || []).reduce((sum, item) => sum + Number(item.cost || 0) * Number(item.quantity || 0), 0); const laterReceipts = (target.receipts || []).filter(item => item.saleId === sale.id).reduce((sum, item) => sum + Number(item.amount || 0), 0); const initialPaid = Math.max(0, Number(sale.amountPaid ?? (sale.payment === 'Crédito' ? 0 : sale.total)) - laterReceipts); add({ idempotencyKey: `sale:${sale.id}:created`, date: sale.date, locationId: sale.locationId, sourceType: 'sale', sourceId: sale.id, eventType: 'Venda', category: 'Receita de vendas', description: `Venda ${sale.reference || ''}`.trim(), amount: sale.total, cashImpact: initialPaid, profitImpact: Number(sale.total || 0) - Number(sale.tax || 0) - cost, receivableImpact: Math.max(0, Number(sale.total || 0) - initialPaid), payment: sale.payment, userId: sale.operatorId }); });
  (target.receipts || []).forEach(receipt => { const sale = target.sales?.find(item => item.id === receipt.saleId); add({ idempotencyKey: `receipt:${receipt.id}`, date: receipt.date, locationId: sale?.locationId, sourceType: 'receipt', sourceId: receipt.id, eventType: 'Recebimento de cliente', category: 'Liquidação de cliente', description: receipt.note || `Recebimento ${sale?.reference || ''}`, amount: receipt.amount, cashImpact: Number(receipt.amount || 0), receivableImpact: -Number(receipt.amount || 0), payment: receipt.payment, userId: receipt.userId }); });
  (target.expenses || []).forEach(expense => { const laterPayments = (target.expensePayments || []).filter(item => item.expenseId === expense.id).reduce((sum, item) => sum + Number(item.amount || 0), 0); const paid = Math.max(0, Number(expense.amountPaid ?? (expense.payment === 'Crédito' ? 0 : expense.amount)) - laterPayments); add({ idempotencyKey: `expense:${expense.id}:created`, date: expense.date, locationId: expense.locationId, sourceType: 'expense', sourceId: expense.id, eventType: 'Despesa', category: expense.category || (expense.costType === 'Fixo' ? 'Despesa fixa' : 'Despesa variável'), description: expense.description, amount: expense.amount, cashImpact: -paid, profitImpact: -Number(expense.amount || 0), liabilityImpact: Math.max(0, Number(expense.amount || 0) - paid), payment: expense.payment, userId: expense.userId }); });
  (target.purchases || []).forEach(purchase => { const paid = Number(purchase.amountPaid ?? (purchase.payment === 'Crédito' ? 0 : purchase.total)); add({ idempotencyKey: `purchase:${purchase.id}:created`, date: purchase.date, locationId: purchase.locationId, sourceType: 'purchase', sourceId: purchase.id, eventType: 'Compra de mercadoria', category: 'Estoque', description: `Compra ${purchase.reference || ''}`.trim(), amount: purchase.total, cashImpact: 0, inventoryImpact: Number(purchase.total || 0), liabilityImpact: Number(purchase.total || 0), payment: purchase.payment, userId: purchase.userId }); });
  (target.supplierPayments || []).forEach(payment => { add({ idempotencyKey: `supplier-payment:${payment.id}`, date: payment.date, locationId: target.purchases?.find(item => item.id === payment.purchaseId)?.locationId, sourceType: 'supplier-payment', sourceId: payment.id, eventType: 'Pagamento de dívida', category: 'Liquidação de fornecedor', description: payment.note || 'Pagamento a fornecedor', amount: payment.amount, cashImpact: -Number(payment.amount || 0), liabilityImpact: -Number(payment.amount || 0), payment: payment.payment, userId: payment.userId }); });
  (target.expensePayments || []).forEach(payment => { const expense = target.expenses?.find(item => item.id === payment.expenseId); add({ idempotencyKey: `expense-payment:${payment.id}`, date: payment.date, locationId: expense?.locationId, sourceType: 'expense-payment', sourceId: payment.id, eventType: 'Liquidação de despesa', category: 'Pagamento de despesa', description: payment.note || `Liquidação: ${expense?.description || 'despesa'}`, amount: payment.amount, cashImpact: -Number(payment.amount || 0), liabilityImpact: -Number(payment.amount || 0), payment: payment.payment, userId: payment.userId }); });
  (target.cashMovements || []).forEach(movement => { const note = String(movement.note || ''); const linkedOperation = /^(Compra |Despesa:|Liquidação de despesa:|Pagamento fornecedor |Reembolso )/i.test(note); if (linkedOperation) return; const requestKey = movement.requestId ? `cash-request:${movement.requestId}:approved` : `cash-movement:${movement.id}`; add({ idempotencyKey: requestKey, date: movement.date, locationId: target.cashSessions?.find(item => item.id === movement.sessionId)?.locationId, sourceType: movement.requestId ? 'cash-request' : 'cash-movement', sourceId: movement.requestId || movement.id, eventType: movement.type === 'Saída' ? 'Saída manual' : 'Entrada manual', category: 'Movimento de caixa legado', description: note, amount: movement.amount, cashImpact: movement.type === 'Saída' ? -Number(movement.amount || 0) : Number(movement.amount || 0), userId: movement.userId }); });
  rows.forEach(entry => { if (entry.cashAccountImpact === undefined || entry.bankAccountImpact === undefined) { const flow = roundMoney(Number(entry.cashImpact || 0)); const split = window.VendaMaisFinance?.splitPaymentImpact(flow, entry.payment) || { cash: flow, bank: 0 }; if (entry.cashAccountImpact === undefined) entry.cashAccountImpact = split.cash; if (entry.bankAccountImpact === undefined) entry.bankAccountImpact = split.bank; } });
  target.journalEntries = rows;
}
function loadData() { try { return normaliseData(JSON.parse(localStorage.getItem(STORE))); } catch { return normaliseData(null); } }
let data = loadData();
function getSessionUser() { const id = localStorage.getItem(USER_SESSION); return id ? (data.users.find(user => user.id === id && user.active) || null) : null; }
let currentUser = getSessionUser();
let sessionLocked = true;
let pinChangeRequired = false;
function saveData(options = {}) {
  data.meta = { ...data.meta, schemaVersion: STORAGE_VERSION, lastUpdated: new Date().toISOString() };
  try { localStorage.setItem(STORE, JSON.stringify(data)); scheduleAutomaticBackup(); if (!options.skipCloudSync) window.VendaMaisCloud?.scheduleSave(data); return true; }
  catch { notify('Não foi possível guardar os dados neste navegador.'); return false; }
}
function notify(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(notify.timer); notify.timer = setTimeout(() => toast.classList.remove('show'), 2800); }
function productById(id) { return data.products.find(item => item.id === id); }
function customerById(id) { return data.customers.find(item => item.id === id); }
function supplierById(id) { return data.suppliers.find(item => item.id === id); }
function userById(id) { return data.users.find(item => item.id === id); }
function locationById(id) { return data.locations.find(location => location.id === id); }
function activeLocations() { return data.locations.filter(location => location.active); }
function currentLocationId() {
  const assigned = currentUser?.locationId;
  if (isSeller() && locationById(assigned)?.active) return assigned;
  return locationById(data.settings.activeLocationId)?.active ? data.settings.activeLocationId : (activeLocations()[0]?.id || data.locations[0]?.id || '');
}
function currentLocation() { return locationById(currentLocationId()); }
function locationName(id) { return locationById(id)?.name || 'Local não definido'; }
function stockAt(product, locationId = currentLocationId()) { return Math.max(0, Number(product?.stockByLocation?.[locationId] || 0)); }
function syncProductStock(product) { product.stock = totalStock(product); return product.stock; }
function setStockAt(product, locationId, value) {
  if (!product || !locationId) return false;
  product.stockByLocation ||= {};
  product.stockByLocation[locationId] = Math.max(0, Number(value || 0));
  syncProductStock(product);
  return true;
}
function changeStock(product, locationId, delta) {
  const next = stockAt(product, locationId) + Number(delta || 0);
  if (next < 0) return false;
  return setStockAt(product, locationId, next);
}
function currentCashSession() { return data.cashSessions.find(session => session.status === 'Aberto' && session.userId === currentUser?.id && session.locationId === currentLocationId()); }
function currentCashForAll(locationId = currentLocationId()) { return data.cashSessions.find(session => session.status === 'Aberto' && session.locationId === locationId); }
const MODULE_CATALOG = Object.freeze([
  { id: 'commerce', name: 'Comércio e vendas', description: 'Ponto de venda, produtos, stock, compras, clientes, caixa e relatórios.', icon: '🛒', status: 'active', entryView: 'dashboard' },
  { id: 'restaurant', name: 'Restaurante e bares', description: 'Mesas, comandas, pedidos e acompanhamento de cozinha. Fecho financeiro integrado em fase seguinte.', icon: '🍽️', status: 'active', entryView: 'restaurant' },
  { id: 'hotel', name: 'Hotelaria', description: 'Quartos, hóspedes, reservas, check-in e check-out.', icon: '🏨', status: 'planned' },
  { id: 'accounting', name: 'Contabilidade', description: 'Partidas dobradas, plano de contas, diário geral, razão, balancete e demonstrações financeiras integradas.', icon: '📊', status: 'active', entryView: 'accounting' },
  { id: 'hr', name: 'Recursos humanos', description: 'Funcionários, presenças, adiantamentos e pagamentos salariais.', icon: '👥', status: 'active', entryView: 'hr' },
  { id: 'logistics', name: 'Transportes e logística', description: 'Entregas, motoristas, viaturas, acompanhamento e custos de transporte.', icon: '🚚', status: 'active', entryView: 'logistics' },
  { id: 'contracts', name: 'Contratos e serviços', description: 'Contratos com clientes e fornecedores, serviços, prazos, renovações e alertas.', icon: '📑', status: 'active', entryView: 'contracts' },
  { id: 'assets', name: 'Activos e manutenção', description: 'Equipamentos, viaturas, mobiliário, garantias, avarias e histórico de manutenção.', icon: '🧰', status: 'active', entryView: 'assets' },
  { id: 'school', name: 'Gestão escolar', description: 'Alunos, turmas, matrículas, avaliações e propinas.', icon: '🎓', status: 'planned' },
  { id: 'health', name: 'Gestão hospitalar', description: 'Pacientes, consultas, agenda e gestão clínica.', icon: '🏥', status: 'planned' }
]);
const ROLE_VIEWS = {
  Administrador: ['modules', 'admin', 'dashboard', 'pos', 'products', 'inventory', 'customers', 'suppliers', 'purchases', 'debts', 'cash', 'documents', 'reports', 'accounting', 'settings', 'restaurant', 'hr', 'logistics', 'contracts', 'assets'],
  Gerente: ['modules', 'dashboard', 'pos', 'products', 'inventory', 'customers', 'suppliers', 'purchases', 'debts', 'cash', 'documents', 'reports', 'accounting', 'restaurant', 'hr', 'logistics', 'contracts', 'assets'],
  Vendedor: ['modules', 'dashboard', 'pos', 'cash', 'documents']
};
function canManage() { return currentUser?.role === 'Administrador' || currentUser?.role === 'Gerente'; }
function isAdministrator() { return currentUser?.role === 'Administrador'; }
function isSeller() { return currentUser?.role === 'Vendedor'; }
function audit(action, detail, metadata = {}) {
  const inferredType = /despesa|custo/i.test(action) ? 'expense' : /venda|devolu|recebimento/i.test(action) ? 'sale' : /produto|stock|inventário|ajuste/i.test(action) ? 'product' : /utilizador|acesso|pin|sessão/i.test(action) ? 'user' : /tesouraria|banco|caixa|pagamento/i.test(action) ? 'treasury' : /compra|fornecedor/i.test(action) ? 'purchase' : '';
  const entry = {
    id: uid('audit'), date: new Date().toISOString(), userId: currentUser?.id || '',
    userName: currentUser?.name || 'Sistema', role: currentUser?.role || 'Sistema',
    locationId: metadata.locationId || currentLocationId(), action, detail,
    entityType: metadata.entityType || inferredType, entityId: metadata.entityId || '',
    severity: metadata.severity || 'info', eventData: metadata.eventData || {}
  };
  data.auditLog.unshift(entry);
  data.auditLog = data.auditLog.slice(0, 1000);
  return entry;
}
function nextReference(prefix, items) { const expression = new RegExp(`^${prefix}-(\\d+)$`); const highest = items.reduce((max, item) => { const match = String(item.reference || '').match(expression); return match ? Math.max(max, Number(match[1])) : max; }, 0); return `${prefix}-${String(highest + 1).padStart(4, '0')}`; }
function saleCustomer(sale) { return sale.customer?.name ? sale.customer : customerSnapshot(customerById(sale.customerId)); }
function saleCustomerName(sale) { return saleCustomer(sale).name || 'Consumidor final'; }
function saleBalanceDue(sale) { return Math.max(0, Number(sale.balanceDue || 0)); }
function categoryList() { return [...new Set(data.products.map(product => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)); }
function saleCost(sale) { return roundMoney((sale.items || []).reduce((total, item) => total + Number(item.cost || 0) * Number(item.quantity || 0), 0)); }
function sum(array, fn) { return array.reduce((total, item) => total + Number(fn(item) || 0), 0); }
function dayStart(value) { return value ? new Date(`${value}T00:00:00`).getTime() : -Infinity; }
function dayEnd(value) { return value ? new Date(`${value}T23:59:59`).getTime() : Infinity; }
function salesBetween(start, end) { return data.sales.filter(sale => { const time = new Date(sale.date).getTime(); return sale.status !== 'Devolvida' && time >= dayStart(start) && time <= dayEnd(end); }); }
function monthStart() { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`; }

function setTitle(view) {
  const titles = { modules: 'Módulos ERP', accounting: 'Contabilidade', admin: 'Painel administrativo', restaurant: 'Restaurante e bares', dashboard: isAdministrator() ? 'Visão geral' : 'Área operacional', pos: 'Nova venda', products: 'Produtos & stock', inventory: 'Inventário', customers: 'Clientes', suppliers: 'Fornecedores', purchases: 'Compras', debts: 'Contas a receber e a pagar', cash: 'Caixa & turnos', documents: 'Documentos comerciais', reports: 'Balanço & relatórios', settings: 'Definições', hr: 'Recursos humanos', logistics: 'Transportes e logística', contracts: 'Contratos e serviços', assets: 'Activos e manutenção' };
  $('#viewTitle').textContent = titles[view];
}
function canAccessView(view) {
  if (!currentUser || !ROLE_VIEWS[currentUser.role]?.includes(view)) return false;
  if (view === 'admin' || view === 'settings') return isAdministrator();
  if (view === 'restaurant' && !(data.settings.enabledModules || ['commerce']).includes('restaurant')) return false;
  if (view === 'accounting' && (!(data.settings.enabledModules || ['commerce']).includes('accounting') || isSeller())) return false;
  if (view === 'logistics' && (!(data.settings.enabledModules || ['commerce']).includes('logistics') || isSeller())) return false;
  if (view === 'contracts' && (!(data.settings.enabledModules || ['commerce']).includes('contracts') || isSeller())) return false;
  if (view === 'assets' && (!(data.settings.enabledModules || ['commerce']).includes('assets') || isSeller())) return false;
  if (currentUser.viewPermissions && Object.hasOwn(currentUser.viewPermissions, view)) return currentUser.viewPermissions[view] === true;
  return true;
}
function applyRoleInterface() {
  const shell = $('.app-shell');
  const workspace = $('#workspaceContext');
  applyLocationAccent();
  const workspaceConfig = {
    Administrador: { key: 'admin', title: 'Área administrativa', description: 'Gestão da empresa, utilizadores, módulos, lojas e controlo financeiro.' },
    Gerente: { key: 'manager', title: 'Área de gestão', description: 'Operação comercial, stock, caixa e relatórios. As definições ficam reservadas ao administrador.' },
    Vendedor: { key: 'seller', title: 'Área do vendedor', description: 'Vendas, caixa próprio e documentos pessoais.' }
  };
  const activeWorkspace = workspaceConfig[currentUser?.role] || workspaceConfig.Vendedor;
  if (shell) shell.dataset.workspace = activeWorkspace.key;
  if (workspace) workspace.innerHTML = `<strong>${activeWorkspace.title}</strong><span>${activeWorkspace.description}</span>`;
  $$('.nav-link').forEach(item => { item.hidden = !canAccessView(item.dataset.view); });
  const dashboardLink = $('.nav-link[data-view="dashboard"]');
  if (dashboardLink) dashboardLink.innerHTML = `<i>▦</i> ${isAdministrator() ? 'Visão geral' : 'Área operacional'}`;
  const navigationGroups = {
    operations: ['dashboard', 'pos', 'cash', 'documents', 'restaurant'],
    management: ['products', 'inventory', 'customers', 'suppliers', 'purchases', 'debts', 'hr', 'logistics', 'contracts', 'assets'],
    analysis: ['reports', 'accounting'],
    administration: ['admin', 'settings']
  };
  for (const [group, views] of Object.entries(navigationGroups)) {
    const label = $(`.nav-label[data-nav-group="${group}"]`);
    if (label) label.hidden = !views.some(canAccessView);
  }
  const role = $('#sessionRole'); if (role && currentUser) role.textContent = currentUser.role;
  const locationSelect = $('#activeLocationSelect');
  if (locationSelect) {
    const locations = activeLocations();
    locationSelect.innerHTML = locations.map(location => `<option value="${location.id}">${escapeHtml(location.name)} · ${escapeHtml(location.type)}</option>`).join('');
    locationSelect.value = currentLocationId();
    locationSelect.disabled = isSeller();
    locationSelect.title = isSeller() ? `O vendedor trabalha no local atribuído: ${locationName(currentLocationId())}.` : 'Seleccione o local de operação.';
  }
  const quickSale = $('#quickSale'); if (quickSale) quickSale.hidden = !canAccessView('pos'); const discountInbox = $('#discountInboxButton'); if (discountInbox) discountInbox.hidden = !isAdministrator();
  const cashMovement = $('#cashMovement'); if (cashMovement) cashMovement.hidden = !canManage();
  const exportDocumentsButton = $('#exportDocuments'); if (exportDocumentsButton) exportDocumentsButton.hidden = !canManage();
}
function showView(view) {
  if (sessionLocked) return accountModal();
  if (!canAccessView(view)) return notify('O seu perfil não tem permissão para abrir esta área.');
  $$('.view').forEach(item => item.classList.remove('active'));
  $(`#${view}View`).classList.add('active');
  $$('.nav-link').forEach(item => item.classList.toggle('active', item.dataset.view === view));
  setTitle(view);
  $('#sidebar').classList.remove('open');
  renderView(view);
}
function renderView(view) {
  if (view === 'modules') renderModuleCatalog();
  if (view === 'admin') renderAdminWorkspace();
  if (view === 'restaurant') renderRestaurant();
  if (view === 'hr') renderHR();
  if (view === 'logistics') renderLogistics();
  if (view === 'contracts') renderContracts();
  if (view === 'assets') renderAssets();
  if (view === 'dashboard') renderDashboard();
  if (view === 'pos') renderPos();
  if (view === 'products') renderProducts();
  if (view === 'inventory') renderInventory();
  if (view === 'customers') renderCustomers();
  if (view === 'suppliers') renderSuppliers();
  if (view === 'purchases') renderPurchases();
  if (view === 'debts') renderDebts();
  if (view === 'cash') renderCash();
  if (view === 'documents') renderDocuments();
  if (view === 'reports') renderReports();
  if (view === 'accounting') renderAccounting();
  if (view === 'settings') renderSettings();
}
function renderAll() { applyBrandTheme(); renderView($('.view.active').id.replace('View', '')); }

function renderAdminWorkspace() {
  if (!isAdministrator()) return notify('Apenas o administrador pode abrir a central administrativa.');
  const host = $('#adminMetrics');
  if (!host) return;
  const activeUsers = data.users.filter(user => user.active).length;
  const activeLocationsCount = activeLocations().length;
  const monthSales = salesBetween(monthStart(), dateISO());
  const monthRevenue = sum(monthSales, sale => sale.total);
  host.innerHTML = [
    ['Utilizadores activos', activeUsers, 'Contas com acesso activo', '♙'],
    ['Locais activos', activeLocationsCount, 'Lojas e armazéns', '⌂'],
    ['Vendas neste mês', monthSales.length, 'Documentos concluídos', '▣'],
    ['Faturação do mês', money(monthRevenue), 'Total com IVA incluído', '↗']
  ].map(([label, value, hint, icon]) => `<article class="metric-card"><div class="metric-top"><span>${escapeHtml(label)}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint">${escapeHtml(hint)}</div></article>`).join('');
}

function renderModuleCatalog() {
  const host = $('#moduleCatalog');
  if (!host) return;
  host.innerHTML = MODULE_CATALOG.map(module => {
    const available = module.status === 'active';
    const status = available ? 'Disponível' : 'Planeado';
    const enabled = (data.settings.enabledModules || ['commerce']).includes(module.id);
    const action = available && enabled
      ? `<button class="btn primary" type="button" data-module-open="${module.id}">Abrir módulo</button>`
      : available ? '<span class="module-status planned">Desactivado nesta empresa</span>' : '<button class="btn secondary" type="button" disabled aria-disabled="true">Em desenvolvimento</button>';
    const toggle = isAdministrator() && available ? `<button class="text-btn" type="button" data-module-toggle="${module.id}">${enabled ? 'Desactivar' : 'Activar'} nesta empresa</button>` : '';
    return `<article class="module-card ${available ? 'is-active' : 'is-planned'}"><div class="module-card-icon" aria-hidden="true">${module.icon}</div><div class="module-card-copy"><span class="module-status ${available ? 'available' : 'planned'}">${available ? (enabled ? 'Disponível nesta empresa' : 'Implementado · desactivado') : status}</span><h3>${escapeHtml(module.name)}</h3><p>${escapeHtml(module.description)}</p></div><div class="module-card-action">${action}${toggle}</div></article>`;
  }).join('');
}
function openModule(moduleId) {
  const module = MODULE_CATALOG.find(item => item.id === moduleId);
  if (!module || module.status !== 'active') return notify('Este módulo ainda não está disponível.');
  if (!(data.settings.enabledModules || ['commerce']).includes(module.id)) return notify('Este módulo está desactivado nesta empresa.');
  if (module.entryView) return showView(module.entryView);
}

function toggleCompanyModule(moduleId) {
  if (!isAdministrator()) return notify('Apenas o administrador pode activar módulos da empresa.');
  const module = MODULE_CATALOG.find(item => item.id === moduleId && item.status === 'active');
  if (!module) return notify('Este módulo ainda não está disponível para activação.');
  data.settings.enabledModules ||= ['commerce'];
  const enabled = data.settings.enabledModules.includes(moduleId);
  data.settings.enabledModules = enabled ? data.settings.enabledModules.filter(key => key !== moduleId) : [...data.settings.enabledModules, moduleId];
  audit(enabled ? 'Módulo desactivado' : 'Módulo activado', module.name);
  saveData(); renderModuleCatalog(); notify(`${module.name}: ${enabled ? 'desactivado' : 'activado'}.`);
}
let restaurantDraftItems = [];

function renderLogistics() {
  const rows = (data.deliveries || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const today = dateISO(0);
  const active = rows.filter(item => !['Entregue','Cancelada','Não entregue'].includes(item.status));
  const done = rows.filter(item => item.status === 'Entregue' && String(item.deliveryDate || '').slice(0,10) === today);
  const host = $('#deliveriesTable'); if (!host) return;
  $('#logisticsMetrics').innerHTML = [['Entregas em aberto', active.length], ['Entregues hoje', done.length], ['Custo de transporte registado', money(sum(rows, item => item.transportCost))]].map(([label,value]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div></article>`).join('');
  host.innerHTML = rows.length ? rows.map(item => {
    const next = ({'Planeada':'Em preparação','Em preparação':'Em trânsito','Em trânsito':'Entregue'})[item.status];
    const sale = data.sales.find(s => s.id === item.saleId);
    return `<tr><td><b>${escapeHtml(item.reference)}</b><br><small>${shortDate(item.deliveryDate)}</small></td><td>${escapeHtml(item.recipient || '—')}<br><small>${escapeHtml(item.phone || '')}</small></td><td>${escapeHtml(item.address || '—')}</td><td>${escapeHtml(item.driver || '—')}<br><small>${escapeHtml(item.vehicle || '')}</small></td><td>${sale ? escapeHtml(sale.reference) : '—'}</td><td class="money">${money(item.transportCost)}</td><td><span class="status ${item.status==='Entregue'?'completed':(['Cancelada','Não entregue'].includes(item.status)?'danger':'pending')}">${escapeHtml(item.status)}</span></td><td>${next ? `<button class="action-btn" data-delivery-next="${escapeHtml(item.id)}">${next}</button>` : '—'} ${!['Entregue','Cancelada','Não entregue'].includes(item.status) ? `<button class="action-btn" data-delivery-fail="${escapeHtml(item.id)}">Não entregue</button>` : ''}</td></tr>`;
  }).join('') : '<tr><td colspan="8">Ainda não existem entregas neste local.</td></tr>';
}
function logisticsDeliveryModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem gerir entregas.');
  const saleOptions = data.sales.filter(s => s.locationId === currentLocationId() && s.status !== 'Devolvida').map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.reference)} · ${escapeHtml(saleCustomerName(s))}</option>`).join('');
  openModal(`${modalHeader('Nova entrega','Registe o destinatário, endereço, motorista e transporte.')}<form id="logisticsDeliveryForm"><div class="modal-form"><label>Venda relacionada (opcional)<select name="saleId"><option value="">Sem venda associada</option>${saleOptions}</select></label><label>Data prevista<input name="deliveryDate" type="date" value="${dateISO(0)}" required /></label><label>Destinatário<input name="recipient" required maxlength="120" /></label><label>Telefone<input name="phone" maxlength="40" /></label><label class="full">Endereço de entrega<input name="address" required maxlength="240" placeholder="Rua, bairro, município" /></label><label>Motorista<input name="driver" maxlength="100" /></label><label>Viatura / matrícula<input name="vehicle" maxlength="80" /></label><label>Custo de transporte (Kz)<input name="transportCost" type="number" min="0" step="0.01" value="0" required /></label><label class="full">Observações<input name="note" maxlength="240" /></label></div><p class="modal-note">O custo fica registado para controlo logístico. Não cria automaticamente uma despesa nem movimenta o caixa, para evitar duplicação contabilística.</p><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Criar entrega</button></div></form>`);
  $('#logisticsDeliveryForm').addEventListener('submit', event => {
    event.preventDefault(); const v = Object.fromEntries(new FormData(event.currentTarget));
    v.recipient = v.recipient.trim(); v.address = v.address.trim(); v.transportCost = Number(v.transportCost);
    if (!v.recipient || !v.address || !Number.isFinite(v.transportCost) || v.transportCost < 0) return notify('Verifique o destinatário, endereço e custo.');
    const sale = data.sales.find(s => s.id === v.saleId); if (sale && !v.phone) v.phone = saleCustomer(sale).phone || '';
    const delivery = { ...v, id: uid('delivery'), reference: nextReference('ENT', data.deliveries || []), locationId: currentLocationId(), status: 'Planeada', createdAt: new Date().toISOString(), createdBy: currentUser.id, history: [{status:'Planeada',date:new Date().toISOString(),userId:currentUser.id}] };
    data.deliveries ||= []; data.deliveries.push(delivery); audit('Entrega criada', `${delivery.reference} · ${delivery.recipient}`, {entityType:'logistics',entityId:delivery.id}); saveData(); closeModal(); renderLogistics(); notify(`Entrega ${delivery.reference} criada.`);
  });
}
function updateDeliveryStatus(id, status) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem actualizar entregas.');
  const item = (data.deliveries || []).find(row => row.id === id && row.locationId === currentLocationId()); if (!item) return;
  const allowed = ({'Planeada':'Em preparação','Em preparação':'Em trânsito','Em trânsito':'Entregue'});
  if (status !== 'Não entregue' && status !== 'Cancelada' && allowed[item.status] !== status) return notify('Esta alteração de estado não é permitida.');
  if (status === 'Não entregue' && !confirm('Confirmar que esta entrega não foi realizada?')) return;
  if (status === 'Cancelada' && !confirm('Confirma cancelar esta entrega?')) return;
  item.status = status; item.history ||= []; item.history.push({status,date:new Date().toISOString(),userId:currentUser.id});
  audit('Estado da entrega actualizado', `${item.reference} · ${status}`, {entityType:'logistics',entityId:item.id}); saveData(); renderLogistics(); notify(`Estado actualizado: ${status}.`);
}

function contractDaysLeft(endDate) {
  if (!endDate) return null;
  const end = new Date(`${endDate}T23:59:59`).getTime();
  return Math.ceil((end - Date.now()) / 86400000);
}
function renderContracts() {
  const rows = (data.contracts || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => String(a.endDate).localeCompare(String(b.endDate)));
  const today = dateISO(0);
  const active = rows.filter(item => item.status === 'Activo' && item.endDate >= today);
  const due = active.filter(item => { const days = contractDaysLeft(item.endDate); return days !== null && days >= 0 && days <= 30; });
  const expired = rows.filter(item => item.status !== 'Encerrado' && item.endDate < today);
  const host = $('#contractsTable'); if (!host) return;
  $('#contractsMetrics').innerHTML = [['Contratos activos', active.length], ['A vencer em 30 dias', due.length], ['Contratos expirados', expired.length], ['Valor contratado', money(sum(active, item => item.amount))]].map(([label,value]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div></article>`).join('');
  $('#contractsAlerts').innerHTML = due.length ? `<div class="contract-alert warning"><b>Atenção:</b> ${due.length} contrato(s) vencem nos próximos 30 dias: ${due.map(item => `${escapeHtml(item.reference)} (${contractDaysLeft(item.endDate)} dia(s))`).join(', ')}.</div>` : '<div class="contract-alert success">Não há contratos activos a vencer nos próximos 30 dias.</div>';
  host.innerHTML = rows.length ? rows.map(item => {
    const days = contractDaysLeft(item.endDate);
    const state = item.status === 'Encerrado' ? 'Encerrado' : days < 0 ? 'Expirado' : days <= 30 ? 'A vencer' : 'Activo';
    return `<tr><td><b>${escapeHtml(item.reference)}</b><br><small>${escapeHtml(item.type)}</small></td><td>${escapeHtml(item.counterparty)}</td><td>${escapeHtml(item.service)}${item.renewals?.length ? `<br><small>${item.renewals.length} renovação(ões)</small>` : ''}</td><td>${shortDate(item.startDate)}<br><small>até ${shortDate(item.endDate)}</small></td><td class="money">${money(item.amount)}</td><td><span class="status ${state==='Activo'?'completed':state==='Encerrado'?'danger':'pending'}">${state}</span></td><td><button class="action-btn" data-contract-renew="${escapeHtml(item.id)}">Renovar</button> <button class="action-btn" data-contract-close="${escapeHtml(item.id)}">Encerrar</button></td></tr>`;
  }).join('') : emptyRow(7, 'Ainda não existem contratos registados.');
}
function contractModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem gerir contratos.');
  openModal(`${modalHeader('Novo contrato','Registe o cliente ou fornecedor, o serviço, o valor e o prazo.')}<form id="contractForm"><div class="modal-form"><label>Tipo de contrato<select name="type"><option>Cliente</option><option>Fornecedor</option><option>Prestação de serviços</option><option>Arrendamento</option><option>Manutenção</option><option>Outro</option></select></label><label>Cliente / fornecedor<input name="counterparty" required maxlength="140" /></label><label class="full">Serviço ou objecto do contrato<input name="service" required maxlength="180" /></label><label>Data de início<input name="startDate" type="date" value="${dateISO(0)}" required /></label><label>Data de fim<input name="endDate" type="date" value="${dateISO(365)}" required /></label><label>Valor do contrato (Kz)<input name="amount" type="number" min="0" step="0.01" value="0" required /></label><label>Periodicidade<select name="frequency"><option>Único</option><option>Mensal</option><option>Trimestral</option><option>Semestral</option><option>Anual</option></select></label><label class="full">Observações<input name="notes" maxlength="400" /></label></div><p class="modal-note">O registo controla o contrato e os seus prazos. Não cria facturas, recebimentos, pagamentos ou despesas automaticamente.</p><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar contrato</button></div></form>`);
  $('#contractForm').addEventListener('submit', event => {
    event.preventDefault(); const v = Object.fromEntries(new FormData(event.currentTarget));
    v.counterparty = v.counterparty.trim(); v.service = v.service.trim(); v.amount = Number(v.amount);
    if (!v.counterparty || !v.service || !Number.isFinite(v.amount) || v.amount < 0 || v.endDate < v.startDate) return notify('Verifique os dados e confirme que a data de fim não é anterior à data de início.');
    const contract = { ...v, id: uid('contract'), reference: nextReference('CTR', data.contracts || []), locationId: currentLocationId(), status: 'Activo', createdAt: new Date().toISOString(), createdBy: currentUser.id, renewals: [] };
    data.contracts ||= []; data.contracts.push(contract); audit('Contrato criado', `${contract.reference} · ${contract.counterparty}`, {entityType:'contract',entityId:contract.id}); saveData(); closeModal(); renderContracts(); notify(`Contrato ${contract.reference} guardado.`);
  });
}
function renewContract(id) {
  if (!canManage()) return notify('Sem permissão para renovar contratos.');
  const item = (data.contracts || []).find(row => row.id === id && row.locationId === currentLocationId()); if (!item || item.status === 'Encerrado') return;
  openModal(`${modalHeader(`Renovar ${escapeHtml(item.reference)}`,'Indique a nova data de fim do contrato.')}<form id="contractRenewForm"><div class="modal-form"><label>Data de fim actual<input value="${escapeHtml(item.endDate)}" disabled /></label><label>Nova data de fim<input name="endDate" type="date" min="${dateISO(1)}" value="${dateISO(365)}" required /></label></div><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Confirmar renovação</button></div></form>`);
  $('#contractRenewForm').addEventListener('submit', event => { event.preventDefault(); const endDate = new FormData(event.currentTarget).get('endDate'); if (endDate <= item.endDate) return notify('A nova data deve ser posterior à data de fim actual.'); item.renewals ||= []; item.renewals.push({previousEndDate:item.endDate,newEndDate:endDate,date:new Date().toISOString(),userId:currentUser.id}); item.endDate = endDate; item.status = 'Activo'; audit('Contrato renovado', `${item.reference} · até ${endDate}`, {entityType:'contract',entityId:item.id}); saveData(); closeModal(); renderContracts(); notify('Contrato renovado com sucesso.'); });
}
function closeContract(id) {
  if (!canManage()) return notify('Sem permissão para encerrar contratos.');
  const item = (data.contracts || []).find(row => row.id === id && row.locationId === currentLocationId()); if (!item || item.status === 'Encerrado') return;
  if (!confirm(`Confirma encerrar o contrato ${item.reference}?`)) return;
  item.status = 'Encerrado'; item.closedAt = new Date().toISOString(); item.closedBy = currentUser.id; audit('Contrato encerrado', item.reference, {entityType:'contract',entityId:item.id}); saveData(); renderContracts(); notify('Contrato encerrado.');
}

function renderAssets() {
  const rows = (data.assets || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => String(a.name).localeCompare(String(b.name)));
  const maintenance = (data.assetMaintenance || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => String(b.date).localeCompare(String(a.date)));
  const active = rows.filter(item => item.status === 'Activo');
  const repair = rows.filter(item => item.status === 'Em manutenção');
  const value = sum(rows.filter(item => item.status !== 'Alienado'), item => item.purchaseValue);
  const host = $('#assetsTable'); if (!host) return;
  $('#assetsMetrics').innerHTML = [['Activos registados', rows.length], ['Em manutenção', repair.length], ['Valor de aquisição', money(value)], ['Manutenções registadas', maintenance.length]].map(([label,v]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${v}</div></article>`).join('');
  host.innerHTML = rows.length ? rows.map(item => `<tr><td><b>${escapeHtml(item.code)}</b><br><small>${escapeHtml(item.name)}</small></td><td>${escapeHtml(item.category)}</td><td>${escapeHtml(item.brand || '—')} ${escapeHtml(item.model || '')}</td><td>${escapeHtml(item.serial || '—')}</td><td>${shortDate(item.purchaseDate)}</td><td class="money">${money(item.purchaseValue)}</td><td><span class="status ${item.status === 'Activo' ? 'completed' : item.status === 'Alienado' ? 'danger' : 'pending'}">${escapeHtml(item.status)}</span></td><td><button class="action-btn" data-asset-maintain="${escapeHtml(item.id)}">Manutenção</button> <button class="action-btn" data-asset-status="${escapeHtml(item.id)}">Estado</button></td></tr>`).join('') : emptyRow(8, 'Ainda não existem activos registados.');
  const history = $('#assetMaintenanceTable');
  history.innerHTML = maintenance.length ? maintenance.map(item => { const asset = rows.find(row => row.id === item.assetId) || (data.assets || []).find(row => row.id === item.assetId); return `<tr><td>${shortDate(item.date)}</td><td>${escapeHtml(asset?.name || 'Activo removido')}</td><td>${escapeHtml(item.type)}</td><td>${escapeHtml(item.description)}</td><td>${escapeHtml(item.technician || '—')}</td><td class="money">${money(item.cost)}</td><td>${escapeHtml(item.status)}</td></tr>`; }).join('') : emptyRow(7, 'Ainda não existem manutenções registadas.');
  const warranty = rows.filter(item => item.warrantyEnd && item.warrantyEnd >= dateISO(0) && item.warrantyEnd <= dateISO(30));
  $('#assetsAlerts').innerHTML = warranty.length ? `<div class="contract-alert warning"><b>Atenção:</b> garantia de ${warranty.length} activo(s) termina nos próximos 30 dias: ${warranty.map(item => `${escapeHtml(item.name)} (${shortDate(item.warrantyEnd)})`).join(', ')}.</div>` : '<div class="contract-alert success">Não há garantias a terminar nos próximos 30 dias.</div>';
}
function assetModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem gerir activos.');
  openModal(`${modalHeader('Novo activo','Registe equipamentos, viaturas, computadores ou mobiliário da empresa.')}<form id="assetForm"><div class="modal-form"><label>Nome do activo<input name="name" required maxlength="120" /></label><label>Categoria<select name="category"><option>Equipamento</option><option>Viatura</option><option>Computador</option><option>Mobiliário</option><option>Máquina</option><option>Imóvel</option><option>Outro</option></select></label><label>Marca<input name="brand" maxlength="80" /></label><label>Modelo<input name="model" maxlength="80" /></label><label>Número de série / matrícula<input name="serial" maxlength="100" /></label><label>Data de aquisição<input name="purchaseDate" type="date" value="${dateISO(0)}" required /></label><label>Valor de aquisição (Kz)<input name="purchaseValue" type="number" min="0" step="0.01" value="0" required /></label><label>Fim da garantia (opcional)<input name="warrantyEnd" type="date" /></label><label class="full">Localização / observações<input name="notes" maxlength="240" /></label></div><p class="modal-note">O valor é para controlo patrimonial. Não cria automaticamente uma despesa ou lançamento contabilístico.</p><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar activo</button></div></form>`);
  $('#assetForm').addEventListener('submit', event => { event.preventDefault(); const v = Object.fromEntries(new FormData(event.currentTarget)); v.name = v.name.trim(); v.purchaseValue = Number(v.purchaseValue); if (!v.name || !Number.isFinite(v.purchaseValue) || v.purchaseValue < 0) return notify('Verifique o nome e o valor do activo.'); const item = { ...v, id: uid('asset'), code: nextReference('ACT', data.assets || []), locationId: currentLocationId(), status: 'Activo', createdAt: new Date().toISOString(), createdBy: currentUser.id }; data.assets ||= []; data.assets.push(item); audit('Activo registado', `${item.code} · ${item.name}`, {entityType:'asset',entityId:item.id}); saveData(); closeModal(); renderAssets(); notify(`Activo ${item.code} registado.`); });
}
function assetMaintenanceModal(id) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem registar manutenção.');
  const item = (data.assets || []).find(row => row.id === id && row.locationId === currentLocationId()); if (!item || item.status === 'Alienado') return;
  openModal(`${modalHeader(`Manutenção · ${escapeHtml(item.name)}`,'Registe uma revisão, reparação ou intervenção.')}<form id="assetMaintenanceForm"><div class="modal-form"><label>Data<input name="date" type="date" value="${dateISO(0)}" required /></label><label>Tipo<select name="type"><option>Preventiva</option><option>Correctiva</option><option>Inspecção</option><option>Reparação</option><option>Revisão</option></select></label><label class="full">Descrição do trabalho<input name="description" required maxlength="240" /></label><label>Técnico / empresa<input name="technician" maxlength="120" /></label><label>Custo (Kz)<input name="cost" type="number" min="0" step="0.01" value="0" required /></label><label>Estado<select name="status"><option>Concluída</option><option>Pendente</option><option>Em curso</option></select></label></div><p class="modal-note">O custo fica no histórico de manutenção e não movimenta automaticamente o caixa nem as despesas.</p><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar manutenção</button></div></form>`);
  $('#assetMaintenanceForm').addEventListener('submit', event => { event.preventDefault(); const v = Object.fromEntries(new FormData(event.currentTarget)); v.description = v.description.trim(); v.cost = Number(v.cost); if (!v.description || !Number.isFinite(v.cost) || v.cost < 0) return notify('Verifique a descrição e o custo.'); const record = { ...v, id: uid('maintenance'), assetId: item.id, locationId: currentLocationId(), createdAt: new Date().toISOString(), createdBy: currentUser.id }; data.assetMaintenance ||= []; data.assetMaintenance.push(record); if (v.status === 'Em curso') item.status = 'Em manutenção'; else if (v.status === 'Concluída' && item.status === 'Em manutenção') item.status = 'Activo'; audit('Manutenção de activo registada', `${item.code} · ${v.type}`, {entityType:'asset',entityId:item.id}); saveData(); closeModal(); renderAssets(); notify('Manutenção registada.'); });
}
function assetStatusModal(id) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem alterar activos.');
  const item = (data.assets || []).find(row => row.id === id && row.locationId === currentLocationId()); if (!item) return;
  openModal(`${modalHeader(`Estado · ${escapeHtml(item.name)}`,'Actualize a situação deste activo.')}<form id="assetStatusForm"><div class="modal-form"><label class="full">Estado<select name="status"><option ${item.status==='Activo'?'selected':''}>Activo</option><option ${item.status==='Em manutenção'?'selected':''}>Em manutenção</option><option ${item.status==='Inactivo'?'selected':''}>Inactivo</option><option ${item.status==='Alienado'?'selected':''}>Alienado</option></select></label></div><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar estado</button></div></form>`);
  $('#assetStatusForm').addEventListener('submit', event => { event.preventDefault(); const status = new FormData(event.currentTarget).get('status'); const previous = item.status; item.status = status; item.updatedAt = new Date().toISOString(); audit('Estado do activo alterado', `${item.code} · ${previous} → ${status}`, {entityType:'asset',entityId:item.id}); saveData(); closeModal(); renderAssets(); notify('Estado do activo actualizado.'); });
}

function renderHR() {
  const employees = (data.employees || []).filter(item => item.locationId === currentLocationId());
  const attendance = data.attendance || []; const payments = data.salaryPayments || [];
  const active = employees.filter(item => item.status !== 'Inactivo');
  const host = $('#hrEmployees'); if (!host) return;
  $('#hrMetrics').innerHTML = [['Funcionários activos', active.length], ['Presenças hoje', attendance.filter(a => a.date === dateISO(0) && a.status === 'Presente' && employees.some(e => e.id === a.employeeId)).length], ['Salários pagos este mês', money(sum(payments.filter(x => x.date?.slice(0,7) === dateISO(0).slice(0,7) && employees.some(e => e.id === x.employeeId)), x => x.amount))]].map(([a,b]) => `<article class="metric-card"><div class="metric-top"><span>${a}</span></div><div class="value">${b}</div></article>`).join('');
  host.innerHTML = employees.length ? employees.map(e => `<tr><td><b>${escapeHtml(e.name)}</b><br><small>${escapeHtml(e.code || '')}</small></td><td>${escapeHtml(e.department || '—')}</td><td>${escapeHtml(e.position || '—')}</td><td>${escapeHtml(e.phone || '—')}</td><td class="money">${money(e.salary || 0)}</td><td><span class="status ${e.status === 'Inactivo' ? 'danger' : 'completed'}">${escapeHtml(e.status || 'Activo')}</span></td><td><button class="action-btn" data-hr-edit="${escapeHtml(e.id)}">Editar</button> <button class="action-btn" data-hr-attend="${escapeHtml(e.id)}">Presença</button> <button class="action-btn" data-hr-pay="${escapeHtml(e.id)}">Pagar</button></td></tr>`).join('') : '<tr><td colspan="7">Ainda não existem funcionários cadastrados.</td></tr>';
  const history = $('#hrHistory'); if (history) history.innerHTML = [...payments].filter(x => employees.some(e => e.id === x.employeeId)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).map(x=>`<tr><td>${shortDate(x.date)}</td><td>${escapeHtml(employees.find(e=>e.id===x.employeeId)?.name || '—')}</td><td>${escapeHtml(x.type || 'Salário')}</td><td class="money">${money(x.amount)}</td><td>${escapeHtml(x.note || '—')}</td></tr>`).join('') || '<tr><td colspan="5">Sem pagamentos registados.</td></tr>';
}
function hrEmployeeModal(employee=null) {
  if (!isAdministrator()) return notify('Apenas o Administrador pode cadastrar ou editar funcionários.');
  const e=employee || {}; openModal(`${modalHeader(employee?'Editar funcionário':'Novo funcionário','Dados de identificação e remuneração.')}<form id="hrEmployeeForm"><div class="modal-form"><label>Nome completo<input name="name" required value="${escapeHtml(e.name||'')}" /></label><label>Código interno<input name="code" value="${escapeHtml(e.code||'')}" /></label><label>Departamento<input name="department" value="${escapeHtml(e.department||'')}" /></label><label>Função / cargo<input name="position" value="${escapeHtml(e.position||'')}" /></label><label>Telefone<input name="phone" value="${escapeHtml(e.phone||'')}" /></label><label>Data de admissão<input name="hireDate" type="date" value="${escapeHtml(e.hireDate||dateISO(0))}" /></label><label>Salário base (Kz)<input name="salary" type="number" min="0" step="0.01" required value="${Number(e.salary||0)}" /></label><label>Estado<select name="status"><option ${e.status!=='Inactivo'?'selected':''}>Activo</option><option ${e.status==='Inactivo'?'selected':''}>Inactivo</option></select></label></div><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar funcionário</button></div></form>`);
  $('#hrEmployeeForm').addEventListener('submit',ev=>{ev.preventDefault();const v=Object.fromEntries(new FormData(ev.currentTarget));v.name=v.name.trim();v.salary=Number(v.salary);if(!v.name||!Number.isFinite(v.salary)||v.salary<0)return notify('Verifique o nome e o salário.');if(employee){Object.assign(employee,v);audit('Funcionário actualizado',employee.name,{entityType:'hr',entityId:employee.id});}else{const created={id:uid('emp'),locationId:currentLocationId(),createdAt:new Date().toISOString(),...v};data.employees.push(created);audit('Funcionário criado',created.name,{entityType:'hr',entityId:created.id});}saveData();closeModal();renderHR();});
}
function hrRecordModal(employee,kind){
 if(!employee)return; const isAttend=kind==='attendance';
 if(isAttend){const today=dateISO(0);const existing=(data.attendance||[]).find(a=>a.employeeId===employee.id&&a.date===today);if(existing)return notify('A presença de hoje já foi registada para este funcionário.');openModal(`${modalHeader('Registar presença',employee.name)}<form id="hrActionForm"><div class="modal-form"><label>Data<input name="date" type="date" required value="${today}" /></label><label>Estado<select name="status"><option>Presente</option><option>Falta</option><option>Férias</option><option>Licença</option></select></label><label class="full">Observação<input name="note" /></label></div><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar presença</button></div></form>`);
 }else{openModal(`${modalHeader('Registar pagamento salarial',employee.name)}<form id="hrActionForm"><div class="modal-form"><label>Data<input name="date" type="date" required value="${dateISO(0)}" /></label><label>Tipo<select name="type"><option>Salário</option><option>Adiantamento</option><option>Prémio</option><option>Outro</option></select></label><label>Valor pago (Kz)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Meio de pagamento<select name="payment"><option>Dinheiro</option><option>Transferência bancária</option><option>Multicaixa</option></select></label><label class="full">Observação<input name="note" /></label></div><p class="report-help">Registe apenas o valor efectivamente pago. Este registo de RH não lança automaticamente uma despesa contabilística para evitar duplicação.</p><div class="modal-footer"><button type="button" class="btn secondary" data-close-modal>Cancelar</button><button class="btn primary">Guardar pagamento</button></div></form>`);}
 $('#hrActionForm').addEventListener('submit',ev=>{ev.preventDefault();const v=Object.fromEntries(new FormData(ev.currentTarget));if(isAttend){data.attendance.push({id:uid('att'),employeeId:employee.id,locationId:currentLocationId(),...v,createdBy:currentUser.id,createdAt:new Date().toISOString()});audit('Presença registada',`${employee.name} · ${v.status}`,{entityType:'hr',entityId:employee.id});}else{v.amount=Number(v.amount);if(!(v.amount>0))return notify('Indique um valor válido.');data.salaryPayments.push({id:uid('pay'),employeeId:employee.id,locationId:currentLocationId(),...v,createdBy:currentUser.id,createdAt:new Date().toISOString()});audit('Pagamento salarial registado',`${employee.name} · ${money(v.amount)}`,{entityType:'hr',entityId:employee.id});}saveData();closeModal();renderHR();});
}

function renderRestaurant() {
  if (!canAccessView('restaurant') || !(data.settings.enabledModules || []).includes('restaurant')) return notify('O módulo Restaurante está indisponível para esta empresa ou perfil.');
  const locationId = currentLocationId();
  const tables = data.restaurantTables.filter(table => table.active && table.locationId === locationId);
  const orders = data.restaurantOrders.filter(order => order.locationId === locationId && !['Servido', 'Cancelado'].includes(order.status));
  const host = $('#restaurantTables'); const orderHost = $('#restaurantOrders');
  if (!host || !orderHost) return;
  host.innerHTML = tables.length ? tables.map(table => {
    const order = orders.find(item => item.tableId === table.id);
    const status = order?.status || table.status;
    return `<article class="restaurant-table-card status-${status.toLowerCase().replaceAll(' ', '-')}" data-table-card="${escapeHtml(table.id)}"><div class="restaurant-table-top"><span class="restaurant-table-icon">▦</span><span class="module-status ${status === 'Livre' ? 'available' : 'planned'}">${escapeHtml(status)}</span></div><h3>${escapeHtml(table.name)}</h3><p>${table.capacity} lugares · ${escapeHtml(locationName(table.locationId))}</p><div class="inline-actions"><button class="btn primary" type="button" data-restaurant-order="${escapeHtml(table.id)}">${order ? 'Abrir comanda' : 'Nova comanda'}</button>${!order ? `<button class="btn secondary" type="button" data-table-status="${escapeHtml(table.id)}">Reservar</button>` : ''}</div></article>`;
  }).join('') : '<div class="empty-state">Ainda não existem mesas neste local. Crie a primeira mesa para começar.</div>';
  orderHost.innerHTML = orders.length ? orders.map(order => `<article class="restaurant-order-row"><div><b>${escapeHtml(tables.find(table => table.id === order.tableId)?.name || 'Mesa removida')}</b><span>${escapeHtml(order.reference || order.id)} · ${order.items.length} linha(s) · ${escapeHtml(order.status)}</span></div><div class="inline-actions">${order.status === 'Recebido' ? `<button class="action-btn" data-order-state="Em preparação" data-order-id="${escapeHtml(order.id)}">Enviar cozinha</button>` : ''}${order.status === 'Em preparação' ? `<button class="action-btn" data-order-state="Pronto" data-order-id="${escapeHtml(order.id)}">Marcar pronto</button>` : ''}${order.status === 'Pronto' ? `<button class="action-btn" data-order-state="Servido" data-order-id="${escapeHtml(order.id)}">Servido</button>` : ''}</div></article>`).join('') : '<div class="empty-state">Não existem comandas activas.</div>';
  const createButton = $('#newRestaurantTable'); if (createButton) createButton.hidden = !canManage();
}
function restaurantTableModal() {
  if (!canManage()) return notify('Apenas gerente ou administrador pode gerir mesas.');
  openModal(`${modalHeader('Nova mesa', 'Crie uma mesa para o local de operação actual.')}<form id="restaurantTableForm"><div class="modal-form"><label>Nome / número<input name="name" required maxlength="40" placeholder="Ex.: Mesa 01" /></label><label>Capacidade<input name="capacity" type="number" min="1" max="50" value="4" required /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Criar mesa</button></div></form>`);
  $('#restaurantTableForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const name = values.name.trim(); if (!name) return notify('Indique o nome da mesa.'); if (data.restaurantTables.some(table => table.active && table.locationId === currentLocationId() && table.name.toLowerCase() === name.toLowerCase())) return notify('Já existe uma mesa com esse nome neste local.'); data.restaurantTables.push({ id: uid('table'), name, capacity: Math.max(1, Number(values.capacity || 4)), locationId: currentLocationId(), status: 'Livre', active: true, createdAt: new Date().toISOString() }); audit('Mesa criada', name); saveData(); closeModal(); renderRestaurant(); });
}
function restaurantOrderModal(tableId) {
  const table = data.restaurantTables.find(item => item.id === tableId && item.active && item.locationId === currentLocationId());
  if (!table) return notify('Mesa não encontrada neste local.');
  if (!canAccessView('restaurant')) return notify('Sem autorização para abrir comandas.');
  let order = data.restaurantOrders.find(item => item.tableId === tableId && !['Servido', 'Cancelado'].includes(item.status));
  if (order) {
    openModal(`${modalHeader(`Comanda · ${table.name}`, `Estado: ${order.status}. A comanda fica guardada neste equipamento e sincroniza com o estado da empresa quando a ligação online está activa.`)}<div class="restaurant-order-lines">${order.items.map(line => `<div class="restaurant-order-line"><b>${escapeHtml(line.name)}</b><span>${number(line.quantity)} × ${money(line.price)}</span></div>`).join('')}</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button>${order.status === 'Recebido' ? `<button class="btn primary" type="button" data-order-state="Em preparação" data-order-id="${escapeHtml(order.id)}">Enviar para cozinha</button>` : ''}</div>`);
    return;
  }
  restaurantDraftItems = [];
  const productOptions = data.products.filter(product => stockAt(product) > 0).map(product => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} · ${money(product.price)}</option>`).join('');
  openModal(`${modalHeader(`Nova comanda · ${table.name}`, 'Registe os artigos pedidos. O stock e a faturação não são movimentados nesta fase; o fecho integrado será activado após validação transaccional.') }<form id="restaurantOrderForm"><div class="modal-form"><label class="full">Produto<select id="restaurantProduct" required>${productOptions}</select></label><label>Quantidade<input id="restaurantQuantity" type="number" min="1" step="1" value="1" required /></label><div class="form-action"><button class="btn secondary" id="addRestaurantItem" type="button">Adicionar artigo</button></div></div><div id="restaurantDraftList" class="restaurant-order-lines"><div class="empty-state">Adicione os artigos da comanda.</div></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar comanda</button></div></form>`);
  const drawDraft = () => { const host = $('#restaurantDraftList'); if (host) host.innerHTML = restaurantDraftItems.length ? restaurantDraftItems.map(item => `<div class="restaurant-order-line"><b>${escapeHtml(item.name)} × ${number(item.quantity)}</b><span>${money(item.price * item.quantity)}</span></div>`).join('') : '<div class="empty-state">Adicione os artigos da comanda.</div>'; };
  $('#addRestaurantItem').addEventListener('click', () => { const product = productById($('#restaurantProduct').value); const quantity = Math.max(1, Math.floor(Number($('#restaurantQuantity').value || 1))); if (!product) return notify('Seleccione um produto.'); if (quantity > stockAt(product)) return notify('Quantidade superior ao stock disponível neste local.'); const existing = restaurantDraftItems.find(item => item.productId === product.id); if (existing) { if (existing.quantity + quantity > stockAt(product)) return notify('Quantidade total superior ao stock disponível.'); existing.quantity += quantity; } else restaurantDraftItems.push({ productId: product.id, name: product.name, quantity, price: Number(product.price), cost: Number(product.cost || 0) }); drawDraft(); });
  $('#restaurantOrderForm').addEventListener('submit', event => { event.preventDefault(); if (!restaurantDraftItems.length) return notify('Adicione pelo menos um artigo.'); const created = { id: uid('order'), reference: nextReference('CMD', data.restaurantOrders), tableId, locationId: currentLocationId(), items: restaurantDraftItems.map(item => ({ ...item })), status: 'Recebido', createdAt: new Date().toISOString(), createdBy: currentUser?.id || '' }; data.restaurantOrders.push(created); table.status = 'Ocupada'; audit('Comanda criada', `${table.name} · ${created.reference}`); saveData(); restaurantDraftItems = []; closeModal(); renderRestaurant(); notify(`Comanda ${created.reference} enviada para a operação.`); });
}
function updateRestaurantOrder(orderId, status) {
  const order = data.restaurantOrders.find(item => item.id === orderId && item.locationId === currentLocationId());
  if (!order || !['Em preparação', 'Pronto', 'Servido'].includes(status)) return notify('Comanda não encontrada ou estado inválido.');
  if (status === 'Em preparação' && !canManage()) return notify('Apenas gerente ou administrador pode enviar comandas para a cozinha.');
  order.status = status;
  const table = data.restaurantTables.find(item => item.id === order.tableId);
  if (table && status === 'Servido') table.status = 'Livre';
  audit('Estado da comanda alterado', `${order.reference} · ${status}`); saveData(); renderRestaurant();
}
function toggleRestaurantTableStatus(tableId) {
  if (!canManage()) return notify('Apenas gerente ou administrador pode reservar mesas.');
  const table = data.restaurantTables.find(item => item.id === tableId && item.locationId === currentLocationId());
  if (!table) return;
  table.status = table.status === 'Reservada' ? 'Livre' : 'Reservada'; audit('Estado da mesa alterado', `${table.name} · ${table.status}`); saveData(); renderRestaurant();
}

function renderDashboard() {
  if (isSeller()) return renderSellerDashboard();
  const welcomeTitle = $('#dashboardView .welcome-row h2');
  const welcomeDescription = $('#dashboardView .welcome-row p');
  if (welcomeTitle) welcomeTitle.textContent = `Área operacional · ${currentUser?.name || 'Equipa'}`;
  if (welcomeDescription) welcomeDescription.textContent = 'Acompanhe as vendas, o stock, o caixa e as tarefas da loja.';
  const stockPanel = $('#lowStockList')?.closest('article'); if (stockPanel) stockPanel.hidden = false;
  const reportLink = $('#recentSales')?.closest('article')?.querySelector('[data-go="reports"]'); if (reportLink) reportLink.hidden = false;
  const today = dateISO(); const start = monthStart();
  const locationId = currentLocationId(); const low = data.products.filter(product => stockAt(product, locationId) <= product.minStock);
  const todaySales = salesBetween(today, today).filter(sale => sale.locationId === locationId); const monthly = salesBetween(start, today).filter(sale => sale.locationId === locationId);
  const totalStock = sum(data.products, product => stockAt(product, locationId) * product.cost);
  const income = sum(monthly, sale => sale.total);
  const monthReport = calculateReport(start, today, locationId);
  const openCash = data.cashSessions.filter(session => session.status === 'Aberto' && session.locationId === locationId);
  const expectedCash = sum(openCash, session => cashSessionAmounts(session).expected);
  $('#metrics').innerHTML = [
    ['Vendas de hoje', money(sum(todaySales, sale => sale.total)), `${todaySales.length} transação${todaySales.length === 1 ? '' : 'ões'} concluídas`, '◷', 'positive'],
    ['Faturação do mês', money(income), `${monthly.length} vendas registadas`, '↗', 'positive'],
    ['Resultado estimado', monthReport.costIssues ? 'Por apurar' : money(monthReport.profit), monthReport.costIssues ? `${monthReport.costIssues} inconsistência(s) financeira(s)` : 'Após custos e despesas', '◇', monthReport.costIssues ? 'warning' : (monthReport.profit < 0 ? 'warning' : 'positive')],
    ['Dinheiro nos caixas abertos', money(expectedCash), openCash.length ? `${openCash.length} turno(s) aberto(s) · valor esperado` : 'Nenhum turno aberto', '▤', openCash.length ? 'positive' : ''],
    ['Valor do stock', money(totalStock), `${number(sum(data.products, product => stockAt(product, locationId)))} un. em ${locationName(locationId)}`, '◈', ''],
    ['Stock reduzido', low.length, low.length ? 'Requer reposição' : 'Todos os níveis estão bons', '⚠', low.length ? 'warning' : 'positive']
  ].map(([label, value, hint, icon, kind]) => `<article class="metric-card" title="${escapeHtml(label)}"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  const dayData = Array.from({ length: 7 }, (_, index) => { const offset = index - 6; const date = dateISO(offset); return { date, value: sum(salesBetween(date, date).filter(sale => sale.locationId === locationId), sale => sale.total), label: new Intl.DateTimeFormat('pt-PT', { weekday: 'short' }).format(new Date(`${date}T12:00:00`)).replace('.', '') }; });
  const max = Math.max(...dayData.map(item => item.value), 1);
  $('#weekTotal').textContent = money(sum(dayData, item => item.value));
  $('#salesChart').innerHTML = dayData.map((item, index) => `<div class="bar-col"><span class="bar-value">${item.value ? number(item.value / 1000) + ' mil' : '—'}</span><div class="bar ${index === 6 ? 'today' : ''}" style="height:${Math.max(4, item.value / max * 100)}%"></div><span class="bar-label">${item.label}</span></div>`).join('');
  $('#lowStockList').innerHTML = low.length ? low.sort((a,b) => stockAt(a, locationId) - stockAt(b, locationId)).slice(0, 5).map((product, index) => `<div class="compact-item"><span class="mini-icon">${icons[index % icons.length]}</span><div class="item-main"><b>${escapeHtml(product.name)}</b><span>Limite: ${number(product.minStock)} un.</span></div><span class="stock-pill">${number(stockAt(product, locationId))} un.</span></div>`).join('') : '<div class="empty-state">O stock deste local está dentro dos níveis definidos.</div>';
  const recent = [...data.sales].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  $('#recentSales').innerHTML = recent.length ? recent.map(sale => `<tr><td><b>${sale.reference}</b><br><small class="muted">${shortDate(sale.date)}</small></td><td>${escapeHtml(saleCustomerName(sale))}</td><td class="money"><b>${money(sale.total)}</b></td><td><span class="status ${saleBalanceDue(sale) ? 'pending' : 'completed'}">${saleBalanceDue(sale) ? 'Em dívida' : 'Pago'}</span></td></tr>`).join('') : emptyRow(4);
  const costs = sum(monthly, saleCost); const tax = sum(monthly, sale => sale.tax);
  const receivable = sum(monthly, saleBalanceDue);
  $('#financialSummary').innerHTML = summaryRows([['Faturação (com IVA)', money(income)], ['IVA incluído', `− ${money(tax)}`], ['Vendas sem IVA', money(income - tax)], ['Valores por receber', money(receivable)], ['Custo dos produtos vendidos', `− ${money(costs)}`], ['Despesas operacionais', `− ${money(monthReport.operatingCosts)}`], [monthReport.costIssues ? 'Resultado (por apurar)' : 'Resultado líquido estimado', monthReport.costIssues ? 'Por apurar' : money(monthReport.profit), true]]);
  const todayPanel = $('#storeTodayPanel'); const todayTable = $('#storeTodayTable');
  if (todayPanel && todayTable) {
    const canSeeAllStores = canManage();
    todayPanel.hidden = !canSeeAllStores;
    if (canSeeAllStores) {
      const rows = data.locations.filter(location => location.type === 'Loja' && location.active).map(location => {
        const storeSales = salesBetween(today, today).filter(sale => sale.locationId === location.id);
        const last = [...storeSales].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        return { location, sales: storeSales, total: sum(storeSales, sale => sale.total), last };
      }).sort((a, b) => b.total - a.total || a.location.name.localeCompare(b.location.name));
      todayTable.innerHTML = rows.length ? rows.map(row => `<tr><td><b>${escapeHtml(row.location.name)}</b><br><small class="muted">${escapeHtml(row.location.address || 'Sem morada registada')}</small></td><td>${row.sales.length}</td><td class="money"><b>${money(row.total)}</b></td><td>${row.last ? `${escapeHtml(row.last.reference)}<br><small class="muted">${fullDate(row.last.date)}</small>` : '<span class="muted">Sem vendas hoje</span>'}</td></tr>`).join('') : emptyRow(4, 'Não existem lojas activas para apresentar.');
    }
  }
  renderOperationalControl(today, start);
}
function renderSellerDashboard() {
  const today = dateISO();
  const start = monthStart();
  const ownSales = data.sales.filter(sale => sale.operatorId === currentUser.id && sale.status !== 'Devolvida');
  const todaySales = ownSales.filter(sale => String(sale.date || '').slice(0, 10) === today);
  const monthlySales = ownSales.filter(sale => String(sale.date || '').slice(0, 10) >= start && String(sale.date || '').slice(0, 10) <= today);
  const todayTotal = sum(todaySales, sale => sale.total);
  const monthTotal = sum(monthlySales, sale => sale.total);
  const average = monthlySales.length ? monthTotal / monthlySales.length : 0;
  const session = currentCashSession();
  const cash = cashSessionAmounts(session);
  const metricRows = [
    ['Vendas de hoje', todaySales.length, 'Operações concluídas hoje', '▣', todaySales.length ? 'positive' : ''],
    ['Faturação de hoje', money(todayTotal), 'Total das suas vendas hoje', '↗', todayTotal ? 'positive' : ''],
    ['Faturação do mês', money(monthTotal), `${monthlySales.length} venda(s) no período`, '◷', monthTotal ? 'positive' : ''],
    ['Ticket médio', money(average), 'Média por venda neste mês', '◈', ''],
    ['Estado do meu caixa', session ? 'Aberto' : 'Fechado', session ? `Esperado: ${money(cash.expected)}` : 'Abra o seu turno para começar', '▤', session ? 'positive' : 'warning']
  ];
  $('#metrics').innerHTML = metricRows.map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');

  const dayData = Array.from({ length: 7 }, (_, index) => {
    const date = dateISO(index - 6);
    const value = sum(ownSales.filter(sale => String(sale.date || '').slice(0, 10) === date), sale => sale.total);
    const label = new Intl.DateTimeFormat('pt-PT', { weekday: 'short' }).format(new Date(`${date}T12:00:00`)).replace('.', '');
    return { date, value, label };
  });
  const max = Math.max(...dayData.map(item => item.value), 1);
  $('#weekTotal').textContent = money(sum(dayData, item => item.value));
  $('#salesChart').innerHTML = dayData.map((item, index) => `<div class="bar-col"><span class="bar-value">${item.value ? number(item.value / 1000) + ' mil' : '—'}</span><div class="bar ${index === 6 ? 'today' : ''}" style="height:${Math.max(4, item.value / max * 100)}%"></div><span class="bar-label">${item.label}</span></div>`).join('');

  const recent = [...ownSales].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  $('#recentSales').innerHTML = recent.length ? recent.map(sale => `<tr><td><b>${escapeHtml(sale.reference || '—')}</b><br><small class="muted">${shortDate(sale.date)}</small></td><td>${escapeHtml(saleCustomerName(sale))}</td><td class="money"><b>${money(sale.total)}</b></td><td><span class="status ${saleBalanceDue(sale) ? 'pending' : 'completed'}">${saleBalanceDue(sale) ? 'Em dívida' : 'Pago'}</span></td></tr>`).join('') : emptyRow(4, 'Ainda não existem vendas associadas à sua conta.');
  $('#financialSummary').innerHTML = summaryRows([
    ['Faturação de hoje', money(todayTotal)],
    ['Vendas concluídas hoje', String(todaySales.length)],
    ['Faturação do mês', money(monthTotal)],
    ['Valor por receber', money(sum(monthlySales, saleBalanceDue))],
    ['Ticket médio', money(average), true]
  ]);

  const title = $('#dashboardView .welcome-row h2');
  const description = $('#dashboardView .welcome-row p');
  if (title) title.textContent = `Olá, ${currentUser.name.split(' ')[0]}`;
  if (description) description.textContent = 'Acompanhe o seu desempenho e as suas vendas.';
  const stockPanel = $('#lowStockList')?.closest('article');
  if (stockPanel) stockPanel.hidden = true;
  const storePanel = $('#storeTodayPanel');
  if (storePanel) storePanel.hidden = true;
  const operationalPanel = $('#operationalControlPanel');
  if (operationalPanel) operationalPanel.hidden = true;
  const recentTitle = $('#recentSales')?.closest('article')?.querySelector('h3');
  if (recentTitle) recentTitle.textContent = 'As minhas vendas recentes';
  const recentDescription = $('#recentSales')?.closest('article')?.querySelector('p');
  if (recentDescription) recentDescription.textContent = 'Apenas operações registadas na sua conta.';
  const reportLink = $('#recentSales')?.closest('article')?.querySelector('[data-go="reports"]');
  if (reportLink) reportLink.hidden = true;
}

function renderOperationalControl(today, monthStartDate) {
  let panel = $('#operationalControlPanel');
  if (!panel) {
    $('#dashboardView').insertAdjacentHTML('beforeend', '<article class="panel operational-control" id="operationalControlPanel"><div class="panel-head"><div><h3>Controlo operacional</h3><p>Alertas, caixa e metas das lojas.</p></div></div><div class="dashboard-grid control-grid"><div id="operationalAlerts" class="summary-list"></div><div id="storeGoals" class="summary-list"></div></div></article>');
    panel = $('#operationalControlPanel');
  }
  panel.hidden = !canManage();
  if (!canManage()) return;
  const openCash = data.cashSessions.filter(session => session.status === 'Aberto');
  const overdue = data.sales.filter(sale => saleBalanceDue(sale) > 0 && sale.dueDate && sale.dueDate < today && sale.status !== 'Devolvida');
  const allLow = data.locations.filter(location => location.active).reduce((count, location) => count + data.products.filter(product => stockAt(product, location.id) <= product.minStock).length, 0);
  const pending = window.VendaMaisCloud?.pendingCount?.() || 0;
  const missingSaleCosts = data.sales.reduce((count, sale) => count + sale.items.filter(item => { const cost = Number(item.cost); const price = Number(item.price); return !Number.isFinite(cost) || cost <= 0 || (price > 0 && cost < price * 0.01); }).length, 0);
  const productsWithoutCost = data.products.filter(product => { const cost = Number(product.cost); const price = Number(product.price); return !Number.isFinite(cost) || cost <= 0 || (price > 0 && cost < price * 0.01); }).length;
  $('#operationalAlerts').innerHTML = summaryRows([
    ['Caixas abertos', `${openCash.length} turno${openCash.length === 1 ? '' : 's'}`, openCash.length > 0],
    ['Documentos vencidos', `${overdue.length} em cobrança`, overdue.length > 0],
    ['Alertas de stock', `${allLow} referência${allLow === 1 ? '' : 's'}`, allLow > 0],
    ['Produtos sem custo de compra', `${productsWithoutCost} produto(s)`, productsWithoutCost > 0],
    ['Vendas com custo por confirmar', `${missingSaleCosts} linha(s)`, missingSaleCosts > 0],
    ['Vendas por sincronizar', `${pending} pendente${pending === 1 ? '' : 's'}`, pending > 0]
  ]);
  const stores = data.locations.filter(location => location.type === 'Loja' && location.active);
  $('#storeGoals').innerHTML = stores.length ? stores.map(location => {
    const todayRevenue = sum(salesBetween(today, today).filter(sale => sale.locationId === location.id), sale => sale.total);
    const monthRevenue = sum(salesBetween(monthStartDate, today).filter(sale => sale.locationId === location.id), sale => sale.total);
    const daily = Number(location.dailyTarget || 0); const monthly = Number(location.monthlyTarget || 0);
    const dailyText = daily ? `${money(todayRevenue)} / ${money(daily)}` : `${money(todayRevenue)} hoje`;
    const monthlyText = monthly ? `${money(monthRevenue)} / ${money(monthly)}` : `${money(monthRevenue)} no mês`;
    return `<div class="goal-row"><b>${escapeHtml(location.name)}</b><span>Diária: ${dailyText}</span><span>Mensal: ${monthlyText}</span></div>`;
  }).join('') : '<div class="empty-state">Crie uma loja para acompanhar metas.</div>';
}
function summaryRows(rows) { return rows.map(([label, value, total]) => `<div class="summary-row ${total ? 'total' : ''}"><span>${label}</span><strong>${value}</strong></div>`).join(''); }

function renderPos() {
  const categorySelect = $('#posCategory'); const previousCategory = categorySelect.value;
  categorySelect.innerHTML = '<option value="">Todas as categorias</option>' + categoryList().map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
  categorySelect.value = previousCategory;
  const customerSelect = $('#saleCustomer'); const previousCustomer = customerSelect.value;
  customerSelect.innerHTML = '<option value="">Consumidor final</option>' + [...data.customers].sort((a,b) => a.name.localeCompare(b.name)).map(customer => `<option value="${customer.id}">${escapeHtml(customer.name)}${customer.type === 'Empresa' ? ' · Empresa' : ''}</option>`).join('');
  customerSelect.value = data.customers.some(customer => customer.id === previousCustomer) ? previousCustomer : '';
  $('#posLocationLabel').textContent = `${currentLocation()?.type || 'Local'}: ${locationName(currentLocationId())}`;
  renderSaleCustomerInfo();
  renderPosProducts(); renderCart();
}
function renderSaleCustomerInfo() {
  const customer = customerById($('#saleCustomer').value);
  const info = $('#saleCustomerInfo'); const edit = $('#editSaleCustomer');
  if (!customer) {
    info.innerHTML = '<span class="customer-info-muted">Venda a consumidor final. Cadastre um cliente para guardar nome, contacto e dados fiscais.</span>';
    edit.hidden = true;
    return;
  }
  const identity = customer.type === 'Empresa' ? 'Empresa' : 'Cliente particular';
  info.innerHTML = `<div><span class="customer-type-tag">${identity}</span><strong>${escapeHtml(customer.name)}</strong></div><span>${customer.nif ? `NIF: ${escapeHtml(customer.nif)}` : 'Sem NIF registado'}${customer.phone ? ` · ${escapeHtml(customer.phone)}` : ''}</span>`;
  edit.hidden = false;
}
function renderPosProducts() {
  const search = $('#productSearch').value.trim().toLowerCase(); const category = $('#posCategory').value;
  const locationId = currentLocationId(); const products = data.products.filter(product => (!category || product.category === category) && (!search || `${product.name} ${product.code} ${product.barcode || ''}`.toLowerCase().includes(search)));
  $('#posProducts').innerHTML = products.length ? products.map((product, index) => { const available = stockAt(product, locationId); return `<button class="product-card ${available <= 0 ? 'sold-out' : ''}" data-add-product="${product.id}" ${available <= 0 ? 'disabled' : ''}><span class="product-image">${icons[index % icons.length]}</span><b>${escapeHtml(product.name)}</b><span class="code">${escapeHtml(product.code)}${product.barcode ? ` · ${escapeHtml(product.barcode)}` : ''}</span><footer><strong>${money(product.price)}</strong><small>${number(available)} ${escapeHtml(product.unit || 'un.')}</small></footer></button>`; }).join('') : '<div class="empty-state">Nenhum produto encontrado.</div>';
  updateProductScrollControls();
}
function updateProductScrollControls() {
  const scroller = $('#productScroll'); if (!scroller) return;
  const up = $('#productsScrollUp'); const down = $('#productsScrollDown');
  const canScroll = scroller.scrollHeight > scroller.clientHeight + 2;
  if (up) { up.disabled = !canScroll || scroller.scrollTop <= 2; up.hidden = !canScroll; }
  if (down) { down.disabled = !canScroll || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2; down.hidden = !canScroll; }
}
function scrollProducts(direction) {
  const scroller = $('#productScroll'); if (!scroller) return;
  scroller.scrollBy({ top: direction * Math.max(220, scroller.clientHeight * .72), behavior: 'smooth' });
  window.setTimeout(updateProductScrollControls, 260);
}
function cartNumbers() {
  return window.VendaMaisFinance.calculateCartTotals(cart, isSeller() ? 0 : Number($('#saleDiscount')?.value || 0), Number(data.settings.taxRate || 0));
}
function renderCart() {
  const count = sum(cart, item => item.quantity); $('#cartCount').textContent = `${count} artigo${count === 1 ? '' : 's'}`;
  $('#cartItems').innerHTML = cart.length ? cart.map(item => `<div class="cart-item"><div><b>${escapeHtml(item.name)}</b><small>${money(item.price)} cada${Number(item.discountPct || 0) ? ` · desconto aprovado ${number(item.discountPct)}%` : ''}${item.discountRequestStatus === 'Pendente' ? ' · pedido pendente' : ''}</small></div><div class="cart-item-right"><strong>${money(Number(item.price) * Number(item.quantity) - Number(item.price) * Number(item.quantity) * Number(item.discountPct || 0) / 100)}</strong><div class="quantity"><button data-cart-change="${item.productId}" data-change="-1">−</button><span>${number(item.quantity)}</span><button data-cart-change="${item.productId}" data-change="1">+</button></div></div></div>`).join('') : '<div class="empty-cart">O carrinho está vazio.<br><small>Escolha produtos ao lado.</small></div>';
  const totals = cartNumbers(); $('#cartSubtotal').textContent = money(totals.subtotal); $('#cartTax').textContent = money(totals.tax); $('#cartTotal').textContent = money(totals.total); $('#taxRateLabel').textContent = `${number(data.settings.taxRate)}%`; renderFiscalPreview(); const discountInput = $('#saleDiscount'); if (discountInput) { if (isSeller()) discountInput.value = '0'; discountInput.disabled = isSeller(); discountInput.title = isSeller() ? 'Descontos requerem autorização de gerente ou administrador.' : ''; } const requestButton = $('#requestProductDiscount'); if (requestButton) requestButton.hidden = !isSeller() || !cart.length || !window.VendaMaisCloud?.connected?.();
}
function renderFiscalPreview() {
  const host = $('#fiscalPreviewContent'); if (!host || !window.VendaMaisFiscalPreview) return;
  if (!cart.length) { host.textContent = 'Adicione artigos para consultar a simulação. Não altera o total da venda.'; return; }
  try {
    const result = window.VendaMaisFiscalPreview.calculate(cart, isSeller() ? 0 : Number($('#saleDiscount')?.value || 0));
    const rows = result.rows.map(row => {
      const status = row.status === 'pending_review' ? `Taxa ${number(row.rate)}% · por validar` : row.status === 'requires_legal_review' ? 'Possível isenção/não sujeição · requer análise' : 'Por classificar';
      const amount = row.estimatedTax === null ? 'Não calculado' : money(row.estimatedTax);
      return `<div class="fiscal-preview-row"><span>${escapeHtml(row.name)}<small>${escapeHtml(status)}</small></span><strong>${amount}</strong></div>`;
    }).join('');
    host.innerHTML = `${rows}<div class="fiscal-preview-total"><span>Imposto estimado nas linhas com taxa configurada</span><strong>${money(result.estimatedTax)}</strong></div><small>${result.unresolvedCount ? `${result.unresolvedCount} linha(s) sem enquadramento suficiente.` : 'Todas as linhas têm uma taxa interna configurada, ainda sujeita a revisão.'} ${escapeHtml(result.disclaimer)}</small>`;
  } catch (error) { host.textContent = `Não foi possível calcular a pré-visualização: ${error.message}`; }
}
function addToCart(id) { const product = productById(id); const available = stockAt(product); if (!product || available <= 0) return notify('Este produto não tem stock disponível neste local.'); const entry = cart.find(item => item.productId === id); if (entry) { if (entry.quantity >= available) return notify('A quantidade máxima disponível já está no carrinho.'); entry.quantity += 1; } else { cart.push({ productId: product.id, name: product.name, code: product.code, price: product.price, cost: product.cost, quantity: 1, fiscalTreatment: product.fiscalTreatment || 'UNCLASSIFIED_INTERNAL', fiscalRate: product.fiscalRate ?? '', fiscalReason: product.fiscalReason || '' }); } renderCart(); }
function changeCart(id, change) { const entry = cart.find(item => item.productId === id); if (!entry) return; if (entry.discountRequestStatus === 'Pendente') return notify('Aguarde a decisão do administrador antes de alterar a quantidade deste produto.'); const product = productById(id); const next = entry.quantity + change; if (next <= 0) cart = cart.filter(item => item.productId !== id); else if (next > stockAt(product)) return notify('Não há mais unidades em stock neste local.'); else { if (entry.discountApprovalId && next !== entry.quantity) { entry.discountPct = 0; entry.discountValue = 0; entry.discountApprovalId = ''; entry.discountRequestId = ''; entry.discountRequestStatus = ''; notify('A quantidade mudou. Solicite nova aprovação para manter o desconto.'); } entry.quantity = next; } renderCart(); }

function renderProducts() {
  const categoryFilter = $('#productCategoryFilter'); const previous = categoryFilter.value;
  categoryFilter.innerHTML = '<option value="">Todas as categorias</option>' + categoryList().map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join(''); categoryFilter.value = previous;
  filterProducts();
}
function filterProducts() {
  const search = $('.filter-input[data-table="products"]').value.trim().toLowerCase(); const category = $('#productCategoryFilter').value;
  const products = data.products.filter(product => (!category || product.category === category) && (!search || `${product.name} ${product.code} ${product.barcode || ''}`.toLowerCase().includes(search)));
  $('#productsCount').textContent = `${products.length} produto${products.length === 1 ? '' : 's'}`;
  const locationId = currentLocationId(); $('#productsTable').innerHTML = products.length ? products.map((product, index) => { const localStock = stockAt(product, locationId); const low = localStock <= product.minStock; const expiry = product.expiryDate && product.expiryDate <= dateISO(30); return `<tr><td><div class="product-name"><span class="mini-icon">${icons[index % icons.length]}</span><div><b>${escapeHtml(product.name)}</b><small>${escapeHtml(product.code)}${product.barcode ? ` · ${escapeHtml(product.barcode)}` : ''}</small></div></div></td><td>${escapeHtml(product.category || '—')}</td><td class="money">${money(product.price)}</td><td class="money">${money(product.cost)}</td><td><b>${number(localStock)}</b> ${escapeHtml(product.unit || 'un.')}<br><small class="muted">Total: ${number(totalStock(product))}</small></td><td><span class="status ${low || expiry ? 'pending' : 'completed'}">${expiry ? 'Validade próxima' : (low ? 'Stock reduzido' : 'Em stock')}</span></td><td><button class="action-btn" data-product-action="edit" data-id="${product.id}">Editar</button></td></tr>`; }).join('') : emptyRow(7, 'Nenhum produto corresponde à pesquisa.');
}

function renderInventory() {
  const locationId = currentLocationId(); const location = currentLocation(); const today = dateISO(); const horizon = dateISO(30);
  const totalUnits = sum(data.products, product => stockAt(product, locationId)); const costValue = sum(data.products, product => stockAt(product, locationId) * product.cost); const salesValue = sum(data.products, product => stockAt(product, locationId) * product.price);
  const lowProducts = data.products.filter(product => stockAt(product, locationId) > 0 && stockAt(product, locationId) <= Number(product.minStock || 0));
  const outProducts = data.products.filter(product => stockAt(product, locationId) <= 0);
  const expired = data.products.filter(product => product.expiryDate && product.expiryDate < today && stockAt(product, locationId) > 0);
  const expiring = data.products.filter(product => product.expiryDate && product.expiryDate >= today && product.expiryDate <= horizon && stockAt(product, locationId) > 0);
  $('#inventoryLocationHint').textContent = `${location?.type || 'Local'}: ${locationName(locationId)} · valor ao custo`;
  $('#inventoryMetrics').innerHTML = [['Unidades em stock', number(totalUnits), `${data.products.filter(product => stockAt(product, locationId) > 0).length} referências neste local`, '◈', ''], ['Valor ao custo', money(costValue), 'Capital em mercadoria', '◒', ''], ['Valor de venda', money(salesValue), 'Potencial de faturação', '↗', 'positive'], ['Alertas', lowProducts.length + outProducts.length + expired.length + expiring.length, `${outProducts.length} esgotados · ${lowProducts.length} abaixo do mínimo · ${expired.length} expirados · ${expiring.length} a vencer`, '⚠', lowProducts.length + outProducts.length + expired.length + expiring.length ? 'warning' : 'positive']].map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  $('#inventoryStatus').innerHTML = summaryRows([['Local de operação', `${locationName(locationId)} · ${location?.type || 'Local'}`], ['Referências com stock', `${data.products.filter(product => stockAt(product, locationId) > 0).length} produtos`], ['Stock esgotado', `${outProducts.length} produtos`], ['Abaixo do limite', `${lowProducts.length} produtos`], ['Validade expirada', `${expired.length} produtos`], ['Validade nos próximos 30 dias', `${expiring.length} produtos`], ['Valor total ao custo', money(costValue), true]]);
  const alertRows = [...outProducts.map(product => ({product, reason:'Sem stock', state:'danger'})), ...lowProducts.map(product => ({product, reason:'Repor stock', state:'pending'})), ...expired.map(product => ({product, reason:'Validade expirada', state:'danger'})), ...expiring.map(product => ({product, reason:'Validade próxima', state:'pending'}))];
  const alertHost = $('#inventoryAlertsTable'); if (alertHost) alertHost.innerHTML = alertRows.length ? alertRows.map(({product,reason,state}) => `<tr><td><b>${escapeHtml(product.name)}</b><small>${escapeHtml(product.code || '')}</small></td><td>${number(stockAt(product, locationId))} ${escapeHtml(product.unit || 'un.')}</td><td>${escapeHtml(product.expiryDate ? shortDate(product.expiryDate) : '—')}</td><td><span class="status ${state}">${reason}</span></td></tr>`).join('') : emptyRow(4, 'Não existem alertas de stock ou validade.');
  const salesByProduct = new Map(); const cutoff = dateISO(-30);
  data.sales.filter(sale => sale.locationId === locationId && sale.status !== 'Devolvida' && String(sale.date || '').slice(0,10) >= cutoff && String(sale.date || '').slice(0,10) <= today).forEach(sale => (sale.items || []).forEach(item => salesByProduct.set(item.productId, (salesByProduct.get(item.productId) || 0) + Number(item.quantity || 0))));
  const performance = [...data.products].map(product => ({product, sold:salesByProduct.get(product.id) || 0, stock:stockAt(product, locationId)})).sort((a,b) => b.sold-a.sold || b.stock-a.stock).slice(0,12);
  const performanceHost = $('#inventoryPerformanceTable'); if (performanceHost) performanceHost.innerHTML = performance.length ? performance.map(({product,sold,stock}) => `<tr><td><b>${escapeHtml(product.name)}</b></td><td>${number(sold)} ${escapeHtml(product.unit || 'un.')}</td><td>${number(stock)} ${escapeHtml(product.unit || 'un.')}</td><td>${sold > 0 ? 'Com saída' : 'Sem vendas nos últimos 30 dias'}</td></tr>`).join('') : emptyRow(4, 'Cadastre produtos para consultar o desempenho.');
  const saleMovements = data.sales.filter(sale => sale.locationId === locationId && sale.status !== 'Devolvida').flatMap(sale => sale.items.map(item => ({ id: `sale-${sale.id}-${item.productId}`, date: sale.date, productId: item.productId, productName: item.name, type: 'Saída', quantity: item.quantity, note: sale.reference, locationId, userId: sale.operatorId })));
  const movements = [...data.movements.filter(movement => movement.locationId === locationId), ...saleMovements].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 18);
  $('#movementsTable').innerHTML = movements.length ? movements.map(movement => { const outgoing = /Saída/.test(movement.type); return `<tr><td>${fullDate(movement.date)}</td><td><b>${escapeHtml(movement.productName)}</b></td><td><span class="status ${outgoing ? 'danger' : 'completed'}">${escapeHtml(movement.type)}</span></td><td><b class="${outgoing ? 'text-danger' : ''}">${outgoing ? '−' : '+'}${number(movement.quantity)}</b></td><td class="muted">${escapeHtml(movement.note || '—')}<small>${escapeHtml(userById(movement.userId)?.name || 'Utilizador não identificado')}</small></td></tr>`; }).join('') : emptyRow(5);
  const transfers = [...data.transfers].filter(transfer => transfer.fromLocationId === locationId || transfer.toLocationId === locationId).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
  $('#transfersTable').innerHTML = transfers.length ? transfers.map(transfer => `<tr><td>${fullDate(transfer.date)}</td><td><b>${escapeHtml(transfer.reference)}</b></td><td>${escapeHtml(locationName(transfer.fromLocationId))}</td><td>${escapeHtml(locationName(transfer.toLocationId))}</td><td>${number(sum(transfer.items, item => item.quantity))} un. / ${transfer.items.length} artigo${transfer.items.length === 1 ? '' : 's'}</td><td>${escapeHtml(transfer.operatorName || userById(transfer.operatorId)?.name || '—')}</td></tr>`).join('') : emptyRow(6, 'Ainda não existem transferências neste local.');
}
function customerStats(customerId) {
  const sales = data.sales.filter(sale => sale.customerId === customerId && sale.status !== 'Devolvida');
  return { count: sales.length, total: sum(sales, sale => sale.total), balance: sum(sales, saleBalanceDue), paid: sum(sales, sale => sale.amountPaid || 0) };
}
function renderCustomers() {
  const total = data.customers.length; const bought = data.customers.filter(customer => customerStats(customer.id).count).length; const revenue = sum(data.sales.filter(sale => sale.customerId), sale => sale.total); const outstanding = sum(data.customers, customer => customerStats(customer.id).balance);
  $('#customerMetrics').innerHTML = [['Clientes registados', total, 'Particulares e empresas', '♙', ''], ['Clientes activos', bought, 'Com pelo menos uma compra', '✓', 'positive'], ['Vendas a clientes', money(revenue), 'Histórico registado', '◷', ''], ['Saldo em dívida', money(outstanding), outstanding ? 'Requer cobrança' : 'Sem crédito em aberto', '◉', outstanding ? 'warning' : 'positive']].map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  filterCustomers();
}
function filterCustomers() { const search = $('.filter-input[data-table="customers"]').value.trim().toLowerCase(); const customers = data.customers.filter(customer => !search || `${customer.name} ${customer.type} ${customer.phone} ${customer.nif}`.toLowerCase().includes(search)); $('#customersTable').innerHTML = customers.length ? [...customers].sort((a,b) => a.name.localeCompare(b.name)).map(customer => { const stats = customerStats(customer.id); const inDebt = stats.balance > 0; return `<tr><td><b>${escapeHtml(customer.name)}</b><br><small class="muted">${escapeHtml(customer.email || 'Sem e-mail')}</small></td><td><span class="customer-type-tag">${customer.type}</span></td><td>${escapeHtml(customer.phone || '—')}</td><td>${escapeHtml(customer.nif || '—')}</td><td>${stats.count}</td><td class="money">${money(stats.total)}</td><td><span class="status ${inDebt ? 'pending' : 'completed'}">${inDebt ? money(stats.balance) : 'Regular'}</span></td><td>${inDebt ? `<button class="action-btn" data-customer-action="receive" data-id="${customer.id}">Receber</button>` : ''}<button class="action-btn" data-customer-action="edit" data-id="${customer.id}">Editar</button></td></tr>`; }).join('') : emptyRow(8, 'Nenhum cliente encontrado.'); }

function renderSuppliers() { filterSuppliers(); }
function filterSuppliers() { const search = $('.filter-input[data-table="suppliers"]').value.trim().toLowerCase(); const suppliers = data.suppliers.filter(supplier => !search || `${supplier.name} ${supplier.phone} ${supplier.nif}`.toLowerCase().includes(search)); $('#suppliersTable').innerHTML = suppliers.length ? suppliers.sort((a,b) => a.name.localeCompare(b.name)).map(supplier => { const purchases = data.purchases.filter(purchase => purchase.supplierId === supplier.id); return `<tr><td><b>${escapeHtml(supplier.name)}</b><br><small class="muted">${escapeHtml(supplier.email || 'Sem e-mail')}</small></td><td>${escapeHtml(supplier.phone || '—')}</td><td>${escapeHtml(supplier.nif || '—')}</td><td>${escapeHtml(supplier.address || '—')}</td><td>${purchases.length} compra${purchases.length === 1 ? '' : 's'}</td><td><button class="action-btn" data-supplier-action="edit" data-id="${supplier.id}">Editar</button></td></tr>`; }).join('') : emptyRow(6, 'Nenhum fornecedor encontrado.'); }

function renderDebts() {
  const locationId = currentLocationId();
  const today = dateISO(0);
  const rows = [];
  for (const sale of data.sales || []) {
    const balance = saleBalanceDue(sale);
    if (balance <= 0 || sale.status === 'Devolvida' || (sale.locationId && sale.locationId !== locationId)) continue;
    rows.push({ type: 'Receber', id: sale.id, ref: sale.reference || 'Venda', party: saleCustomerName(sale), due: sale.dueDate || String(sale.date || '').slice(0,10), balance, overdue: Boolean((sale.dueDate || String(sale.date || '').slice(0,10)) && (sale.dueDate || String(sale.date || '').slice(0,10)) < today), source: 'sale' });
  }
  for (const purchase of data.purchases || []) {
    const balance = Math.max(0, Number(purchase.balanceDue || 0));
    if (balance <= 0 || (purchase.locationId && purchase.locationId !== locationId)) continue;
    const due = purchase.dueDate || String(purchase.date || '').slice(0,10);
    rows.push({ type: 'Pagar', id: purchase.id, ref: purchase.reference || 'Compra', party: supplierById(purchase.supplierId)?.name || 'Fornecedor removido', due, balance, overdue: Boolean(due && due < today), source: 'purchase' });
  }
  for (const expense of data.expenses || []) {
    const balance = Math.max(0, Number(expense.balanceDue || 0));
    if (balance <= 0 || (expense.locationId && expense.locationId !== locationId)) continue;
    const due = expense.dueDate || String(expense.date || '').slice(0,10);
    rows.push({ type: 'Pagar', id: expense.id, ref: expense.description || 'Despesa', party: expense.category || 'Despesa', due, balance, overdue: Boolean(due && due < today), source: 'expense' });
  }
  rows.sort((a,b) => Number(b.overdue)-Number(a.overdue) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
  const receivable = sum(rows.filter(x=>x.source==='sale'),x=>x.balance);
  const payable = sum(rows.filter(x=>x.source!=='sale'),x=>x.balance);
  const overdue = sum(rows.filter(x=>x.overdue),x=>x.balance);
  $('#debtMetrics').innerHTML = [['Total a receber',money(receivable),`${rows.filter(x=>x.source==='sale').length} documentos`],['Total a pagar',money(payable),`${rows.filter(x=>x.source!=='sale').length} documentos`],['Vencido',money(overdue),`${rows.filter(x=>x.overdue).length} documentos em atraso`]].map(([label,value,hint])=>`<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div><div class="hint">${hint}</div></article>`).join('');
  $('#debtsTable').innerHTML = rows.length ? rows.map(item=>`<tr><td><span class="status ${item.source==='sale'?'completed':'pending'}">${item.type}</span></td><td><b>${escapeHtml(item.ref)}</b></td><td>${escapeHtml(item.party)}</td><td>${item.due ? shortDate(item.due) : '—'}</td><td><span class="status ${item.overdue?'danger':'pending'}">${item.overdue?'Em atraso':'Pendente'}</span></td><td class="money"><b>${money(item.balance)}</b></td><td><button class="action-btn" data-debt-action="${item.source}" data-id="${item.id}">${item.source==='sale'?'Receber':item.source==='purchase'?'Pagar':'Liquidar'}</button></td></tr>`).join('') : '<tr><td colspan="7">Não existem contas em aberto neste local.</td></tr>';
}

function renderPurchases() {
  const start = monthStart(); const monthly = data.purchases.filter(purchase => purchase.date >= start); const total = sum(monthly, purchase => purchase.total); const open = data.purchases.filter(purchase => Number(purchase.balanceDue || 0) > 0);
  $('#purchaseMetrics').innerHTML = [['Compras do mês', money(total), `${monthly.length} documentos`, '⊞', ''], ['Fornecedores activos', new Set(monthly.map(purchase => purchase.supplierId)).size, 'Com compras neste mês', '♧', ''], ['Contas a pagar', money(sum(open, purchase => purchase.balanceDue)), `${open.length} documento${open.length === 1 ? '' : 's'} pendente${open.length === 1 ? '' : 's'}`, '◷', open.length ? 'warning' : 'positive'], ['Última compra', data.purchases.length ? shortDate([...data.purchases].sort((a,b) => b.date.localeCompare(a.date))[0].date) : '—', 'Registo mais recente', '◒', '']].map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  const purchases = [...data.purchases].sort((a,b) => b.date.localeCompare(a.date));
  $('#purchasesTable').innerHTML = purchases.length ? purchases.map(purchase => { const pending = Number(purchase.balanceDue || 0) > 0; return `<tr><td><b>${purchase.reference}</b></td><td>${shortDate(purchase.date)}</td><td>${escapeHtml(supplierById(purchase.supplierId)?.name || 'Fornecedor removido')}</td><td>${sum(purchase.items, item => item.quantity)} un. / ${purchase.items.length} item${purchase.items.length === 1 ? '' : 's'}</td><td class="money"><b>${money(purchase.total)}</b>${pending ? `<br><small class="text-danger">Pendente: ${money(purchase.balanceDue)}</small>` : ''}</td><td><span class="status ${pending ? 'pending' : 'completed'}">${pending ? 'A pagar' : escapeHtml(purchase.payment)}</span>${pending ? `<button class="action-btn" data-purchase-action="pay" data-id="${purchase.id}">Pagar</button>` : ''}</td></tr>`; }).join('') : emptyRow(6);
  const orders = [...(data.purchaseOrders || [])].sort((a,b) => String(b.createdAt || b.date).localeCompare(String(a.createdAt || a.date))); const orderHost = $('#purchaseOrdersTable'); if (orderHost) orderHost.innerHTML = orders.length ? orders.map(order => { const totalQty = sum(order.items, item => item.quantity); const receivedQty = sum(order.items, item => item.receivedQuantity || 0); const pending = order.status !== 'Recebida' && order.status !== 'Cancelada'; return `<tr><td><b>${escapeHtml(order.reference)}</b></td><td>${shortDate(order.date)}</td><td>${escapeHtml(supplierById(order.supplierId)?.name || 'Fornecedor removido')}</td><td>${number(receivedQty)} / ${number(totalQty)}</td><td><span class="status ${order.status === 'Recebida' ? 'completed' : 'pending'}">${escapeHtml(order.status)}</span></td><td>${pending ? `<button class="action-btn" data-order-receive="${order.id}">Receber mercadoria</button>` : '—'}</td></tr>`; }).join('') : emptyRow(6, 'Ainda não existem encomendas.');
}

function cashSessionAmounts(session) {
  if (!session) return { opening: 0, sales: 0, in: 0, out: 0, expected: 0 };
  const sales = sum(data.sales.filter(sale => sale.cashSessionId === session.id && sale.status !== 'Devolvida' && sale.payment === 'Dinheiro'), sale => Number(sale.amountPaid ?? sale.total));
  const receipts = sum(data.receipts.filter(receipt => receipt.cashSessionId === session.id && receipt.payment === 'Dinheiro'), receipt => receipt.amount);
  const movements = data.cashMovements.filter(movement => movement.sessionId === session.id);
  const incoming = sum(movements.filter(movement => movement.type === 'Entrada'), movement => movement.amount);
  const outgoing = sum(movements.filter(movement => movement.type === 'Saída'), movement => movement.amount);
  const opening = Number(session.openingAmount || 0);
  return { opening, sales: sales + receipts, directSales: sales, receipts, in: incoming, out: outgoing, expected: opening + sales + receipts + incoming - outgoing };
}
function treasuryBalances(locationId = currentLocationId()) {
  const opening = data.treasuryOpeningBalances?.[locationId] || { cash: 0, bank: 0 };
  const rows = (data.journalEntries || []).filter(entry => entry.locationId === locationId && (!opening.date || (entry.createdAt && new Date(entry.createdAt) >= new Date(opening.date))));
  const cash = roundMoney(Number(opening.cash || 0) + sum(rows, entry => Number(entry.cashAccountImpact ?? (entry.payment === 'Multicaixa' || entry.payment === 'Transferência' ? 0 : entry.cashImpact || 0))));
  const bank = roundMoney(Number(opening.bank || 0) + sum(rows, entry => Number(entry.bankAccountImpact ?? (['Multicaixa','TPA','Transferência'].includes(entry.payment) ? entry.cashImpact || 0 : 0))));
  return { cash, bank, total: roundMoney(cash + bank), opening };
}
function renderTreasury() {
  const host = $('#treasuryPanel'); if (!host) return;
  const balances = treasuryBalances();
  const movements = (data.treasuryMovements || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => String(b.date).localeCompare(String(a.date))).slice(0, 12);
  const reconciliations = (data.treasuryReconciliations || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => new Date(b.reconciledAt) - new Date(a.reconciledAt)).slice(0, 8);
  const statementLines = (data.treasuryStatementLines || []).filter(item => item.locationId === currentLocationId()).sort((a,b) => new Date(b.importedAt) - new Date(a.importedAt)).slice(0, 30);
  host.innerHTML = `
    <section class="treasury-overview">
      <div class="treasury-section-head">
        <div><h3>Tesouraria — dinheiro da empresa</h3><p>Saldos separados: dinheiro físico e conta bancária/TPA.</p>
          ${balances.opening.date ? '<span class="badge completed">Saldo inicial definido</span>' : '<span class="badge pending">Defina os saldos iniciais para confirmar o valor real</span>'}
        </div>
        <div class="inline-actions treasury-actions">
          <button class="btn secondary" id="treasuryOpening">Definir saldo inicial</button>
          <button class="btn secondary" id="treasuryMovement">Registar movimento</button>
          <button class="btn secondary" id="treasuryReconcile">Conferir banco</button>
          <button class="btn primary" id="treasuryTransfer">Transferir entre contas</button>
        </div>
      </div>
      <div class="metric-grid compact treasury-metrics">
        <article class="metric-card"><div class="metric-top"><span>Caixa físico</span><span class="metric-icon">▤</span></div><div class="value">${money(balances.cash)}</div><div class="hint">Dinheiro na gaveta</div></article>
        <article class="metric-card"><div class="metric-top"><span>Banco / TPA</span><span class="metric-icon">▣</span></div><div class="value">${money(balances.bank)}</div><div class="hint">Saldo bancário registado</div></article>
        <article class="metric-card"><div class="metric-top"><span>Total disponível</span><span class="metric-icon">◈</span></div><div class="value">${money(balances.total)}</div><div class="hint">Caixa + banco</div></article>
      </div>
    </section>
    <section class="treasury-data-card">
      <div class="treasury-card-head"><div><span class="treasury-kicker">CONTROLO BANCÁRIO</span><h3>Conferências bancárias</h3><p>Compare o saldo calculado no VendaMais com o saldo real do extracto. A conferência não altera saldos nem cria receitas/despesas.</p></div><span class="treasury-count">${reconciliations.length} registo(s)</span></div>
      <div class="table-wrap treasury-table-wrap"><table><thead><tr><th>Data</th><th>Saldo no sistema</th><th>Saldo no banco</th><th>Diferença</th><th>Estado</th><th>Movimentos</th><th>Observação</th></tr></thead><tbody>${reconciliations.length ? reconciliations.map(item=>`<tr><td>${fullDate(item.reconciledAt)}</td><td class="money">${money(item.expectedBalance)}</td><td class="money">${item.statementBalance == null ? '—' : money(item.statementBalance)}</td><td class="money">${item.difference == null ? '—' : money(item.difference)}</td><td><span class="status ${item.difference === 0 ? 'completed' : 'pending'}">${escapeHtml(item.status)}</span></td><td>${item.lineCount ? `${item.matchedCount || 0}/${item.lineCount} sugeridos` : '—'}</td><td>${escapeHtml(item.note || '—')}</td></tr>`).join('') : emptyRow(7,'Ainda não existem conferências bancárias.')}</tbody></table></div>
    </section>
    <section class="treasury-data-card">
      <div class="treasury-card-head"><div><span class="treasury-kicker">EXTRACTOS</span><h3>Movimentos importados do extracto</h3><p>As correspondências são sugestões automáticas; confirme-as com o documento do banco.</p></div><span class="treasury-count">${statementLines.length} movimento(s)</span></div>
      <div class="table-wrap treasury-table-wrap"><table><thead><tr><th>Data</th><th>Descrição do banco</th><th>Valor</th><th>Correspondência no VendaMais</th><th>Estado</th></tr></thead><tbody>${statementLines.length ? statementLines.map(line => { const matchedEntry = (data.journalEntries || []).find(entry => entry.id === line.matchedEntryId); return `<tr><td>${shortDate(line.date)}</td><td>${escapeHtml(line.description)}</td><td class="money">${money(line.amount)}</td><td>${matchedEntry ? escapeHtml(matchedEntry.description || matchedEntry.eventType || 'Movimento') : '—'}</td><td><span class="status ${matchedEntry ? 'completed' : 'pending'}">${escapeHtml(line.matchStatus)}</span></td></tr>`; }).join('') : emptyRow(5,'Ainda não foram importados movimentos de extractos bancários.')}</tbody></table></div>
    </section>
    <section class="treasury-data-card">
      <div class="treasury-card-head"><div><span class="treasury-kicker">OPERAÇÕES MANUAIS</span><h3>Últimos movimentos de tesouraria</h3><p>Transferências entre contas não são despesas nem receitas.</p></div><span class="treasury-count">${movements.length} movimento(s)</span></div>
      <div class="table-wrap treasury-table-wrap"><table><thead><tr><th>Data</th><th>Operação</th><th>Conta</th><th>Valor</th><th>Descrição</th></tr></thead><tbody>${movements.length ? movements.map(item=>`<tr><td>${fullDate(item.date)}</td><td>${escapeHtml(item.type)}</td><td>${escapeHtml(item.accountLabel || '—')}</td><td class="money">${item.direction === 'Saída' ? '− ' : '+ '}${money(item.amount)}</td><td>${escapeHtml(item.note || '')}</td></tr>`).join('') : emptyRow(5,'Ainda não existem movimentos manuais de tesouraria.')}</tbody></table></div>
    </section>`;
}
function treasuryReconciliationModal() {
  if (!canManage()) return notify('Apenas Administrador/Gerente pode conferir o saldo bancário.');
  const balances = treasuryBalances();
  openModal(`${modalHeader('Reconciliação bancária','Importe o extrato CSV do banco. O VendaMais tentará encontrar movimentos iguais no diário financeiro.')}
    <div class="modal-form"><label class="full">Extrato bancário em CSV<textarea id="bankStatementCsv" rows="7" placeholder="data;descricao;debito;credito&#10;2026-11-28;Pagamento fornecedor;15000;0&#10;2026-11-29;Recebimento TPA;0;25000"></textarea></label></div>
    <div class="modal-note">Formato recomendado: data;descricao;debito;credito. Também aceita data;descricao;valor;tipo. Use valores sem símbolo de moeda. A importação é apenas para conferência: não cria receitas, despesas nem altera saldos.</div>
    <div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button><button class="btn secondary" type="button" id="bankStatementAnalyse">Analisar extrato</button><button class="btn primary" type="button" id="bankStatementSave" disabled>Guardar conferência</button></div>
    <div id="bankStatementPreview"></div>`);
  let parsed = [];
  $('#bankStatementAnalyse').addEventListener('click', () => {
    try {
      parsed = window.VendaMaisTreasury.parseBankStatementCsv($('#bankStatementCsv').value);
      const journal = (data.journalEntries || []).filter(entry => entry.locationId === currentLocationId() && Number(entry.bankAccountImpact || 0) !== 0);
      parsed = window.VendaMaisTreasury.matchBankStatementLines(parsed, journal);
      const matched = parsed.filter(row => row.matchedEntryId).length;
      $('#bankStatementPreview').innerHTML = `<div class="panel-head"><div><h3>Resultado da análise</h3><p>${parsed.length} movimentos no extrato · ${matched} correspondências sugeridas · ${parsed.length-matched} por conferir</p></div></div><div class="table-wrap"><table><thead><tr><th>Data</th><th>Descrição do banco</th><th>Valor</th><th>Resultado</th><th>Movimento VendaMais</th></tr></thead><tbody>${parsed.map(row => { const entry = (data.journalEntries || []).find(item => item.id === row.matchedEntryId); return `<tr><td>${shortDate(row.date)}</td><td>${escapeHtml(row.description)}</td><td class="money">${money(row.amount)}</td><td><span class="status ${entry ? 'completed' : 'pending'}">${row.matchStatus}</span></td><td>${entry ? escapeHtml(entry.description || entry.eventType || 'Movimento') : 'Nenhum movimento correspondente'}</td></tr>`; }).join('')}</tbody></table></div>`;
      $('#bankStatementSave').disabled = false;
    } catch (error) { parsed = []; $('#bankStatementSave').disabled = true; notify(error.message || 'Não foi possível analisar o extrato.'); }
  });
  $('#bankStatementSave').addEventListener('click', () => {
    if (!parsed.length) return notify('Analise um extrato válido antes de guardar.');
    const snapshot = captureDataSnapshot(); const now = new Date().toISOString(); const matched = parsed.filter(row => row.matchedEntryId).length;
    data.treasuryReconciliations ||= []; data.treasuryStatementLines ||= [];
    const batchId = uid('bankrec');
    parsed.forEach(row => data.treasuryStatementLines.push({ id: uid('bankline'), batchId, locationId: currentLocationId(), date: row.date, description: row.description, amount: row.amount, matchedEntryId: row.matchedEntryId || '', matchStatus: row.matchStatus, importedAt: now, userId: currentUser.id }));
    const result = window.VendaMaisTreasury.calculateBankReconciliation(balances.bank, balances.bank);
    data.treasuryReconciliations.push({ id: batchId, locationId: currentLocationId(), reconciledAt: now, expectedBalance: result.expected, statementBalance: null, difference: null, status: 'Extrato importado — movimentos por conferir', matchedCount: matched, unmatchedCount: parsed.length-matched, lineCount: parsed.length, note: 'Importação de extrato CSV; não altera saldos.', userId: currentUser.id });
    audit('Importação de extrato bancário', `${parsed.length} movimentos · ${matched} correspondências sugeridas · ${parsed.length-matched} por conferir`);
    if (!persistOrRollback(snapshot, false)) return;
    closeModal(); renderCash(); notify(`Extrato guardado: ${matched} correspondências sugeridas e ${parsed.length-matched} movimentos por conferir. Revise antes de considerar a reconciliação concluída.`);
  });
}
function treasuryOpeningModal() {
  if (!isAdministrator()) return notify('Apenas o administrador pode definir os saldos iniciais.');
  const current = treasuryBalances();
  openModal(`${modalHeader('Saldos iniciais da tesouraria','Introduza o dinheiro que existe realmente hoje. Estes valores são a base dos cálculos futuros.')}<form id="treasuryOpeningForm"><div class="modal-form"><label>Dinheiro físico inicial (Kz)<input name="cash" type="number" min="0" step="0.01" required value="${current.opening.cash || 0}" /></label><label>Saldo bancário inicial (Kz)<input name="bank" type="number" min="0" step="0.01" required value="${current.opening.bank || 0}" /></label><label class="full">Observação<input name="note" maxlength="200" placeholder="Ex.: contagem física e saldo consultado no banco" /></label></div><div class="modal-note">Atenção: defina estes saldos uma única vez no início da utilização. Não coloque novamente o saldo total das vendas.</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar saldos iniciais</button></div></form>`);
  $('#treasuryOpeningForm').addEventListener('submit',event=>{event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget).entries());const cash=Number(values.cash),bank=Number(values.bank);if(!Number.isFinite(cash)||!Number.isFinite(bank)||cash<0||bank<0)return notify('Introduza saldos válidos.');const snapshot=captureDataSnapshot();data.treasuryOpeningBalances ||= {};data.treasuryOpeningBalances[currentLocationId()]={cash:roundMoney(cash),bank:roundMoney(bank),date:new Date().toISOString(),note:values.note.trim(),updatedBy:currentUser.id};audit('Saldos iniciais da tesouraria',`Caixa ${money(cash)} · Banco ${money(bank)}`);if(!persistOrRollback(snapshot,false))return;closeModal();renderCash();notify('Saldos iniciais guardados.');});
}
function treasuryMovementModal() {
  if (!canManage()) return notify('Apenas Administrador/Gerente pode registar movimentos bancários.');
  openModal(`${modalHeader('Movimento de tesouraria','Registe entradas ou saídas que não sejam vendas nem despesas já registadas.')}<form id="treasuryMovementForm"><div class="modal-form"><label>Conta<select name="account"><option value="bank">Banco / TPA</option><option value="cash">Caixa físico</option></select></label><label>Tipo<select name="direction"><option>Entrada</option><option>Saída</option></select></label><label>Valor (Kz)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Data<input name="date" type="date" value="${dateISO()}" required /></label><label class="full">Motivo<input name="note" maxlength="200" required placeholder="Ex.: taxa bancária, depósito externo, reforço de caixa" /></label></div><div class="modal-note">Não registe aqui vendas, compras ou despesas que já foram lançadas noutras áreas, para evitar duplicação.</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar movimento</button></div></form>`);
  $('#treasuryMovementForm').addEventListener('submit',event=>{event.preventDefault();const v=Object.fromEntries(new FormData(event.currentTarget).entries());const amount=Number(v.amount);if(!Number.isFinite(amount)||amount<=0)return notify('Introduza um valor válido.');const sign=v.direction==='Saída'?-1:1;const currentBalances=treasuryBalances();const available=v.account==='cash'?currentBalances.cash:currentBalances.bank;if(sign<0&&amount>available+0.001)return notify('O saldo da conta seleccionada é insuficiente para esta saída.');const cashImpact=v.account==='cash'?sign*amount:0;const bankImpact=v.account==='bank'?sign*amount:0;const snapshot=captureDataSnapshot();const id=uid('treasury');const date=`${v.date}T12:00:00`;data.treasuryMovements ||= [];data.treasuryMovements.push({id,locationId:currentLocationId(),date,type:v.direction==='Entrada'?'Entrada manual':'Saída manual',direction:v.direction,account:v.account,accountLabel:v.account==='cash'?'Caixa físico':'Banco / TPA',amount:roundMoney(amount),note:v.note.trim(),userId:currentUser.id});postFinancialEntry({idempotencyKey:`treasury:${id}`,sourceType:'treasury',sourceId:id,eventType:v.direction==='Entrada'?'Entrada de tesouraria':'Saída de tesouraria',category:'Movimento de tesouraria',description:v.note.trim(),amount,date,locationId:currentLocationId(),cashImpact:cashImpact+bankImpact,cashAccountImpact:cashImpact,bankAccountImpact:bankImpact,profitImpact:0,payment:v.account==='cash'?'Dinheiro':'Multicaixa'});audit('Movimento de tesouraria',`${v.direction} ${money(amount)} · ${v.account==='cash'?'Caixa':'Banco'} · ${v.note.trim()}`);if(!persistOrRollback(snapshot,false))return;closeModal();renderCash();notify('Movimento de tesouraria registado.');});
}
function treasuryTransferModal() {
  if (!canManage()) return notify('Apenas Administrador/Gerente pode transferir valores entre contas.');
  openModal(`${modalHeader('Transferência entre contas','Mover dinheiro entre caixa físico e banco sem alterar o total da empresa.')}<form id="treasuryTransferForm"><div class="modal-form"><label>De<select name="from"><option value="cash">Caixa físico</option><option value="bank">Banco / TPA</option></select></label><label>Para<select name="to"><option value="bank">Banco / TPA</option><option value="cash">Caixa físico</option></select></label><label>Valor (Kz)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Data<input name="date" type="date" value="${dateISO()}" required /></label><label class="full">Observação<input name="note" maxlength="200" placeholder="Ex.: depósito de dinheiro no banco" /></label></div><div class="modal-note">A transferência reduz uma conta e aumenta a outra pelo mesmo valor. Não altera o lucro.</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar transferência</button></div></form>`);
  $('#treasuryTransferForm').addEventListener('submit',event=>{event.preventDefault();const v=Object.fromEntries(new FormData(event.currentTarget).entries());const amount=Number(v.amount);if(!Number.isFinite(amount)||amount<=0||v.from===v.to)return notify('Escolha duas contas diferentes e um valor válido.');const balances=treasuryBalances();const available=v.from==='cash'?balances.cash:balances.bank;if(amount>available+0.001)return notify('O saldo da conta de origem é insuficiente.');const sign=-1;const cashImpact=v.from==='cash'?sign*amount:amount;const bankImpact=v.from==='bank'?sign*amount:amount;const snapshot=captureDataSnapshot();const id=uid('transfer');const date=`${v.date}T12:00:00`;data.treasuryMovements ||= [];data.treasuryMovements.push({id,locationId:currentLocationId(),date,type:'Transferência interna',direction:'Saída',account:v.from,accountLabel:v.from==='cash'?'Caixa físico':'Banco / TPA',amount:roundMoney(amount),note:v.note.trim()||'Transferência entre contas',userId:currentUser.id});data.treasuryMovements.push({id:`${id}_in`,locationId:currentLocationId(),date,type:'Transferência interna',direction:'Entrada',account:v.to,accountLabel:v.to==='cash'?'Caixa físico':'Banco / TPA',amount:roundMoney(amount),note:v.note.trim()||'Transferência entre contas',userId:currentUser.id});postFinancialEntry({idempotencyKey:`treasury-transfer:${id}`,sourceType:'treasury-transfer',sourceId:id,eventType:'Transferência interna',category:'Transferência entre contas',description:v.note.trim()||'Transferência entre caixa e banco',amount,date,locationId:currentLocationId(),cashImpact:cashImpact+bankImpact,cashAccountImpact:cashImpact,bankAccountImpact:bankImpact,profitImpact:0,payment:'Transferência'});audit('Transferência entre contas',`${money(amount)} · ${v.from} → ${v.to}`);if(!persistOrRollback(snapshot,false))return;closeModal();renderCash();notify('Transferência registada. O total da empresa não foi alterado.');});
}

function renderCash() {
  renderTreasury();
  const session = currentCashSession(); const otherSession = currentCashForAll(); const values = cashSessionAmounts(session);
  const locationId = currentLocationId(); const allToday = data.cashSessions.filter(item => item.locationId === locationId && item.openedAt?.slice(0, 10) === dateISO()); const closedToday = allToday.filter(item => item.status === 'Fechado').length;
  $('#cashMetrics').innerHTML = [['Estado do caixa', session ? 'Aberto' : (otherSession ? 'Ocupado' : 'Fechado'), session ? `Operador: ${currentUser.name} · ${locationName(locationId)}` : (otherSession ? `Operador: ${userById(otherSession.userId)?.name || 'outro'}` : `Sem turno em ${locationName(locationId)}`), '▤', session ? 'positive' : 'warning'], ['Fundo inicial', money(values.opening), session ? 'Valor de abertura' : 'Abra o seu turno', '◉', ''], ['Dinheiro esperado', money(values.expected), session ? 'Vendas e movimentos do turno' : 'Sem caixa activo', '↗', session ? 'positive' : ''], ['Turnos fechados hoje', closedToday, `${allToday.length} turno${allToday.length === 1 ? '' : 's'} iniciado${allToday.length === 1 ? '' : 's'} neste local`, '✓', '']].map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  $('#cashPrimaryAction').textContent = session ? 'Fechar caixa' : 'Abrir caixa';
  $('#cashMovement').disabled = !session; $('#cashMovement').title = session ? '' : 'Abra o caixa para registar movimentos';
  $('#cashSessionTitle').textContent = session ? `Caixa aberto por ${currentUser.name}` : (otherSession ? 'Caixa em uso por outro operador' : 'Nenhum caixa aberto');
  $('#cashSessionInfo').textContent = session ? `Aberto em ${fullDate(session.openedAt)} · Fundo inicial: ${money(values.opening)}` : 'Abra um turno antes de efectuar vendas em dinheiro.';
  $('#cashSummary').innerHTML = session ? summaryRows([['Fundo inicial', money(values.opening)], ['Vendas em dinheiro', money(values.directSales)], ['Recebimentos em dinheiro', money(values.receipts)], ['Entradas avulsas', money(values.in)], ['Saídas avulsas', `− ${money(values.out)}`], ['Dinheiro esperado', money(values.expected), true]]) : '<div class="empty-state">Sem movimentos de caixa para mostrar.</div>';
  const movements = session ? data.cashMovements.filter(movement => movement.sessionId === session.id) : [];
  $('#cashMovementsTable').innerHTML = movements.length ? [...movements].sort((a,b) => new Date(b.date) - new Date(a.date)).map(movement => `<tr><td>${fullDate(movement.date)}</td><td><span class="status ${movement.type === 'Saída' ? 'danger' : 'completed'}">${movement.type}</span></td><td>${escapeHtml(movement.note)}</td><td class="money"><b class="${movement.type === 'Saída' ? 'text-danger' : ''}">${movement.type === 'Saída' ? '−' : '+'}${money(movement.amount)}</b></td><td>${escapeHtml(userById(movement.userId)?.name || '—')}</td></tr>`).join('') : emptyRow(5, 'Ainda não existem movimentos neste turno.');
  const closedSessions = data.cashSessions.filter(item => item.locationId === locationId && item.status === 'Fechado').sort((a,b) => new Date(b.closedAt || b.openedAt) - new Date(a.closedAt || a.openedAt)).slice(0, 12);
  const historyBody = $('#cashSessionHistoryTable');
  if (historyBody) historyBody.innerHTML = closedSessions.length ? closedSessions.map(item => `<tr><td>${fullDate(item.openedAt)}</td><td>${escapeHtml(userById(item.userId)?.name || 'Operador')}</td><td class="money">${money(item.openingAmount)}</td><td class="money">${money(item.expectedAmount)}</td><td class="money">${money(item.countedAmount)}</td><td class="money">${money(item.difference)}</td><td><span class="status ${Number(item.difference || 0) === 0 ? 'completed' : 'pending'}">${Number(item.difference || 0) === 0 ? 'Conferido' : 'Com diferença'}</span></td></tr>`).join('') : emptyRow(7, 'Ainda não existem turnos fechados neste local.');
  renderCashMovementApprovals();
}
function cashOpenModal() {
  if (sessionLocked) return accountModal();
  if (currentCashForAll()) return notify('Já existe um caixa aberto neste local. Feche o turno anterior antes de abrir outro.');
  openModal(`${modalHeader('Abrir caixa', `Registe o fundo inicial para ${locationName(currentLocationId())}.`)}<form id="cashOpenForm"><div class="modal-form"><label>Operador<input value="${escapeHtml(currentUser.name)}" disabled /></label><label>Local<input value="${escapeHtml(locationName(currentLocationId()))}" disabled /></label><label>Fundo inicial (Kz)<input name="openingAmount" type="number" min="0" step="0.01" required value="0" /></label><label class="full">Observação<input name="note" placeholder="Ex.: fundo entregue pelo gerente" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Abrir turno</button></div></form>`);
  $('#cashOpenForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const openingAmount = Number(values.openingAmount); if (!Number.isFinite(openingAmount) || openingAmount < 0) return notify('Introduza um fundo inicial válido.'); const snapshot = captureDataSnapshot(); const session = { id: uid('cash'), userId: currentUser.id, locationId: currentLocationId(), openedAt: new Date().toISOString(), openingAmount: roundMoney(openingAmount), note: values.note.trim(), status: 'Aberto' }; data.cashSessions.push(session); audit('Abertura de caixa', `${locationName(session.locationId)} · fundo inicial: ${money(session.openingAmount)}`); if (!persistOrRollback(snapshot, false)) return; closeModal(); notify('Caixa aberto com sucesso.'); renderCash(); });
}
function cashMovementModal() {
  const session = currentCashSession(); if (!session) return notify('Abra o seu caixa antes de solicitar um movimento.');
  if (!isSeller() && !canManage()) return notify('Não tem autorização para movimentos manuais de caixa.');
  const sellerRequest = isSeller();
  openModal(`${modalHeader(sellerRequest ? 'Solicitar movimento de caixa' : 'Movimento de caixa', sellerRequest ? 'O pedido ficará pendente até ser aprovado pelo administrador.' : 'Use entradas e saídas apenas para movimentos físicos de dinheiro.')}<form id="cashMovementForm"><div class="modal-form"><label>Tipo<select name="type"><option>Entrada</option><option>Saída</option></select></label><label>Valor (Kz)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Classificação<select name="classification"><option value="Ajuste de caixa">Ajuste de caixa</option><option value="Retirada pessoal">Retirada pessoal</option><option value="Pagamento de dívida antiga">Pagamento de dívida antiga</option><option value="Entrada de capital">Entrada de capital</option></select></label><label class="full" id="debtTargetField" hidden>Dívida a liquidar<select name="debtTarget"><option value="">Seleccione uma dívida pendente</option>${data.purchases.filter(item => Number(item.balanceDue || 0) > 0).map(item => `<option value="purchase:${item.id}">Fornecedor · ${escapeHtml(item.reference)} · ${money(item.balanceDue)}</option>`).join('')}${data.expenses.filter(item => Number(item.balanceDue || 0) > 0).map(item => `<option value="expense:${item.id}">Despesa · ${escapeHtml(item.description)} · ${money(item.balanceDue)}</option>`).join('')}</select></label><label class="full">Motivo<input name="note" required placeholder="Ex.: retirada do proprietário, liquidação de dívida antiga" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">${sellerRequest ? 'Enviar para aprovação' : 'Guardar movimento'}</button></div></form>`);
  $('#cashMovementForm').elements.classification.addEventListener('change', event => { const field = $('#debtTargetField'); field.hidden = event.target.value !== 'Pagamento de dívida antiga'; $('#cashMovementForm').elements.type.value = event.target.value === 'Pagamento de dívida antiga' || event.target.value === 'Retirada pessoal' ? 'Saída' : $('#cashMovementForm').elements.type.value; });
  $('#cashMovementForm').addEventListener('submit', event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0 || !values.note.trim()) return notify('Introduza um valor e um motivo válidos.');
    const snapshot = captureDataSnapshot();
    if (sellerRequest) {
      data.cashMovementRequests ||= [];
      data.cashMovementRequests.push({ id: uid('cashreq'), sessionId: session.id, locationId: session.locationId, userId: currentUser.id, requestedAt: new Date().toISOString(), type: values.type, amount: roundMoney(amount), note: values.note.trim(), status: 'Pendente', decidedBy: '', decidedAt: '', decisionNote: '' });
      audit('Pedido de movimento de caixa', `${values.type} · ${money(amount)} · ${values.note.trim()}`);
    } else {
      const classification = values.classification || 'Ajuste de caixa';
      if (classification === 'Pagamento de dívida antiga') {
        if (values.type !== 'Saída') return notify('O pagamento de uma dívida deve ser registado como saída.');
        const [debtType, debtId] = String(values.debtTarget || '').split(':');
        const debt = debtType === 'purchase' ? data.purchases.find(item => item.id === debtId) : debtType === 'expense' ? data.expenses.find(item => item.id === debtId) : null;
        if (!debt || amount > Number(debt.balanceDue || 0) + 0.001) return notify('Seleccione uma dívida pendente e indique um valor que não ultrapasse o saldo.');
        const paymentId = uid(debtType === 'purchase' ? 'suppay' : 'exppay');
        debt.amountPaid = roundMoney(Number(debt.amountPaid || 0) + amount); debt.balanceDue = roundMoney(Math.max(0, Number(debt.balanceDue || 0) - amount)); debt.paymentStatus = debt.balanceDue === 0 ? 'Pago' : 'Parcial';
        if (debtType === 'purchase') { data.supplierPayments.push({ id: paymentId, purchaseId: debt.id, supplierId: debt.supplierId, userId: currentUser.id, cashSessionId: session.id, date: new Date().toISOString(), amount: roundMoney(amount), payment: 'Dinheiro', note: values.note.trim() }); postFinancialEntry({ idempotencyKey: `supplier-payment:${paymentId}`, sourceType: 'supplier-payment', sourceId: paymentId, eventType: 'Pagamento de dívida', category: 'Liquidação de fornecedor', description: values.note.trim(), amount, locationId: debt.locationId, cashImpact: -amount, liabilityImpact: -amount, payment: 'Dinheiro' }); }
        else { data.expensePayments.push({ id: paymentId, expenseId: debt.id, userId: currentUser.id, cashSessionId: session.id, date: new Date().toISOString(), amount: roundMoney(amount), payment: 'Dinheiro', note: values.note.trim() }); postFinancialEntry({ idempotencyKey: `expense-payment:${paymentId}`, sourceType: 'expense-payment', sourceId: paymentId, eventType: 'Liquidação de despesa', category: 'Pagamento de despesa', description: values.note.trim(), amount, locationId: debt.locationId, cashImpact: -amount, liabilityImpact: -amount, payment: 'Dinheiro' }); }
        const debtMovement = { id: uid('cashmov'), sessionId: session.id, userId: currentUser.id, date: new Date().toISOString(), type: 'Saída', amount: roundMoney(amount), note: values.note.trim() }; data.cashMovements.push(debtMovement);
      } else {
        const movement = { id: uid('cashmov'), sessionId: session.id, userId: currentUser.id, date: new Date().toISOString(), type: values.type, amount: roundMoney(amount), note: values.note.trim() };
        data.cashMovements.push(movement); const sign = movement.type === 'Saída' ? -1 : 1; postFinancialEntry({ idempotencyKey: `cash-movement:${movement.id}`, sourceType: 'cash-movement', sourceId: movement.id, eventType: movement.type === 'Saída' ? classification : 'Entrada manual', category: classification, description: movement.note, amount: movement.amount, locationId: session.locationId, cashImpact: sign * movement.amount, cashAccountImpact: sign * movement.amount, bankAccountImpact: 0, profitImpact: 0 });
      }
      audit(`Movimento de caixa: ${values.type}`, `${values.note.trim()} — ${money(amount)}`);
    }
    if (!persistOrRollback(snapshot, false)) return;
    closeModal(); notify(sellerRequest ? 'Pedido enviado. Aguarde a aprovação do administrador.' : 'Movimento de caixa registado.'); renderCash();
  });
}
function renderCashMovementApprovals() {
  const panel = $('#cashApprovalPanel'); if (!panel) return;
  const visible = currentUser?.role === 'Administrador';
  panel.hidden = !visible;
  if (visible) {
    const requests = (data.cashMovementRequests || []).filter(item => item.status === 'Pendente').sort((a,b) => new Date(a.requestedAt) - new Date(b.requestedAt));
    $('#cashApprovalCount').textContent = `${requests.length} pendente${requests.length === 1 ? '' : 's'}`;
    $('#cashApprovalTable').innerHTML = requests.length ? requests.map(item => `<tr><td>${fullDate(item.requestedAt)}</td><td>${escapeHtml(userById(item.userId)?.name || 'Vendedor')}</td><td><span class="status ${item.type === 'Saída' ? 'danger' : 'completed'}">${item.type}</span></td><td class="money"><b>${money(item.amount)}</b></td><td>${escapeHtml(item.note)}</td><td>${escapeHtml(data.cashSessions.find(s => s.id === item.sessionId)?.status === 'Aberto' ? 'Aberto' : 'Fechado')}</td><td><button class="action-btn" data-cash-request="approve" data-id="${item.id}">Aprovar</button> <button class="action-btn text-danger" data-cash-request="reject" data-id="${item.id}">Rejeitar</button></td></tr>`).join('') : emptyRow(7, 'Não existem pedidos pendentes.');
  }
  const minePanel = $('#cashMyRequestsPanel');
  if (minePanel) {
    const mine = (data.cashMovementRequests || []).filter(item => item.userId === currentUser.id).sort((a,b) => new Date(b.requestedAt) - new Date(a.requestedAt));
    minePanel.hidden = !isSeller();
    if (isSeller()) $('#cashMyRequestsTable').innerHTML = mine.length ? mine.map(item => `<tr><td>${fullDate(item.requestedAt)}</td><td>${escapeHtml(item.type)}</td><td class="money">${money(item.amount)}</td><td>${escapeHtml(item.note)}</td><td><span class="status ${item.status === 'Aprovado' ? 'completed' : item.status === 'Rejeitado' ? 'danger' : 'pending'}">${escapeHtml(item.status)}</span></td></tr>`).join('') : emptyRow(5, 'Ainda não enviou pedidos.');
  }
}
function decideCashMovementRequest(id, decision) {
  if (currentUser?.role !== 'Administrador') return notify('Só o administrador pode decidir estes pedidos.');
  const request = (data.cashMovementRequests || []).find(item => item.id === id && item.status === 'Pendente');
  if (!request) return notify('Este pedido já foi decidido ou não existe.');
  const session = data.cashSessions.find(item => item.id === request.sessionId);
  if (decision === 'approve' && (!session || session.status !== 'Aberto')) return notify('Não é possível aprovar: o turno original já está fechado.');
  const snapshot = captureDataSnapshot();
  request.status = decision === 'approve' ? 'Aprovado' : 'Rejeitado'; request.decidedBy = currentUser.id; request.decidedAt = new Date().toISOString();
  if (decision === 'approve') {
    const approvedMovement = { id: uid('cashmov'), sessionId: request.sessionId, userId: request.userId, date: new Date().toISOString(), type: request.type, amount: request.amount, note: request.note, approvedBy: currentUser.id, requestId: request.id }; data.cashMovements.push(approvedMovement); postFinancialEntry({ idempotencyKey: `cash-request:${request.id}:approved`, sourceType: 'cash-request', sourceId: request.id, eventType: request.type === 'Saída' ? 'Saída manual aprovada' : 'Entrada manual aprovada', category: 'Ajuste de caixa', description: request.note, amount: request.amount, locationId: session.locationId, cashImpact: request.type === 'Saída' ? -request.amount : request.amount, cashAccountImpact: request.type === 'Saída' ? -request.amount : request.amount, bankAccountImpact: 0 });
    audit('Pedido de movimento aprovado', `${request.type} · ${money(request.amount)} · solicitado por ${userById(request.userId)?.name || request.userId}`);
  } else audit('Pedido de movimento rejeitado', `${request.type} · ${money(request.amount)} · ${request.note}`);
  if (!persistOrRollback(snapshot, false)) return;
  notify(decision === 'approve' ? 'Pedido aprovado e movimento lançado no caixa.' : 'Pedido rejeitado.'); renderCash();
}

function cashCloseModal() {
  if (sessionLocked) return accountModal();
  const session = currentCashSession(); if (!session) return cashOpenModal(); const values = cashSessionAmounts(session);
  openModal(`${modalHeader('Fechar caixa', 'Conte o dinheiro físico antes de confirmar o fecho.')}<div class="sale-summary"><div><span>Fundo inicial</span><strong>${money(values.opening)}</strong></div><div><span>Vendas em dinheiro</span><strong>${money(values.sales)}</strong></div><div><span>Movimentos líquidos</span><strong>${money(values.in - values.out)}</strong></div><div><span>Valor esperado</span><strong>${money(values.expected)}</strong></div></div><form id="cashCloseForm"><div class="modal-form"><label>Valor contado (Kz)<input name="countedAmount" type="number" min="0" step="0.01" required value="${values.expected.toFixed(2)}" /></label><label>Diferença<input id="cashDifference" value="0,00 Kz" disabled /></label><label class="full">Observação de fecho<input name="closingNote" placeholder="Explique qualquer diferença encontrada" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar fecho</button></div></form>`);
  const form = $('#cashCloseForm'); const refreshDifference = () => { $('#cashDifference').value = money(Number(form.elements.countedAmount.value || 0) - values.expected); }; form.elements.countedAmount.addEventListener('input', refreshDifference);
  form.addEventListener('submit', event => { event.preventDefault(); const formValues = Object.fromEntries(new FormData(form).entries()); const counted = Number(formValues.countedAmount); if (!Number.isFinite(counted) || counted < 0) return notify('Introduza um valor contado válido.'); const difference = roundMoney(counted - values.expected); if (difference !== 0 && !formValues.closingNote.trim()) return notify('Explique a diferença de caixa antes de fechar.'); const snapshot = captureDataSnapshot(); Object.assign(session, { status: 'Fechado', closedAt: new Date().toISOString(), countedAmount: roundMoney(counted), expectedAmount: roundMoney(values.expected), difference, closingNote: formValues.closingNote.trim() }); audit('Fecho de caixa', `Esperado: ${money(values.expected)} · Contado: ${money(counted)} · Diferença: ${money(difference)}`); if (!persistOrRollback(snapshot, false)) return; closeModal(); notify('Caixa fechado e registado.'); renderCash(); });
}
function renderDocuments() { filterDocuments(); }
function filterDocuments() {
  const search = $('.filter-input[data-table="documents"]').value.trim().toLowerCase(); const status = $('#documentStatusFilter').value;
  const sales = data.sales.filter(sale => { const customer = saleCustomer(sale); const owner = !isSeller() || sale.operatorId === currentUser.id; return owner && (!status || sale.status === status) && (!search || `${sale.reference} ${customer.name} ${customer.nif}`.toLowerCase().includes(search)); });
  $('#documentsTable').innerHTML = sales.length ? [...sales].sort((a,b) => new Date(b.date) - new Date(a.date)).map(sale => { const customer = saleCustomer(sale); const canReturn = canManage() && sale.status !== 'Devolvida'; return `<tr><td>${shortDate(sale.date)}</td><td><b>${escapeHtml(sale.reference)}</b><br><small class="muted">${escapeHtml(sale.documentType || 'Documento')}</small></td><td>${escapeHtml(customer.name)}</td><td>${escapeHtml(customer.nif || '—')}</td><td>${escapeHtml(sale.payment)}</td><td class="money"><b>${money(sale.total)}</b></td><td><span class="status ${sale.status === 'Devolvida' ? 'danger' : (saleBalanceDue(sale) ? 'pending' : 'completed')}">${sale.status === 'Devolvida' ? 'Devolvida' : (saleBalanceDue(sale) ? 'Em dívida' : 'Concluída')}</span></td><td><button class="action-btn" data-document-action="print" data-id="${sale.id}">Imprimir</button>${canManage() && sale.status !== 'Devolvida' ? `<button class="action-btn" data-document-action="fiscal-register" data-id="${sale.id}">Preparar registo fiscal</button>` : ''}${canReturn ? `<button class="action-btn text-danger" data-document-action="return" data-id="${sale.id}">Devolver</button>` : ''}</td></tr>`; }).join('') : emptyRow(8, isSeller() ? 'Ainda não realizou vendas nesta sessão.' : 'Nenhum documento encontrado.');
}
function canAccessDocument(sale) { return Boolean(sale && (!isSeller() || sale.operatorId === currentUser.id)); }
function returnSaleModal(sale) {
  if (!canManage()) return notify('Apenas gerentes e administradores podem processar devoluções.');
  if (!sale || sale.status === 'Devolvida') return notify('Este documento já foi devolvido.');
  const refundable = Math.max(0, Number(sale.amountPaid || 0));
  openModal(`${modalHeader('Processar devolução', `Documento ${sale.reference} · ${money(sale.total)}`)}<p class="modal-note">A devolução cria uma nota de crédito interna, repõe todo o stock e anula o saldo pendente. Valor já pago a devolver: <b>${money(refundable)}</b>.</p><form id="returnForm"><div class="modal-form">${refundable ? `<label>Meio de reembolso<select name="refundPayment"><option ${sale.payment === 'Dinheiro' ? 'selected' : ''}>Dinheiro</option><option ${sale.payment === 'Transferência' ? 'selected' : ''}>Transferência</option><option ${sale.payment === 'Multicaixa' ? 'selected' : ''}>Multicaixa</option><option>Crédito em conta</option></select></label><label>Valor a reembolsar (Kz)<input name="refundAmount" type="number" min="0" max="${refundable}" step="0.01" required value="${refundable.toFixed(2)}" /></label>` : '<div class="full payment-feedback">Não existe valor pago a reembolsar; será anulada apenas a dívida do documento.</div>'}<label class="full">Motivo da devolução<textarea name="reason" required rows="3" placeholder="Ex.: artigo danificado, troca autorizada"></textarea></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar devolução</button></div></form>`);
  $('#returnForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const reason = values.reason.trim(); const refundAmount = refundable ? Number(values.refundAmount) : 0; const receivableBeforeReturn = saleBalanceDue(sale); const costBeforeReturn = sum(sale.items, item => Number(item.cost || 0) * Number(item.quantity || 0)); if (!Number.isFinite(refundAmount) || refundAmount < 0 || refundAmount > refundable || Math.abs(refundAmount - refundable) > 0.01) return notify('A devolução total exige o reembolso integral do valor já recebido. Para uma compensação parcial, não processe a devolução total.'); const saleLocationId = sale.locationId || currentLocationId(); const snapshot = captureDataSnapshot(); const session = values.refundPayment === 'Dinheiro' && refundAmount > 0 ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === saleLocationId) : null; if (values.refundPayment === 'Dinheiro' && refundAmount > 0 && !session) return notify('Abra o seu caixa na loja da venda antes de efectuar um reembolso em dinheiro.'); sale.status = 'Devolvida'; sale.paymentStatus = 'Anulada'; sale.balanceDue = 0; sale.items.forEach(item => { const product = productById(item.productId); if (product) { const returnedQty = Number(item.quantity); const stockBefore = totalStock(product); const historicalCost = Number(item.cost || 0); const weightedCost = window.VendaMaisFinance.weightedAverageCost(stockBefore, Number(product.cost || 0), returnedQty, historicalCost); changeStock(product, saleLocationId, returnedQty); product.cost = roundMoney(weightedCost); data.movements.push({ id: uid('mov'), date: new Date().toISOString(), locationId: saleLocationId, productId: product.id, productName: product.name, type: 'Entrada', quantity: Number(item.quantity), note: `Devolução ${sale.reference}` }); } }); if (session) data.cashMovements.push({ id: uid('cashmov'), sessionId: session.id, userId: currentUser.id, date: new Date().toISOString(), type: 'Saída', amount: refundAmount, note: `Reembolso ${sale.reference}` }); const creditReference = nextReference('NC', data.returns); const returnRecord = { id: uid('return'), saleId: sale.id, reference: creditReference, date: new Date().toISOString(), reason, amount: sale.total, refundAmount, refundPayment: values.refundPayment || '', userId: currentUser.id }; data.returns.push(returnRecord); postFinancialEntry({ idempotencyKey: `return:${returnRecord.id}`, sourceType: 'return', sourceId: returnRecord.id, eventType: 'Devolução de venda', category: 'Nota de crédito', description: `Devolução ${sale.reference}`, amount: sale.total, date: returnRecord.date, locationId: saleLocationId, cashImpact: -refundAmount, profitImpact: -roundMoney(Number(sale.total || 0) - Number(sale.tax || 0) - costBeforeReturn), inventoryImpact: costBeforeReturn, receivableImpact: -receivableBeforeReturn, payment: values.refundPayment || '' }); audit('Devolução / nota de crédito', `${sale.reference} · ${creditReference} · ${locationName(saleLocationId)} · reembolso ${money(refundAmount)} · ${reason}`); if (!persistOrRollback(snapshot)) return; window.VendaMaisCloud?.updateSale(sale).then(result => { if (result?.queued) notify('Devolução guardada localmente; sincronização online pendente.'); }); closeModal(); notify('Devolução registada e stock reposto.'); renderAll(); });
}

function editExpenseClassificationModal(expense) {
  if (!canManage()) return notify('Apenas a área de gestão pode alterar as despesas.');
  if (!expense) return notify('Despesa não encontrada.');
  const originalAmount = roundMoney(Number(expense.amount || 0));
  const paidBefore = Math.max(0, roundMoney(Number(expense.amountPaid ?? (expense.payment === 'Crédito' ? 0 : originalAmount))));
  openModal(`${modalHeader('Editar despesa', 'Corrija o valor e a classificação. Os movimentos de caixa/banco e os relatórios serão actualizados.')}<form id="editExpenseClassificationForm"><div class="modal-form"><label class="full">Descrição<input value="${escapeHtml(expense.description)}" disabled /></label><label>Categoria<select name="category">${['Renda','Salários','Energia','Água','Internet','Segurança','Transporte','Comunicações','Manutenção','Material de escritório','Impostos e taxas','Outras despesas'].map(value => `<option ${expense.category === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label><label>Tipo de custo<select name="costType"><option value="Fixo" ${expense.costType === 'Fixo' ? 'selected' : ''}>Fixo</option><option value="Variável" ${expense.costType !== 'Fixo' ? 'selected' : ''}>Variável</option></select></label><label class="full">Valor (Kz)<input name="amount" type="number" min="0.01" step="0.01" required value="${originalAmount.toFixed(2)}" /></label></div><div class="modal-note">Se a despesa já teve pagamentos, o novo valor não pode ser inferior ao que já foi pago. A alteração fica registada no histórico de auditoria.</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar alterações</button></div></form>`);
  $('#editExpenseClassificationForm').addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const nextAmount = roundMoney(Number(values.amount));
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) return notify('Introduza um valor de despesa válido.');
    if (nextAmount + 0.001 < paidBefore) return notify(`O novo valor não pode ser inferior ao que já foi pago (${money(paidBefore)}).`);
    if (!['Fixo','Variável'].includes(values.costType)) return notify('Seleccione Fixo ou Variável.');
    const snapshot = captureDataSnapshot();
    const previousType = expense.costType || 'Variável';
    const previousCategory = expense.category || 'Outras despesas';
    const previousPayment = roundMoney(Number(expense.amountPaid ?? (expense.payment === 'Crédito' ? 0 : originalAmount)));
    const oldAmount = originalAmount;
    expense.amount = nextAmount;
    expense.amountPaid = previousPayment;
    expense.balanceDue = roundMoney(Math.max(0, nextAmount - previousPayment));
    expense.paymentStatus = expense.balanceDue > 0 ? 'Pendente' : 'Pago';
    expense.category = values.category;
    expense.costType = values.costType;

    // Keep the original cash drawer movement aligned with the corrected expense.
    if (expense.payment === 'Dinheiro' && expense.cashSessionId) {
      const cashMovement = (data.cashMovements || []).find(item => item.sessionId === expense.cashSessionId && item.note === `Despesa: ${expense.description}`);
      if (cashMovement) cashMovement.amount = nextAmount;
    }

    // Update the original journal row instead of creating a duplicate movement.
    (data.journalEntries || []).filter(entry => entry.sourceType === 'expense' && entry.sourceId === expense.id).forEach(entry => {
      const paid = Math.max(0, Number(expense.amountPaid || 0));
      const split = window.VendaMaisFinance?.splitPaymentImpact(-paid, expense.payment) || { cash: expense.payment === 'Dinheiro' ? -paid : 0, bank: 0 };
      entry.amount = nextAmount;
      entry.category = values.costType === 'Fixo' ? 'Despesa fixa' : 'Despesa variável';
      entry.description = expense.description;
      entry.profitImpact = -nextAmount;
      entry.cashImpact = -paid;
      entry.cashAccountImpact = split.cash;
      entry.bankAccountImpact = split.bank;
      entry.liabilityImpact = expense.balanceDue;
      entry.payment = expense.payment;
    });
    audit('Despesa corrigida', `${expense.description} · ${money(oldAmount)} → ${money(nextAmount)} · ${previousCategory} → ${values.category} · ${previousType} → ${values.costType}`, {
      entityType: 'expense', entityId: expense.id, locationId: expense.locationId || currentLocationId(),
      eventData: { before: { amount: oldAmount, category: previousCategory, costType: previousType, amountPaid: previousPayment }, after: { amount: nextAmount, category: values.category, costType: values.costType, amountPaid: previousPayment } }
    });
    if (!persistOrRollback(snapshot, false)) return notify('Não foi possível guardar a alteração.');
    closeModal(); renderAll(); notify(`Despesa actualizada: ${money(nextAmount)}.`);
  });
}

function expenseModal() {
  if (!canManage()) return notify('Apenas a área de gestão pode registar despesas.');
  openModal(`${modalHeader('Registar despesa', 'Classifique o custo e, se for recorrente, o sistema considera-o automaticamente em cada mês.')}<form id="expenseForm"><div class="modal-form"><label class="full">Descrição<input name="description" required maxlength="120" placeholder="Ex.: renda, energia, internet" /></label><label>Categoria<select name="category"><option>Renda</option><option>Salários</option><option>Energia</option><option>Água</option><option>Internet</option><option>Segurança</option><option>Transporte</option><option>Comunicações</option><option>Manutenção</option><option>Material de escritório</option><option>Impostos e taxas</option><option>Outras despesas</option></select></label><label>Tipo de custo<select name="costType"><option value="Fixo">Fixo</option><option value="Variável">Variável</option></select></label><label>Valor (Kz)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Data de início<input name="date" type="date" required value="${dateISO()}" /></label><label>Periodicidade<select name="recurrence"><option value="Única">Uma vez</option><option value="Mensal">Mensal (recorrente)</option></select></label><label>Loja<select name="locationId">${activeLocations().map(location => `<option value="${location.id}" ${location.id === currentLocationId() ? 'selected' : ''}>${escapeHtml(location.name)}</option>`).join('')}</select></label><label>Meio de pagamento<select name="payment"><option>Dinheiro</option><option>Multicaixa</option><option>Transferência</option><option>Crédito</option></select></label><label class="full">Observação<input name="note" maxlength="240" placeholder="Referência ou informação adicional" /></label><label class="full"><span><input name="coversConfiguredCost" type="checkbox" /> Esta despesa corresponde a um custo fixo já configurado nesta loja</span></label></div><div class="modal-note">Uma despesa mensal recorrente é projectada nos relatórios de cada mês. Marque a opção apenas quando esta despesa substituir o mesmo custo fixo configurado, para evitar duplicação.</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar despesa</button></div></form>`);
  $('#expenseForm').addEventListener('submit', event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) return notify('Introduza um valor de despesa válido.');
    if (values.payment === 'Crédito' && values.recurrence === 'Mensal') return notify('Registe cada despesa a crédito como uma ocorrência única, para controlar correctamente cada factura e pagamento.');
    const fixedCategories = ['Renda', 'Salários', 'Energia', 'Água', 'Internet', 'Segurança'];
    const variableCategories = ['Transporte', 'Manutenção', 'Material de escritório', 'Impostos e taxas'];
    const classificationMismatch = (fixedCategories.includes(values.category) && values.costType !== 'Fixo') || (variableCategories.includes(values.category) && values.costType !== 'Variável');
    if (classificationMismatch && !confirm('A categoria e o tipo de custo parecem não corresponder. Deseja guardar mesmo assim?')) return;
    const locationId = values.locationId || currentLocationId();
    const cashSession = values.payment === 'Dinheiro' ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === locationId) : null;
    if (values.payment === 'Dinheiro' && !cashSession) return notify('Abra o seu caixa nesta loja antes de registar uma despesa paga em dinheiro.');
    const snapshot = captureDataSnapshot();
    const expense = { id: uid('expense'), date: values.date, description: values.description.trim(), category: values.category, costType: values.costType, recurrence: values.recurrence, amount: roundMoney(amount), payment: values.payment, amountPaid: values.payment === 'Crédito' ? 0 : roundMoney(amount), balanceDue: values.payment === 'Crédito' ? roundMoney(amount) : 0, paymentStatus: values.payment === 'Crédito' ? 'Pendente' : 'Pago', note: values.note.trim(), coversConfiguredCost: values.coversConfiguredCost === 'on', locationId, userId: currentUser.id, cashSessionId: cashSession?.id || '', createdAt: new Date().toISOString() };
    data.expenses.push(expense);
    if (cashSession) data.cashMovements.push({ id: uid('cashmov'), sessionId: cashSession.id, userId: currentUser.id, date: `${values.date}T12:00:00`, type: 'Saída', amount: expense.amount, note: `Despesa: ${expense.description}` });
    postFinancialEntry({ idempotencyKey: `expense:${expense.id}:created`, sourceType: 'expense', sourceId: expense.id, eventType: 'Despesa', category: expense.costType === 'Fixo' ? 'Despesa fixa' : 'Despesa variável', description: expense.description, amount: expense.amount, date: `${values.date}T12:00:00`, locationId, cashImpact: -Number(expense.amountPaid || 0), profitImpact: -expense.amount, liabilityImpact: Number(expense.balanceDue || 0), payment: values.payment });
    audit('Despesa registada', `${expense.description} · ${money(amount)} · ${expense.costType} · ${locationName(expense.locationId)} · ${expense.recurrence}`);
    if (!persistOrRollback(snapshot, false)) return;
    closeModal(); renderReports(); notify('Despesa registada com sucesso.');
  });
}

function expenseOccurrences(start, end) {
  const rows = [];
  data.expenses.forEach(expense => {
    if (expense.recurrence !== 'Mensal') {
      if (expense.date >= start && expense.date <= end) rows.push({ ...expense, occurrenceDate: expense.date });
      return;
    }
    const first = new Date(`${expense.date}T12:00:00`); const cursor = new Date(`${start.slice(0, 7)}-01T12:00:00`); cursor.setDate(1);
    while (cursor <= new Date(`${end}T12:00:00`)) {
      const year = cursor.getFullYear(), month = cursor.getMonth(); const day = Math.min(first.getDate(), new Date(year, month + 1, 0).getDate());
      const occurrenceDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (occurrenceDate >= expense.date && occurrenceDate >= start && occurrenceDate <= end) rows.push({ ...expense, occurrenceDate });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  });
  return rows;
}
function weekOfMonth(dateValue) { return Math.floor((Number(dateValue.slice(8, 10)) - 1) / 7) + 1; }
function dateFromISO(value) { return new Date(`${String(value).slice(0, 10)}T12:00:00`); }
function isoFromDate(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function daysInMonth(year, monthIndex) { return new Date(year, monthIndex + 1, 0).getDate(); }
function inclusiveDays(start, end) { return Math.max(0, Math.round((dateFromISO(end) - dateFromISO(start)) / 86400000) + 1); }
function monthKeysBetween(start, end) {
  const keys = []; const cursor = new Date(`${start.slice(0, 7)}-01T12:00:00`); const final = new Date(`${end.slice(0, 7)}-01T12:00:00`);
  while (cursor <= final) { keys.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`); cursor.setMonth(cursor.getMonth() + 1); }
  return keys;
}
function shortMonth(value) { return new Intl.DateTimeFormat('pt-PT', { month: 'short', year: 'numeric' }).format(dateFromISO(`${value.slice(0, 7)}-01`)); }
function allocatedMonthlyCost(monthlyValue, start, end) {
  return monthKeysBetween(start, end).reduce((total, monthKey) => {
    const [year, month] = monthKey.split('-').map(Number); const monthStartValue = `${monthKey}-01`; const monthEndValue = `${monthKey}-${String(daysInMonth(year, month - 1)).padStart(2, '0')}`;
    const includedStart = start > monthStartValue ? start : monthStartValue; const includedEnd = end < monthEndValue ? end : monthEndValue;
    return total + window.VendaMaisFinance.prorateMonthlyCost(monthlyValue, inclusiveDays(includedStart, includedEnd), daysInMonth(year, month - 1));
  }, 0);
}
function saleOperatorName(sale) { return sale.operatorName || userById(sale.operatorId)?.name || 'Sem vendedor atribuído'; }
function sellerKey(sale) { return sale.operatorId || (sale.operatorName ? `legacy:${sale.operatorName}` : 'unassigned'); }
function paymentMethods(sales) { return [...new Set(['Dinheiro', 'Multicaixa', 'Transferência', 'Crédito', 'Outro', ...sales.map(sale => sale.payment).filter(Boolean)])]; }
function reportStores(locationFilter = 'all') { return data.locations.filter(location => location.type === 'Loja' && location.active && (locationFilter === 'all' || location.id === locationFilter)); }
function fixedExpenseCategories(label) {
  const map = { Renda: ['Renda'], Energia: ['Energia e água'], Água: ['Energia e água'], Internet: ['Comunicações'], Salários: ['Salários'], Segurança: ['Outras despesas'], Outros: ['Outras despesas'] };
  return map[label] || [label];
}
function configuredFixedCostRows(stores, start, end, expenses = []) {
  return stores.flatMap(location => FIXED_COST_LABELS.map(label => {
    const monthly = Number(location.fixedCosts?.[label] || 0);
    if (monthly <= 0) return null;
    const categories = fixedExpenseCategories(label);
    const months = monthKeysBetween(start, end);
    let allocated = 0;
    let coveredByActual = false;
    months.forEach(monthKey => {
      const [year, month] = monthKey.split('-').map(Number);
      const monthStart = `${monthKey}-01`;
      const monthEnd = `${monthKey}-${String(daysInMonth(year, month - 1)).padStart(2, '0')}`;
      const includedStart = start > monthStart ? start : monthStart;
      const includedEnd = end < monthEnd ? end : monthEnd;
      const hasActualExpense = window.VendaMaisFinance.hasActualFixedExpense(expenses, location.id, categories, monthKey);
      if (hasActualExpense) coveredByActual = true;
      else allocated += window.VendaMaisFinance.prorateMonthlyCost(monthly, inclusiveDays(includedStart, includedEnd), daysInMonth(year, month - 1));
    });
    return { location, label, monthly, allocated: roundMoney(allocated), coveredByActual };
  }).filter(Boolean));
}
function calculateReport(start, end, locationFilter = 'all') {
  const inLocation = item => locationFilter === 'all' || item.locationId === locationFilter;
  const sales = salesBetween(start, end).filter(inLocation); const expenses = expenseOccurrences(start, end).filter(inLocation); const receipts = data.receipts.filter(receipt => { const sale = data.sales.find(item => item.id === receipt.saleId); const date = String(receipt.date || '').slice(0, 10); return date >= start && date <= end && sale && inLocation(sale) && sale.status !== 'Devolvida'; }); const stores = reportStores(locationFilter);
  const configuredFixed = configuredFixedCostRows(stores, start, end, expenses); const configuredFixedTotal = roundMoney(sum(configuredFixed, row => row.allocated));
  const registeredFixed = roundMoney(sum(expenses.filter(item => item.costType === 'Fixo'), item => item.amount)); const variableTotal = roundMoney(sum(expenses.filter(item => item.costType !== 'Fixo'), item => item.amount));
  const revenue = roundMoney(sum(sales, sale => sale.total)); const tax = roundMoney(sum(sales, sale => sale.tax)); const netRevenue = roundMoney(revenue - tax); const cogs = roundMoney(sum(sales, saleCost)); const grossProfit = roundMoney(netRevenue - cogs);
  const salesIssues = sales.reduce((count, sale) => {
    const items = Array.isArray(sale.items) ? sale.items : [];
    const missingCosts = items.filter(item => { const cost = Number(item.cost); return item.cost === undefined || item.cost === null || !Number.isFinite(cost) || cost <= 0; }).length;
    const subtotal = Number(sale.subtotal), discountValue = Number(sale.discountValue || 0), taxValue = Number(sale.tax), total = Number(sale.total);
    const lineSubtotal = roundMoney(sum(items, item => Number(item.price) * Number(item.quantity)));
    const totalsInvalid = ![subtotal, discountValue, taxValue, total].every(Number.isFinite) || subtotal < 0 || discountValue < 0 || taxValue < 0 || total < 0 || Math.abs(roundMoney(subtotal - discountValue + taxValue) - total) > 0.02 || Math.abs(lineSubtotal - subtotal) > 0.02;
    const settlementInvalid = sale.settlementIntegrityWarning === true || !window.VendaMaisFinance.validateSettlement(total, sale.amountPaid, sale.balanceDue).valid;
    return count + missingCosts + Number(totalsInvalid) + Number(settlementInvalid);
  }, 0);
  const purchaseIssues = data.purchases.filter(inLocation).reduce((count, purchase) => {
    const items = Array.isArray(purchase.items) ? purchase.items : [];
    const lineTotal = roundMoney(sum(items, item => Number(item.unitCost) * Number(item.quantity)));
    const total = Number(purchase.total);
    const totalsInvalid = !Number.isFinite(total) || total < 0 || Math.abs(lineTotal - total) > 0.02;
    const settlementInvalid = purchase.settlementIntegrityWarning === true || !window.VendaMaisFinance.validateSettlement(total, purchase.amountPaid, purchase.balanceDue).valid;
    return count + Number(totalsInvalid) + Number(settlementInvalid);
  }, 0);
  const costIssues = salesIssues + purchaseIssues;
  const fixedTotal = roundMoney(configuredFixedTotal + registeredFixed); const operatingCosts = roundMoney(fixedTotal + variableTotal); const profit = roundMoney(grossProfit - operatingCosts);
  const receivable = roundMoney(sum(sales, saleBalanceDue)); const payable = roundMoney(sum(data.purchases.filter(purchase => Number(purchase.balanceDue || 0) > 0 && inLocation(purchase)), purchase => purchase.balanceDue) + sum(data.expenses.filter(expense => Number(expense.balanceDue || 0) > 0 && inLocation(expense)), expense => expense.balanceDue));
  const stockValue = roundMoney(sum(data.products, product => sum(Object.entries(product.stockByLocation || {}).filter(([id]) => locationFilter === 'all' || id === locationFilter), ([id, qty]) => Number(qty || 0) * Number(product.cost || 0))));
  return { start, end, locationFilter, sales, receipts, expenses, stores, configuredFixed, configuredFixedTotal, registeredFixed, fixedTotal, variableTotal, operatingCosts, revenue, tax, netRevenue, cogs, grossProfit, profit, receivable, payable, stockValue, costIssues, profitReliable: costIssues === 0 };
}
function previousPeriod(start, end) {
  const days = inclusiveDays(start, end); const previousEnd = dateFromISO(start); previousEnd.setDate(previousEnd.getDate() - 1);
  const previousStart = new Date(previousEnd); previousStart.setDate(previousStart.getDate() - days + 1);
  return { start: isoFromDate(previousStart), end: isoFromDate(previousEnd) };
}
function reportTrendHtml(report) {
  const days = inclusiveDays(report.start, report.end); const buckets = new Map();
  if (days <= 31) {
    for (let i = 0; i < days; i++) { const date = dateFromISO(report.start); date.setDate(date.getDate() + i); const key = isoFromDate(date); buckets.set(key, { label: key.slice(8, 10) + '/' + key.slice(5, 7), sales: 0, expenses: 0 }); }
    report.sales.forEach(sale => { const row = buckets.get(sale.date.slice(0, 10)); if (row) row.sales += Number(sale.total || 0); });
    report.expenses.forEach(expense => { const row = buckets.get(expense.occurrenceDate); if (row) row.expenses += Number(expense.amount || 0); });
  } else {
    monthKeysBetween(report.start, report.end).forEach(month => buckets.set(month, { label: shortMonth(month), sales: 0, expenses: 0 }));
    report.sales.forEach(sale => { const row = buckets.get(sale.date.slice(0, 7)); if (row) row.sales += Number(sale.total || 0); });
    report.expenses.forEach(expense => { const row = buckets.get(expense.occurrenceDate.slice(0, 7)); if (row) row.expenses += Number(expense.amount || 0); });
  }
  const rows = [...buckets.values()]; const max = Math.max(1, ...rows.flatMap(row => [row.sales, row.expenses]));
  return rows.length ? `<div class="trend-legend"><span><i class="sales-dot"></i>Faturação</span><span><i class="expense-dot"></i>Despesas registadas</span></div><div class="trend-bars">${rows.map(row => `<div class="trend-column" title="${escapeHtml(row.label)} · Faturação ${money(row.sales)} · Despesas ${money(row.expenses)}"><div class="trend-pair"><i class="trend-bar sales-bar" style="height:${Math.max(2, row.sales / max * 100)}%"></i><i class="trend-bar expense-bar" style="height:${Math.max(2, row.expenses / max * 100)}%"></i></div><small>${escapeHtml(row.label)}</small></div>`).join('')}</div>` : '<div class="empty-state">Sem dados para o período seleccionado.</div>';
}
function statementHtml(report) {
  const resultText = report.costIssues ? 'Por apurar · dados financeiros por validar' : money(report.profit);
  return `<div class="statement-row"><span>Faturação (com IVA)</span><strong>${money(report.revenue)}</strong></div><div class="statement-row"><span>IVA incluído</span><strong>− ${money(report.tax)}</strong></div><div class="statement-row subtotal"><span>Vendas líquidas (sem IVA)</span><strong>${money(report.netRevenue)}</strong></div><div class="statement-row"><span>Custo dos produtos vendidos</span><strong>− ${money(report.cogs)}</strong></div><div class="statement-row subtotal"><span>Resultado bruto</span><strong>${money(report.grossProfit)}</strong></div><div class="statement-row"><span>Custos fixos configurados (pro rata)</span><strong>− ${money(report.configuredFixedTotal)}</strong></div><div class="statement-row"><span>Despesas fixas registadas</span><strong>− ${money(report.registeredFixed)}</strong></div><div class="statement-row subtotal"><span>Total de custos fixos</span><strong>− ${money(report.fixedTotal)}</strong></div><div class="statement-row"><span>Custos variáveis</span><strong>− ${money(report.variableTotal)}</strong></div><div class="statement-row emphasis ${report.profit < 0 || report.costIssues ? 'loss' : ''}"><span>Resultado líquido estimado</span><strong>${resultText}</strong></div><div class="statement-row information"><span>Contas a receber do período</span><strong>${money(report.receivable)}</strong></div><div class="statement-row information"><span>Contas a pagar (saldo actual)</span><strong>${money(report.payable)}</strong></div>`;
}
function productPerformance(sales) {
  const products = {};
  sales.forEach(sale => sale.items.forEach(item => {
    const key = item.productId || item.code || item.name; const gross = Number(item.quantity || 0) * Number(item.price || 0); const saleGlobalDiscount = Number(sale.subtotal || 0) > 0 ? Number(sale.discountValue || 0) - sum(sale.items || [], line => Number(line.discountValue || 0)) : 0; const discountFactor = Number(sale.subtotal || 0) > 0 ? Math.max(0, (Number(sale.subtotal) - sum(sale.items || [], line => Number(line.discountValue || 0)) - saleGlobalDiscount) / Math.max(0.01, Number(sale.subtotal) - sum(sale.items || [], line => Number(line.discountValue || 0)))) : 1;
    if (!products[key]) products[key] = { code: item.code || '—', name: item.name || 'Produto sem nome', quantity: 0, gross: 0, net: 0, cost: 0 };
    products[key].quantity += Number(item.quantity || 0); products[key].gross += gross; products[key].net += Math.max(0, gross - Number(item.discountValue || 0)) * discountFactor; products[key].cost += Number(item.cost || 0) * Number(item.quantity || 0);
  }));
  return Object.values(products).map(product => ({ ...product, margin: product.net - product.cost })).sort((a, b) => b.net - a.net);
}
function sellerOptions(sales) {
  const options = new Map(data.users.filter(user => user.role === 'Vendedor').map(user => [user.id, user.name]));
  sales.forEach(sale => options.set(sellerKey(sale), saleOperatorName(sale)));
  return [...options.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}
function sellerRollup(sales, selectedSeller = 'all') {
  const filtered = selectedSeller === 'all' ? sales : sales.filter(sale => sellerKey(sale) === selectedSeller);
  const summary = new Map(); const daily = new Map(); const monthly = new Map();
  filtered.forEach(sale => {
    const key = sellerKey(sale); const name = saleOperatorName(sale); const add = (map, mapKey, extra = {}) => { const row = map.get(mapKey) || { sellerKey: key, seller: name, count: 0, total: 0, receivable: 0, ...extra }; row.count += 1; row.total += Number(sale.total || 0); row.receivable += saleBalanceDue(sale); map.set(mapKey, row); };
    add(summary, key); add(daily, `${sale.date.slice(0, 10)}|${key}`, { date: sale.date.slice(0, 10) }); add(monthly, `${sale.date.slice(0, 7)}|${key}`, { month: sale.date.slice(0, 7) });
  });
  const values = map => [...map.values()].map(row => ({ ...row, average: row.count ? row.total / row.count : 0 }));
  return { sales: filtered, summary: values(summary).sort((a, b) => b.total - a.total), daily: values(daily).sort((a, b) => b.date.localeCompare(a.date) || a.seller.localeCompare(b.seller)), monthly: values(monthly).sort((a, b) => b.month.localeCompare(a.month) || a.seller.localeCompare(b.seller)) };
}
function renderReports() {
  const startInput = $('#reportStart'), endInput = $('#reportEnd'); if (!startInput.value) startInput.value = monthStart(); if (!endInput.value) endInput.value = dateISO();
  const locationSelect = $('#reportLocationFilter'); if (locationSelect) { const previous = locationSelect.value || 'all'; locationSelect.innerHTML = '<option value="all">Todas as lojas</option>' + activeLocations().filter(location => location.type === 'Loja').map(location => `<option value="${location.id}">${escapeHtml(location.name)}</option>`).join(''); locationSelect.value = [...locationSelect.options].some(option => option.value === previous) ? previous : 'all'; }
  const start = startInput.value, end = endInput.value, locationFilter = locationSelect?.value || 'all';
  if (!start || !end || end < start) { notify('A data final do relatório deve ser igual ou posterior à data inicial.'); return; }
  const report = calculateReport(start, end, locationFilter); const periodLabel = $('#reportPeriodLabel'); if (periodLabel) periodLabel.textContent = `Período analisado: ${reportPeriod(start, end)} · ${locationFilter === 'all' ? 'todas as lojas' : locationName(locationFilter)}`;
  const profitLabel = report.costIssues ? 'Por apurar' : money(report.profit);
  const profitHint = report.costIssues ? `${report.costIssues} inconsistência(s) de custo, IVA, total ou liquidação` : (report.revenue ? `${number(report.profit / report.revenue * 100)}% da faturação · após custos` : 'Sem vendas no período');
  $('#reportMetrics').innerHTML = [['Faturação c/ IVA', money(report.revenue), `${report.sales.length} vendas concluídas`, '↗', 'positive'], ['Vendas s/ IVA', money(report.netRevenue), 'Faturação menos IVA incluído', '◈', ''], ['Resultado líquido estimado', profitLabel, profitHint, '◇', report.costIssues ? 'warning' : (report.profit >= 0 ? 'positive' : 'warning')], ['Por receber', money(report.receivable), 'Crédito de clientes ainda em aberto', '◷', report.receivable ? 'warning' : 'positive'], ['Por pagar', money(report.payable), 'Compras e despesas a crédito', '↘', report.payable ? 'warning' : 'positive'], ['Custos operacionais', money(report.operatingCosts), 'Custos fixos + variáveis', '⌂', ''], ['Valor do stock actual', money(report.stockValue), 'Stock disponível × custo unitário registado', '▦', ''], ['Ticket médio', money(report.sales.length ? report.revenue / report.sales.length : 0), 'Faturação ÷ número de vendas', '◎', '']].map(([label, value, hint, icon, kind]) => `<article class="metric-card" title="${escapeHtml(label)}"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  $('#incomeStatement').innerHTML = statementHtml(report); if ($('#incomeStatementDetail')) $('#incomeStatementDetail').innerHTML = statementHtml(report);
  const quality = $('#reportQuality'); if (quality) { quality.hidden = report.costIssues === 0; quality.innerHTML = `<strong>Resultado ainda não pode ser confirmado.</strong><span>Existem ${report.costIssues} inconsistência(s) em custos, IVA, total ou liquidação. Confira os artigos vendidos e comprados, os cálculos, o IVA e os pagamentos antes de usar o resultado.</span>`; }
  const trend = $('#reportTrend'); if (trend) trend.innerHTML = reportTrendHtml(report);
  const prior = previousPeriod(start, end); const previous = calculateReport(prior.start, prior.end, locationFilter); const delta = previous.revenue ? ((report.revenue - previous.revenue) / previous.revenue) * 100 : (report.revenue ? null : 0);
  const comparison = $('#reportComparison'); if (comparison) comparison.innerHTML = `<div class="comparison-line"><span>Período actual</span><strong>${money(report.revenue)}</strong></div><div class="comparison-line"><span>Período anterior (${reportPeriod(prior.start, prior.end)})</span><strong>${money(previous.revenue)}</strong></div><div class="comparison-result ${delta !== null && delta < 0 ? 'negative' : 'positive'}"><b>${delta === null ? 'Sem base anterior para comparar' : `${delta >= 0 ? '+' : ''}${number(delta)}%`}</b><span>${delta === null ? 'Ainda não existem vendas no período anterior.' : 'Variação do faturamento face ao período anterior.'}</span></div>`;
  const guide = $('#calculationGuide'); if (guide) guide.innerHTML = `<div><b>Faturação</b><span>Soma das vendas concluídas no período, incluindo IVA.</span></div><div><b>Vendas líquidas</b><span>Faturação com IVA − IVA incluído.</span></div><div><b>Resultado bruto</b><span>Vendas líquidas − custo histórico dos produtos vendidos.</span></div><div><b>Custos fixos</b><span>Custos mensais configurados, proporcionais aos dias do período, + despesas fixas registadas. Evite lançar o mesmo custo duas vezes.</span></div><div><b>Resultado líquido estimado</b><span>Resultado bruto − custos fixos − custos variáveis. Se faltar custo de algum artigo vendido, o sistema apresenta “Por apurar”.</span></div><div><b>Caixa e crédito</b><span>Caixa é dinheiro efectivamente esperado nos turnos abertos. Contas a receber e a pagar são saldos, não lucro.</span></div><div><b>Ticket médio</b><span>Faturação total ÷ quantidade de vendas concluídas.</span></div><div><b>Valor do stock</b><span>Quantidade disponível × custo unitário registado de cada produto.</span></div>`;
  const paymentRows = paymentMethods(report.sales).map(method => {
    const directSales = report.sales.filter(sale => sale.payment === method && sale.payment !== 'Crédito');
    const directTotal = sum(directSales, sale => sale.amountPaid ?? sale.total);
    const receivedRows = report.receipts.filter(receipt => receipt.payment === method);
    const receivedTotal = sum(receivedRows, receipt => receipt.amount);
    const total = roundMoney(directTotal + receivedTotal);
    const count = directSales.length + receivedRows.length;
    return total > 0 ? `<div class="summary-row"><span>${escapeHtml(method)} <small class="muted">(${count})</small></span><strong>${money(total)}</strong></div>` : '';
  }).filter(Boolean); $('#paymentSummary').innerHTML = paymentRows.length ? paymentRows.join('') : '<div class="empty-state">Ainda não existem recebimentos neste período.</div>';
  $('#reportExpensesTable').innerHTML = report.expenses.length ? [...report.expenses].sort((a, b) => b.occurrenceDate.localeCompare(a.occurrenceDate)).map(expense => `<tr><td>${shortDate(expense.occurrenceDate)}</td><td><b>${escapeHtml(expense.description)}</b>${expense.note ? `<br><small class="muted">${escapeHtml(expense.note)}</small>` : ''}</td><td>${escapeHtml(locationName(expense.locationId))}</td><td>${escapeHtml(expense.category)}</td><td>${escapeHtml(expense.costType || 'Variável')} · ${expense.recurrence === 'Mensal' ? 'Mensal' : 'Única'}</td><td>${escapeHtml(expense.payment)}${Number(expense.balanceDue || 0) > 0 ? `<br><small class="text-danger">Pendente ${money(expense.balanceDue)}</small>` : ''}</td><td class="money"><b>${money(expense.amount)}</b></td><td><button class="action-btn" data-expense-edit="true" data-id="${expense.id}">Editar</button>${Number(expense.balanceDue || 0) > 0 ? ` <button class="action-btn" data-expense-action="pay" data-id="${expense.id}">Liquidar</button>` : ''}</td></tr>`).join('') : emptyRow(8, 'Sem despesas registadas neste período.');
  $('#reportSalesTable').innerHTML = report.sales.length ? [...report.sales].sort((a, b) => new Date(b.date) - new Date(a.date)).map(sale => `<tr><td>${shortDate(sale.date)}</td><td><b>${escapeHtml(sale.reference)}</b><br><small class="muted">${escapeHtml(sale.documentType || 'Venda')}</small></td><td>${escapeHtml(saleCustomerName(sale))}</td><td>${escapeHtml(saleOperatorName(sale))}</td><td>${escapeHtml(sale.payment)}${saleBalanceDue(sale) ? '<br><small class="text-danger">Em dívida</small>' : ''}</td><td class="money"><b>${money(sale.total)}</b></td></tr>`).join('') : emptyRow(6, 'Não existem vendas neste período.');
  const productRows = productPerformance(report.sales); const productTable = $('#productPerformanceTable'); if (productTable) productTable.innerHTML = productRows.length ? productRows.map(product => `<tr><td><b>${escapeHtml(product.name)}</b><br><small class="muted">${escapeHtml(product.code)}</small></td><td>${number(product.quantity)}</td><td class="money">${money(product.gross)}</td><td class="money">${money(product.net)}</td><td class="money">− ${money(product.cost)}</td><td class="money"><b class="${product.margin < 0 ? 'text-danger' : ''}">${money(product.margin)}</b></td></tr>`).join('') : emptyRow(6, 'Sem vendas de produtos no período.');
  const stores = report.stores.map(location => ({ location, result: calculateReport(start, end, location.id) })).sort((a, b) => b.result.profit - a.result.profit); const storeTable = $('#storePerformanceTable'); if (storeTable) storeTable.innerHTML = stores.length ? stores.map(({ location, result }) => `<tr><td><b>${escapeHtml(location.name)}</b></td><td class="money">${money(result.revenue)}</td><td class="money">${money(result.netRevenue)}</td><td class="money">− ${money(result.cogs)}</td><td class="money">− ${money(result.fixedTotal)}</td><td class="money">− ${money(result.variableTotal)}</td><td class="money"><b class="${result.profit < 0 || result.costIssues ? 'text-danger' : ''}">${result.costIssues ? 'Por apurar' : money(result.profit)}</b></td><td>${result.sales.length}</td></tr>`).join('') : emptyRow(8, 'Sem lojas activas para este filtro.');
  const fixedBreakdown = $('#storeFixedBreakdownTable'); if (fixedBreakdown) fixedBreakdown.innerHTML = report.configuredFixed.length ? report.configuredFixed.map(row => `<tr><td><b>${escapeHtml(row.location.name)}</b></td><td>${row.label}</td><td class="money">${money(row.monthly)}</td><td class="money"><b>${money(row.allocated)}</b>${row.coveredByActual ? '<br><small class="muted">Parcialmente coberto por despesa real</small>' : ''}</td></tr>`).join('') : emptyRow(4, 'Configure os custos fixos em Definições → Lojas & armazéns.');
  const weekly = new Map(); report.sales.forEach(sale => { const month = sale.date.slice(0, 7); const week = weekOfMonth(sale.date.slice(0, 10)); const key = `${month}|${week}`; const row = weekly.get(key) || { month, week, count: 0, total: 0 }; row.count += 1; row.total += Number(sale.total || 0); weekly.set(key, row); }); const weeklyRows = monthKeysBetween(start, end).flatMap(month => Array.from({ length: 5 }, (_, index) => weekly.get(`${month}|${index + 1}`) || { month, week: index + 1, count: 0, total: 0 })); const weeklyTable = $('#weeklySalesTable'); if (weeklyTable) weeklyTable.innerHTML = weeklyRows.map(row => `<tr><td>${shortMonth(row.month)}</td><td><b>Semana ${row.week}</b></td><td>${row.count}</td><td class="money"><b>${money(row.total)}</b></td></tr>`).join('');
  const sellerSelect = $('#sellerReportFilter'); const previousSeller = sellerSelect?.value || 'all'; if (sellerSelect) { sellerSelect.innerHTML = '<option value="all">Todos os vendedores</option>' + sellerOptions(report.sales).map(([id, name]) => `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`).join(''); sellerSelect.value = [...sellerSelect.options].some(option => option.value === previousSeller) ? previousSeller : 'all'; }
  const sellerData = sellerRollup(report.sales, sellerSelect?.value || 'all'); const sellerSales = sellerData.sales; const sellerMetricTarget = $('#sellerMetrics'); if (sellerMetricTarget) sellerMetricTarget.innerHTML = [['Faturação', money(sum(sellerSales, sale => sale.total)), `${sellerSales.length} vendas concluídas`, '↗', 'positive'], ['Média por venda', money(sellerSales.length ? sum(sellerSales, sale => sale.total) / sellerSales.length : 0), 'No período seleccionado', '◈', ''], ['Por receber', money(sum(sellerSales, saleBalanceDue)), 'Crédito ainda em aberto', '◷', sum(sellerSales, saleBalanceDue) ? 'warning' : 'positive'], ['Vendedores activos', sellerData.summary.length, 'Com vendas no período', '♙', '']].map(([label, value, hint, icon, kind]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="value">${value}</div><div class="hint ${kind}">${hint}</div></article>`).join('');
  const sellerSummary = $('#sellerPerformanceTable'); if (sellerSummary) sellerSummary.innerHTML = sellerData.summary.length ? sellerData.summary.map(row => `<tr><td><b>${escapeHtml(row.seller)}</b></td><td>${row.count}</td><td class="money"><b>${money(row.total)}</b></td><td class="money">${money(row.average)}</td><td class="money">${money(row.receivable)}</td></tr>`).join('') : emptyRow(5, 'Sem vendas de vendedores neste período.');
  const sellerDaily = $('#sellerDailyTable'); if (sellerDaily) sellerDaily.innerHTML = sellerData.daily.length ? sellerData.daily.map(row => `<tr><td>${shortDate(row.date)}</td><td>${escapeHtml(row.seller)}</td><td>${row.count}</td><td class="money"><b>${money(row.total)}</b></td><td class="money">${money(row.average)}</td></tr>`).join('') : emptyRow(5, 'Sem vendas diárias no período.');
  const sellerMonthly = $('#sellerMonthlyTable'); if (sellerMonthly) sellerMonthly.innerHTML = sellerData.monthly.length ? sellerData.monthly.map(row => `<tr><td>${shortMonth(row.month)}</td><td>${escapeHtml(row.seller)}</td><td>${row.count}</td><td class="money"><b>${money(row.total)}</b></td><td class="money">${money(row.average)}</td></tr>`).join('') : emptyRow(5, 'Sem vendas mensais no período.');
  const journal = (data.journalEntries || []).filter(entry => String(entry.date || '').slice(0, 10) >= start && String(entry.date || '').slice(0, 10) <= end && (locationFilter === 'all' || entry.locationId === locationFilter)).sort((a, b) => String(b.date).localeCompare(String(a.date))); const journalTotals = window.VendaMaisFinance.summarizeJournal(journal); const journalSummary = $('#journalSummary'); if (journalSummary) journalSummary.innerHTML = summaryRows([['Lançamentos únicos', String(journalTotals.count)], ['Impacto no caixa físico', money(journalTotals.cash)], ['Impacto no banco', money(journalTotals.bank)], ['Impacto no lucro', money(journalTotals.profit)], ['Variação de estoque', money(journalTotals.inventory)], ['A receber', money(journalTotals.receivable)], ['A pagar', money(journalTotals.payable)]]); const journalTable = $('#financialJournalTable'); if (journalTable) journalTable.innerHTML = journal.length ? journal.map(entry => `<tr><td>${fullDate(entry.date)}</td><td><b>${escapeHtml(entry.eventType)}</b></td><td>${escapeHtml(entry.category)}</td><td>${escapeHtml(entry.description)}</td><td class="money">${money(entry.amount)}</td><td class="money ${(entry.cashAccountImpact ?? entry.cashImpact) < 0 ? 'text-danger' : ''}">${(entry.cashAccountImpact ?? entry.cashImpact) < 0 ? '− ' : '+ '}${money(Math.abs(entry.cashAccountImpact ?? entry.cashImpact))}</td><td class="money ${Number(entry.bankAccountImpact || 0) < 0 ? 'text-danger' : ''}">${Number(entry.bankAccountImpact || 0) < 0 ? '− ' : '+ '}${money(Math.abs(Number(entry.bankAccountImpact || 0)))} </td><td class="money ${entry.profitImpact < 0 ? 'text-danger' : ''}">${entry.profitImpact < 0 ? '− ' : '+ '}${money(Math.abs(entry.profitImpact))}</td><td class="money">${entry.receivableImpact < 0 ? '− ' : '+ '}${money(Math.abs(entry.receivableImpact))}</td><td class="money">${entry.liabilityImpact < 0 ? '− ' : '+ '}${money(Math.abs(entry.liabilityImpact))}</td></tr>`).join('') : emptyRow(10, 'Não existem lançamentos neste período.');
  const fiscalReport = window.VendaMaisFiscalReport?.summarize(report.sales);
  if (fiscalReport) {
    const fiscalMetrics = $('#fiscalReportMetrics');
    if (fiscalMetrics) fiscalMetrics.innerHTML = [
      ['Linhas analisadas', String(fiscalReport.lineCount), `${fiscalReport.salesCount} vendas no período`],
      ['Linhas por validar', String(fiscalReport.unresolvedCount), 'Sem cálculo estimado por falta de classificação validada'],
      ['Base estimada calculável', money(fiscalReport.estimatedBase), 'Apenas linhas com taxa interna configurada'],
      ['Imposto estimado', money(fiscalReport.estimatedTax), 'Simulação interna, não IVA oficial']
    ].map(([label, value, hint]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div><div class="hint">${hint}</div></article>`).join('');
    const fiscalTable = $('#fiscalReportTable');
    if (fiscalTable) fiscalTable.innerHTML = fiscalReport.rows.length ? fiscalReport.rows.map(row => `<tr><td><b>${escapeHtml(row.label)}</b></td><td>${row.rate === null ? '—' : number(row.rate)}</td><td>${row.lines}</td><td>${number(row.quantity)}</td><td class="money">${money(row.base)}</td><td class="money">${row.unresolved ? 'Por apurar' : money(row.estimatedTax)}</td><td><span class="status ${row.unresolved ? 'pending' : 'completed'}">${row.unresolved ? 'Revisão necessária' : 'Taxa interna pendente de validação'}</span></td></tr>`).join('') : emptyRow(7, 'Não existem linhas de venda no período.');
    const fiscalDisclaimer = $('#fiscalReportDisclaimer');
    if (fiscalDisclaimer) fiscalDisclaimer.textContent = fiscalReport.disclaimer;
  }
  renderSaftPreparation(start, end, locationFilter);
}
function buildSaftDiagnostic(start, end, locationFilter = 'all') {
  const postings = window.VendaMaisAccounting?.buildLedger(data, { start, end, locationId: locationFilter }) || [];
  const settings = data.settings || {};
  const accountMappings = window.VendaMaisPgcaMapping?.analyze(window.VendaMaisAccounting?.ACCOUNTS || []) || null;
  return window.VendaMaisSaftPreparation?.analyze({ company: settings.company, nif: settings.nif, address: settings.address, phone: settings.phone, start, end, postings, accountMappings }) || null;
}
function renderSaftPreparation(start, end, locationFilter) {
  const result = buildSaftDiagnostic(start, end, locationFilter);
  const metrics = $('#saftDiagnosticMetrics'), checks = $('#saftDiagnosticChecks');
  if (!result || !metrics || !checks) return;
  metrics.innerHTML = [
    ['Movimentos analisados', String(result.totals.postings), 'Lançamentos derivados do diário financeiro'],
    ['Débitos', money(result.totals.debit), 'Total calculado no período'],
    ['Créditos', money(result.totals.credit), 'Total calculado no período'],
    ['Pendências impeditivas', String(result.totals.blockers), 'Ainda não pronto para exportação oficial']
  ].map(([label, value, hint]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div><div class="hint">${hint}</div></article>`).join('');
  checks.innerHTML = result.checks.map(item => `<div class="summary-row"><span><b>${escapeHtml(item.label)}</b><small class="muted" style="display:block;margin-top:3px">${escapeHtml(item.detail)}</small></span><strong class="status ${item.ok ? 'completed' : (item.severity === 'warning' ? 'pending' : 'danger')}">${item.ok ? 'Verificado' : (item.severity === 'warning' ? 'Atenção' : 'Pendente')}</strong></div>`).join('');
  renderPgcaMapping();
  renderSaftXmlBlueprint();
  renderSaftAccountingExportSummary();
}
function renderSaftXmlBlueprint() {
  const engine = window.VendaMaisSaftXmlBlueprint;
  const preview = $('#saftXmlBlueprintPreview'), checks = $('#saftXmlBlueprintChecks');
  if (!engine || !preview || !checks) return;
  const settings = data.settings || {};
  const start = $('#reportStart')?.value || monthStart(), end = $('#reportEnd')?.value || dateISO();
  const result = engine.buildTemplate({ company: settings.company, nif: settings.nif, address: settings.address, phone: settings.phone, email: settings.email, start, end });
  preview.textContent = result.xml;
  checks.innerHTML = `<div class="summary-row"><span><b>Campos e integrações ainda necessários</b><small class="muted" style="display:block;margin-top:3px">${result.missing.map(escapeHtml).join(' · ')}</small></span><strong class="status danger">${result.missing.length} pendências</strong></div>`;
}
function renderPgcaMapping() {
  const engine = window.VendaMaisPgcaMapping, accounts = window.VendaMaisAccounting?.ACCOUNTS || [];
  const table = $('#pgcaMappingTable'), metrics = $('#pgcaMappingMetrics');
  if (!engine || !table || !metrics) return;
  const result = engine.analyze(accounts);
  metrics.innerHTML = [
    ['Contas internas', String(result.total), 'Contas usadas pelo motor contabilístico'],
    ['Com código PGCA', String(result.mapped), 'Código preenchido e com formato válido'],
    ['Revistas', String(result.reviewed), 'Marcadas como confirmadas pelo contabilista'],
    ['Por mapear', String(result.missing), 'Ainda sem código PGCA']
  ].map(([label, value, hint]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div><div class="hint">${hint}</div></article>`).join('');
  table.innerHTML = result.rows.map(row => `<tr><td><b>${escapeHtml(row.internalCode)}</b><br><small>${escapeHtml(row.internalName)}</small></td><td><input class="pgca-map-code" data-internal-code="${escapeHtml(row.internalCode)}" value="${escapeHtml(row.officialCode)}" placeholder="Código PGCA" aria-label="Código PGCA para ${escapeHtml(row.internalCode)}"></td><td><input class="pgca-map-parent" data-internal-code="${escapeHtml(row.internalCode)}" value="${escapeHtml(row.parentCode)}" placeholder="Conta agregadora" aria-label="Conta agregadora para ${escapeHtml(row.internalCode)}"></td><td><label><input type="checkbox" class="pgca-map-reviewed" data-internal-code="${escapeHtml(row.internalCode)}" ${row.reviewed ? 'checked' : ''}> Confirmada</label></td></tr>`).join('');
}
function savePgcaMapping() {
  const engine = window.VendaMaisPgcaMapping;
  if (!engine) return notify('Módulo de mapeamento PGCA indisponível.');
  const mapping = {};
  $$('#pgcaMappingTable [data-internal-code]').forEach(field => {
    const code = field.dataset.internalCode;
    mapping[code] ||= {};
    if (field.classList.contains('pgca-map-code')) mapping[code].officialCode = field.value.trim();
    if (field.classList.contains('pgca-map-parent')) mapping[code].parentCode = field.value.trim();
    if (field.classList.contains('pgca-map-reviewed')) mapping[code].reviewed = field.checked;
  });
  try { engine.save(mapping); renderReports(); notify('Mapeamento PGCA guardado neste navegador.'); }
  catch (error) { notify(`Não foi possível guardar o mapeamento: ${error.message || 'erro local'}`); }
}
function exportSaftDiagnostic() {
  const start = $('#reportStart')?.value || monthStart(), end = $('#reportEnd')?.value || dateISO(), locationFilter = $('#reportLocationFilter')?.value || 'all';
  if (end < start) return notify('A data final deve ser igual ou posterior à data inicial.');
  const result = buildSaftDiagnostic(start, end, locationFilter);
  if (!result) return notify('Não foi possível preparar o diagnóstico SAF-T.');
  const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json;charset=utf-8' });
  download(`vendamais-diagnostico-saft-ao-${start}-${end}.json`, blob);
  notify('Diagnóstico interno exportado. Este ficheiro JSON não é SAF-T (AO) nem pode ser submetido à AGT.');
}

function buildSaftAccountingExport() {
  const engine = window.VendaMaisSaftAccountingExport;
  if (!engine || !window.VendaMaisAccounting) return null;
  const start = $('#reportStart')?.value || monthStart(), end = $('#reportEnd')?.value || dateISO(), locationId = $('#reportLocationFilter')?.value || 'all';
  const settings = data.settings || {};
  const postings = window.VendaMaisAccounting.buildLedger(data, { start, end, locationId });
  const mapping = window.VendaMaisPgcaMapping?.analyze(window.VendaMaisAccounting.ACCOUNTS) || null;
  return engine.prepare({ company: settings.company, nif: settings.nif, start, end, locationId, postings, accountMappings: mapping });
}
function renderSaftAccountingExportSummary() {
  const target = $('#saftAccountingExportSummary');
  if (!target) return;
  const report = buildSaftAccountingExport();
  if (!report) return;
  target.innerHTML = `<div class="summary-row"><span><b>${report.totals.entries} lançamentos · ${report.totals.lines} linhas</b><small class="muted" style="display:block;margin-top:3px">Débito ${money(report.totals.debit)} · Crédito ${money(report.totals.credit)} · Diferença ${money(Math.abs(report.totals.difference))}</small></span><strong class="status ${report.controls.balanced ? 'completed' : 'danger'}">${report.controls.balanced ? 'Equilibrado' : 'Verificar'}</strong></div><div class="summary-row"><span><b>${report.controls.suspenseLines} linhas por classificar · ${report.controls.negativeLines} linhas negativas</b><small class="muted" style="display:block;margin-top:3px">${report.warnings.length ? report.warnings.map(escapeHtml).join(' · ') : 'Sem avisos detectados nos controlos automáticos.'}</small></span><strong class="status ${report.warnings.length ? 'pending' : 'completed'}">${report.warnings.length} avisos</strong></div>`;
}
function exportSaftAccounting(format) {
  const engine = window.VendaMaisSaftAccountingExport;
  const report = buildSaftAccountingExport();
  if (!engine || !report) return notify('Exportador contabilístico indisponível.');
  if (format === 'csv') {
    download(`vendamais-diario-contabilistico-${report.period.start}-${report.period.end}.csv`, new Blob([engine.toCsv(report)], { type: 'text/csv;charset=utf-8' }));
  } else {
    download(`vendamais-diario-contabilistico-${report.period.start}-${report.period.end}.json`, new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' }));
  }
  notify(`Exportação auxiliar preparada com ${report.totals.entries} lançamentos e ${report.warnings.length} aviso(s). Não é SAF-T oficial.`);
}

function exportSaftXmlBlueprint() {
  const engine = window.VendaMaisSaftXmlBlueprint;
  if (!engine) return notify('Módulo de modelo XML indisponível.');
  const settings = data.settings || {};
  const start = $('#reportStart')?.value || monthStart(), end = $('#reportEnd')?.value || dateISO();
  const result = engine.buildTemplate({ company: settings.company, nif: settings.nif, address: settings.address, phone: settings.phone, email: settings.email, start, end });
  const blob = new Blob([result.xml], { type: 'application/xml;charset=utf-8' });
  download(`vendamais-modelo-xml-saft-ao-${start}-${end}.xml`, blob);
  notify('Modelo XML de estudo exportado. Contém campos pendentes e não pode ser submetido à AGT.');
}

function openingBalanceStorageKey(year) {
  const company = String(data.settings.nif || data.settings.company || 'empresa').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48) || 'empresa';
  return `vendamais:opening-balances:${company}:${year}`;
}
function readOpeningBalances(year) {
  try {
    const parsed = JSON.parse(localStorage.getItem(openingBalanceStorageKey(year)) || 'null');
    return Array.isArray(parsed?.rows) ? parsed.rows : [];
  } catch { return []; }
}
function saveOpeningBalances() {
  const year = Number($('#openingBalanceYear')?.value);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return notify('Indique um exercício válido.');
  const rows = [...document.querySelectorAll('[data-opening-account]')].map(input => ({
    accountCode: input.dataset.openingAccount,
    debit: Number(document.querySelector(`[data-opening-debit="${input.dataset.openingAccount}"]`)?.value || 0),
    credit: Number(document.querySelector(`[data-opening-credit="${input.dataset.openingAccount}"]`)?.value || 0)
  }));
  const result = window.VendaMaisOpeningBalances?.validate(rows, window.VendaMaisAccounting?.ACCOUNTS || []);
  if (!result?.valid) return notify(result?.errors?.join(' ') || 'Não foi possível validar os saldos.');
  localStorage.setItem(openingBalanceStorageKey(year), JSON.stringify({ year, rows: result.rows, savedAt: new Date().toISOString() }));
  notify(`Saldos de abertura de ${year} guardados neste navegador.`);
  renderAccounting();
}
function clearOpeningBalances() {
  const year = Number($('#openingBalanceYear')?.value);
  if (!Number.isInteger(year)) return notify('Seleccione um exercício válido.');
  if (!confirm(`Eliminar os saldos de abertura do exercício ${year} guardados neste navegador?`)) return;
  localStorage.removeItem(openingBalanceStorageKey(year));
  notify(`Saldos de abertura de ${year} removidos deste navegador.`);
  renderAccounting();
}

function buildFiscalYearClose() {
  const year = Number($('#openingBalanceYear')?.value);
  if (!Number.isInteger(year) || year < 2000 || year > 2099) return null;
  const engine = window.VendaMaisAccounting, closeEngine = window.VendaMaisFiscalYearClose;
  if (!engine || !closeEngine) return null;
  const openingRows = readOpeningBalances(year);
  const postings = engine.buildLedger(data, { start: `${year}-01-01`, end: `${year}-12-31`, locationId: 'all' });
  return closeEngine.prepare({ year, accounts: engine.ACCOUNTS, openingRows, postings });
}
function renderFiscalYearClose() {
  const host = $('#fiscalYearCloseSummary');
  if (!host) return;
  const result = buildFiscalYearClose();
  if (!result) { host.textContent = 'Seleccione um exercício válido para analisar o encerramento.'; return; }
  const fmt = value => money(value);
  host.innerHTML = `<b>Exercício ${result.year}</b> · Rendimentos: ${fmt(result.revenue)} · Gastos: ${fmt(result.expenses)} · <b>${result.resultType}: ${fmt(Math.abs(result.result))}</b><br>Movimentos: ${result.postings} · Próximo exercício: ${result.nextYear} · Saldos preparados: ${fmt(result.nextDebit)} D / ${fmt(result.nextCredit)} C<br>${result.errors.length ? `<span class="text-danger">${result.errors.map(escapeHtml).join(' ')}</span>` : 'Pré-validação concluída; confirme os avisos antes de gravar.'}${result.warnings.length ? `<br>Atenção: ${result.warnings.map(escapeHtml).join(' ')}` : ''}`;
  const button = $('#prepareFiscalYearClose'); if (button) button.disabled = !result.valid;
}
function prepareFiscalYearClose() {
  const result = buildFiscalYearClose();
  if (!result?.valid) return notify(result?.errors?.join(' ') || 'Não foi possível preparar o encerramento.');
  if (result.warnings.length && !confirm(`Existem avisos: ${result.warnings.join(' ')} Continuar?`)) return;
  const nextKey = openingBalanceStorageKey(result.nextYear);
  if (localStorage.getItem(nextKey) && !confirm(`Já existem saldos de abertura para ${result.nextYear}. Substituir esses saldos por esta preparação?`)) return;
  localStorage.setItem(nextKey, JSON.stringify({ year: result.nextYear, rows: result.nextOpeningRows, savedAt: new Date().toISOString(), source: 'encerramento-assistido', sourceYear: result.year }));
  const status = $('#fiscalYearCloseStatus');
  if (status) status.textContent = `Saldos de abertura de ${result.nextYear} preparados neste navegador. O exercício ${result.year} não foi bloqueado nem alterado; valide o resultado e os lançamentos com o contabilista.`;
  notify(`Saldos de abertura de ${result.nextYear} preparados.`);
}

function renderAccounting() {
  const start = $('#accountingStart'), end = $('#accountingEnd'), location = $('#accountingLocation');
  if (!start || !end || !location || !window.VendaMaisAccounting) return;
  if (!start.value) start.value = monthStart(); if (!end.value) end.value = dateISO();
  const previous = location.value || 'all';
  location.innerHTML = '<option value="all">Todas as lojas</option>' + activeLocations().filter(item => item.type === 'Loja').map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join('');
  location.value = [...location.options].some(option => option.value === previous) ? previous : 'all';
  if (end.value < start.value) { notify('A data final deve ser igual ou posterior à data inicial.'); return; }
  const engine = window.VendaMaisAccounting;
  const postings = engine.buildLedger(data, { start: start.value, end: end.value, locationId: location.value });
  const summary = engine.summarize(postings), balances = summary.balances, income = engine.incomeStatement(postings);
  const cash = engine.cashFlow(postings);
  const openingYear = Number(start.value.slice(0, 4));
  const yearField = $('#openingBalanceYear');
  if (yearField && !yearField.value) yearField.value = String(openingYear);
  const selectedOpeningYear = Number(yearField?.value || openingYear);
  const openingRows = readOpeningBalances(selectedOpeningYear);
  const openingEngine = window.VendaMaisOpeningBalances;
  const openingScopeValid = start.value.slice(0, 4) === String(selectedOpeningYear) && end.value.slice(0, 4) === String(selectedOpeningYear);
  const openingValidation = openingEngine?.validate(openingRows, engine.ACCOUNTS);
  const yearToDatePostings = openingScopeValid ? engine.buildLedger(data, { start: `${selectedOpeningYear}-01-01`, end: end.value, locationId: location.value }) : [];
  const accumulatedTrial = openingEngine?.buildTrialBalance({ accounts: engine.ACCOUNTS, openingRows: openingScopeValid && openingValidation?.valid ? openingValidation.rows : [], postings: yearToDatePostings }) || { rows: [], totals: {} };
  const trial = accumulatedTrial.rows;
  const positionPostings = engine.buildLedger(data, { start: '0000-01-01', end: end.value, locationId: location.value });
  const positionBalances = engine.accountBalances(positionPostings);
  const positionIncome = engine.incomeStatement(positionPostings);
  const fmt = value => money(value);
  const rows = (items, colspan=5) => items.length ? items.map(a => `<tr><td>${escapeHtml(a.code)}</td><td><b>${escapeHtml(a.name)}</b></td><td class="money">${fmt(a.debit)}</td><td class="money">${fmt(a.credit)}</td><td class="money"><b>${fmt(Math.abs(a.balance))} ${a.side==='Devedor'?'D':a.side==='Credor'?'C':''}</b></td></tr>`).join('') : emptyRow(colspan,'Sem movimentos contabilísticos neste período.');
  const host=$('#accountingMetrics');
  host.innerHTML=[['Documentos contabilizados',String(summary.postings),'Eventos únicos do diário operacional'],['Total de débitos',fmt(summary.debit),'Movimentos a débito'],['Total de créditos',fmt(summary.credit),'Movimentos a crédito'],['Resultado do período',fmt(income.result),'Rendimentos menos gastos'],['Entradas de caixa',fmt(cash.reduce((s,r)=>s+r.inflow,0)),'Caixa e bancos'],['Saídas de caixa',fmt(cash.reduce((s,r)=>s+r.outflow,0)),'Pagamentos efectivos']].map(([label,value,hint])=>`<article class="metric-card"><div class="metric-top"><span>${label}</span></div><div class="value">${value}</div><div class="hint">${hint}</div></article>`).join('');
  const overview=$('#accountingOverviewTable'); if(overview) overview.innerHTML=rows(balances);
  const journal=$('#accountingJournalLines'); if(journal) journal.innerHTML=postings.length?postings.slice().reverse().flatMap(p=>p.lines.map((l,i)=>`<tr><td>${fullDate(p.date)}</td><td><b>${escapeHtml(p.reference)}</b><br><small>${escapeHtml(p.description)}</small></td><td>${escapeHtml(l.accountCode)} · ${escapeHtml(l.accountName)}</td><td>${i===0?escapeHtml(p.description):'—'}</td><td class="money">${l.debit?fmt(l.debit):'—'}</td><td class="money">${l.credit?fmt(l.credit):'—'}</td></tr>`)).join(''):emptyRow(6,'Sem lançamentos no período.');
  const ledger=$('#accountingLedgerTable'); if(ledger){const lines=postings.flatMap(p=>p.lines.map(l=>({date:p.date,reference:p.reference,description:p.description,...l}))).sort((a,b)=>String(a.date).localeCompare(String(b.date)));const running=new Map();ledger.innerHTML=lines.length?lines.map(l=>{const prior=running.get(l.accountCode)||0;const next=roundMoney(prior+l.debit-l.credit);running.set(l.accountCode,next);return `<tr><td>${fullDate(l.date)}</td><td><b>${escapeHtml(l.accountCode)} · ${escapeHtml(l.accountName)}</b></td><td>${escapeHtml(l.reference)}</td><td>${escapeHtml(l.description)}</td><td class="money">${l.debit?fmt(l.debit):'—'}</td><td class="money">${l.credit?fmt(l.credit):'—'}</td><td class="money"><b>${fmt(Math.abs(next))} ${next>0?'D':next<0?'C':''}</b></td></tr>`;}).join(''):emptyRow(7,'Sem movimentos no período.');}
  const openingTable=$('#openingBalancesTable');
  if(openingTable) openingTable.innerHTML=engine.ACCOUNTS.map(account=>{const row=openingRows.find(item=>item.accountCode===account.code)||{};return `<tr><td><b>${escapeHtml(account.code)}</b></td><td>${escapeHtml(account.name)}</td><td><input type="number" min="0" step="0.01" inputmode="decimal" data-opening-account="${escapeHtml(account.code)}" data-opening-debit="${escapeHtml(account.code)}" value="${row.debit||''}" aria-label="Saldo devedor ${escapeHtml(account.code)}"></td><td><input type="number" min="0" step="0.01" data-opening-credit="${escapeHtml(account.code)}" value="${row.credit||''}" aria-label="Saldo credor ${escapeHtml(account.code)}"></td></tr>`;}).join('');
  const openingStatus=$('#openingBalancesStatus'); if(openingStatus){const saved=openingValidation?.valid;openingStatus.innerHTML=!openingScopeValid?`Para aplicar os saldos de abertura de ${selectedOpeningYear}, seleccione um período inteiramente dentro desse exercício. O balancete não aplicou saldos iniciais.`:saved?`Saldos de abertura guardados para ${selectedOpeningYear}. Total: <b>${fmt(openingValidation.totalDebit)}</b> a débito e <b>${fmt(openingValidation.totalCredit)}</b> a crédito.`:`Ainda não existem saldos de abertura válidos para ${selectedOpeningYear}. Preencha as contas necessárias e guarde com totais equilibrados.`;}
  const trialBody=$('#accountingTrialTable'); if(trialBody) trialBody.innerHTML=trial.length?trial.map(a=>`<tr><td>${escapeHtml(a.code)}</td><td><b>${escapeHtml(a.name)}</b></td><td class="money">${fmt(a.openingDebit)}</td><td class="money">${fmt(a.openingCredit)}</td><td class="money">${fmt(a.movementDebit)}</td><td class="money">${fmt(a.movementCredit)}</td><td class="money">${fmt(a.closingDebit)}</td><td class="money">${fmt(a.closingCredit)}</td></tr>`).join(''):emptyRow(8,'Sem movimentos ou saldos de abertura neste período.');
  const totals=accumulatedTrial.totals||{};
  const trialTotals=$('#accountingTrialTotals'); if(trialTotals) trialTotals.innerHTML=`Abertura: <b>${fmt(totals.openingDebit||0)}</b> D / <b>${fmt(totals.openingCredit||0)}</b> C · Movimentos: <b>${fmt(totals.movementDebit||0)}</b> D / <b>${fmt(totals.movementCredit||0)}</b> C · Fecho: <b>${fmt(totals.closingDebit||0)}</b> D / <b>${fmt(totals.closingCredit||0)}</b> C. ${totals.closingBalanced?'Balancete equilibrado.':'Diferença a verificar.'} ${openingScopeValid && openingValidation?.valid?'':'Saldos iniciais não aplicados.'}`;
  renderFiscalYearClose();
  const statements = window.VendaMaisFinancialStatements?.build({ trialRows: trial, accounts: engine.ACCOUNTS, incomePostings: postings, openingRows: openingScopeValid && openingValidation?.valid ? openingValidation.rows : [] });
  const balance = statements?.balanceSheet;
  const statementRows = (items, empty) => items.length ? items.map(item => `<div class="accounting-statement-row"><span>${escapeHtml(item.code)} · ${escapeHtml(item.name)}</span><b>${fmt(item.value)}</b></div>`).join('') : `<p class="muted">${empty}</p>`;
  const assetHost=$('#accountingAssets'); if(assetHost) assetHost.innerHTML=statementRows(balance?.assets || [], 'Sem saldos de activo no balancete acumulado.');
  const liabilityHost=$('#accountingLiabilities'); if(liabilityHost) liabilityHost.innerHTML=statementRows([...(balance?.liabilities || []), ...(balance?.equity || [])], 'Sem saldos de passivo ou capital próprio.')+`<div class="accounting-statement-row"><span>Resultado do exercício/período</span><b>${fmt(balance?.currentResult || 0)}</b></div><div class="accounting-statement-row accounting-statement-total"><span>Total passivo + capital próprio + resultado</span><b>${fmt((balance?.totalLiabilities || 0)+(balance?.totalEquity || 0))}</b></div>`;
  const balanceCheck=$('#accountingBalanceCheck'); if(balanceCheck) balanceCheck.innerHTML=`Posição em ${shortDate(end.value)} — Activo: <b>${fmt(balance?.totalAssets || 0)}</b> · Passivo + capital próprio: <b>${fmt((balance?.totalLiabilities || 0)+(balance?.totalEquity || 0))}</b> · Diferença: <b>${fmt(balance?.difference || 0)}</b>. ${balance?.balanced?'A equação fecha com as contas identificadas.':'A equação não fecha; reveja os saldos de abertura, contas transitórias e movimentos em falta.'} ${openingScopeValid && openingValidation?.valid?'':'Não foram aplicados saldos de abertura válidos.'}`;
  const statementIncome=statements?.incomeStatement || income;
  const incomeHost=$('#accountingIncomeStatement'); if(incomeHost) incomeHost.innerHTML=`${(statementIncome.revenueLines || []).map(row=>`<div class="accounting-statement-row"><span>${escapeHtml(row.code)} · ${escapeHtml(row.name)}</span><b>${fmt(row.value)}</b></div>`).join('')}<div class="accounting-statement-row"><span>Total de rendimentos</span><b>${fmt(statementIncome.revenue)}</b></div>${(statementIncome.expenseLines || []).map(row=>`<div class="accounting-statement-row"><span>${escapeHtml(row.code)} · ${escapeHtml(row.name)}</span><b>− ${fmt(row.value)}</b></div>`).join('')}<div class="accounting-statement-row"><span>Total de gastos</span><b>− ${fmt(statementIncome.expenses)}</b></div><div class="accounting-statement-row accounting-statement-total"><span>Resultado contabilístico preliminar</span><b>${fmt(statementIncome.result)}</b></div>`;
  const equityHost=$('#accountingEquityChanges'); if(equityHost) equityHost.innerHTML=(statements?.changesInEquity || []).map(row=>`<div class="accounting-statement-row"><span>${escapeHtml(row.label)}</span><b>${fmt(row.value)}</b></div>`).join('')+`<p class="muted">Demonstração simplificada: ainda não discrimina entradas/saídas de capital, reservas, distribuições ou correcções de exercícios anteriores.</p>`;
  const cashHost=$('#accountingCashFlowTable'); if(cashHost) cashHost.innerHTML=cash.length?cash.slice().reverse().map(r=>`<tr><td>${fullDate(r.date)}</td><td>${escapeHtml(r.description)}</td><td>${escapeHtml(r.account)}</td><td class="money">${r.inflow?fmt(r.inflow):'—'}</td><td class="money">${r.outflow?fmt(r.outflow):'—'}</td></tr>`).join(''):emptyRow(5,'Sem movimentos de caixa/banco.');
  const accountsHost=$('#accountingAccountsTable'); if(accountsHost) accountsHost.innerHTML=engine.ACCOUNTS.map(a=>`<tr><td><b>${escapeHtml(a.code)}</b></td><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.type)}</td></tr>`).join('');
  const equation=$('#accountingEquation'); if(equation) equation.innerHTML=`<strong>Activo = Passivo + Capital Próprio</strong><p>${fmt(assetsTotal)} = ${fmt(liabilitiesTotal)} + ${fmt(positionIncome.result)} de resultado acumulado</p>`;
  const integrity=$('#accountingIntegrity'); if(integrity) integrity.innerHTML=`<p><b>${summary.balanced?'Todos os documentos equilibram':'Verificar diferenças'}</b></p><p>${summary.postings} documentos contabilísticos derivados do diário operacional.</p><p>Conta transitória por classificar: ${fmt(summary.suspense)}.</p><p class="muted">Movimentos manuais sem natureza contabilística identificada ficam em valores por classificar; não são tratados automaticamente como lucro ou despesa.</p>`;
}

function renderSettings() {
  const form = $('#settingsForm');
  Object.entries(data.settings).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
  const picker = $('#companyThemePicker');
  if (picker) picker.innerHTML = themePickerHtml('themeId', data.settings.themeId, 'Identidade visual da empresa', 'Escolha entre combinações de cores. Esta imagem aparece em todas as lojas desta empresa.');
}

function openModal(content) {
  previouslyFocused = document.activeElement;
  $('#modal').classList.remove('account-login-modal');
  $('#modalBackdrop').classList.remove('is-fullscreen-login');
  $('#modal').innerHTML = content;
  $('#modalBackdrop').classList.add('open');
  $('#modalBackdrop').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => ($('#modal input, #modal select, #modal textarea') || $('#modal')).focus(), 20);
}
function closeModal() {
  if (sessionLocked || pinChangeRequired) return;

  const backdrop = $('#modalBackdrop');
  const modal = $('#modal');

  // A autenticação online usa estilos de ecrã inteiro. Remover apenas
  // "open" não chega: o selector CSS :has() continua activo enquanto
  // account-login-modal permanecer no elemento #modal.
  backdrop.classList.remove('open', 'is-fullscreen-login');
  modal.classList.remove('account-login-modal');
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  previouslyFocused?.focus?.();
  previouslyFocused = null;
}
function modalHeader(title, subtitle = '', closable = true) { return `<div class="modal-head"><div><h2 id="modalTitle">${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${closable ? '<button class="close-modal" data-close-modal aria-label="Fechar">×</button>' : ''}</div>`; }
function options(items, selected, label = item => item.name) { return items.map(item => `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${escapeHtml(label(item))}</option>`).join(''); }

function productModal(product) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem alterar produtos.');
  const locationId = currentLocationId(); const isEdit = Boolean(product); const p = normaliseProduct(product || { code: '', name: '', category: '', barcode: '', unit: 'un.', warehouse: locationName(locationId), lot: '', expiryDate: '', price: '', cost: '', stock: 0, minStock: data.settings.stockLimit }, locationId); const localStock = isEdit ? stockAt(product, locationId) : 0;
  openModal(`${modalHeader(isEdit ? 'Editar produto' : 'Novo produto', `${isEdit ? 'Actualize' : 'Adicione'} o catálogo e o stock em ${locationName(locationId)}.`)}<form id="productForm"><div class="modal-form"><label>Nome do produto<input name="name" required value="${escapeHtml(p.name)}" /></label><label>Código / referência<input name="code" required value="${escapeHtml(p.code)}" /></label><label>Código de barras<input name="barcode" value="${escapeHtml(p.barcode)}" placeholder="EAN / UPC (opcional)" /></label><label>Unidade<select name="unit"><option ${p.unit === 'un.' ? 'selected' : ''}>un.</option><option ${p.unit === 'kg' ? 'selected' : ''}>kg</option><option ${p.unit === 'cx' ? 'selected' : ''}>cx</option><option ${p.unit === 'lt' ? 'selected' : ''}>lt</option></select></label><label>Categoria<input name="category" list="categories" required value="${escapeHtml(p.category)}" /><datalist id="categories">${categoryList().map(category => `<option value="${escapeHtml(category)}">`).join('')}</datalist></label><label>Local de stock<input value="${escapeHtml(locationName(locationId))}" disabled /></label><label>Preço de venda (Kz)<input name="price" type="number" min="0" step="0.01" required value="${p.price}" /></label><label>Custo unitário (Kz)<input name="cost" type="number" min="0" step="0.01" required value="${p.cost}" /></label><label>Stock neste local<input name="stock" type="number" min="0" step="0.001" required value="${localStock}" /></label><label>Limite mínimo<input name="minStock" type="number" min="0" step="0.001" required value="${p.minStock}" /></label><label class="full">Enquadramento fiscal interno<select name="fiscalTreatment"><option value="UNCLASSIFIED_INTERNAL" ${p.fiscalTreatment === 'UNCLASSIFIED_INTERNAL' ? 'selected' : ''}>Por classificar</option><option value="RATE_CONFIGURED_PENDING_REVIEW" ${p.fiscalTreatment === 'RATE_CONFIGURED_PENDING_REVIEW' ? 'selected' : ''}>Taxa configurada — por validar</option><option value="EXEMPT_PENDING_REVIEW" ${p.fiscalTreatment === 'EXEMPT_PENDING_REVIEW' ? 'selected' : ''}>Possível isenção — por validar</option><option value="NOT_SUBJECT_PENDING_REVIEW" ${p.fiscalTreatment === 'NOT_SUBJECT_PENDING_REVIEW' ? 'selected' : ''}>Possível não sujeição — por validar</option></select></label><label>Taxa interna (%)<input name="fiscalRate" type="number" min="0" max="100" step="0.01" value="${p.fiscalRate}" placeholder="Opcional" /></label><label class="full">Fundamento / observação fiscal interna<input name="fiscalReason" maxlength="240" value="${escapeHtml(p.fiscalReason)}" placeholder="Indique a referência a confirmar com contabilista" /></label><p class="modal-note full">Estes campos são apenas de preparação interna. Não determinam o IVA da venda, não são códigos oficiais da AGT e não substituem a validação por contabilista.</p><label>Lote<input name="lot" value="${escapeHtml(p.lot)}" /></label><label>Validade<input name="expiryDate" type="date" value="${escapeHtml(p.expiryDate)}" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">${isEdit ? 'Guardar alterações' : 'Criar produto'}</button></div></form>`);
  $('#productForm').addEventListener('submit', event => { event.preventDefault(); const payload = Object.fromEntries(new FormData(event.currentTarget).entries()); ['price', 'cost', 'stock', 'minStock'].forEach(key => payload[key] = Number(payload[key])); payload.fiscalRate = payload.fiscalRate === '' ? '' : Number(payload.fiscalRate); payload.warehouse = locationName(locationId); if (payload.barcode && data.products.some(item => item.barcode === payload.barcode && item.id !== product?.id)) return notify('Já existe um produto com este código de barras.'); if (isEdit) { const oldStock = stockAt(product, locationId); Object.assign(product, normaliseProduct({ ...product, ...payload, stockByLocation: product.stockByLocation }, locationId)); setStockAt(product, locationId, payload.stock); if (payload.stock !== oldStock) data.movements.push({ id: uid('mov'), date: new Date().toISOString(), locationId, productId: product.id, productName: product.name, type: payload.stock > oldStock ? 'Entrada' : 'Saída', quantity: Math.abs(payload.stock - oldStock), note: 'Correcção no produto', userId: currentUser?.id || '' }); audit('Produto actualizado', `${product.name} · ${locationName(locationId)}`); notify('Produto actualizado.'); } else { const created = { id: uid('prod'), ...normaliseProduct({ ...payload, stockByLocation: { [locationId]: payload.stock } }, locationId) }; data.products.push(created); if (payload.stock > 0) data.movements.push({ id: uid('mov'), date: new Date().toISOString(), locationId, productId: created.id, productName: created.name, type: 'Entrada', quantity: payload.stock, note: 'Stock inicial do produto', userId: currentUser?.id || '' }); audit('Produto criado', `${created.name} · ${locationName(locationId)}`); notify('Produto criado com sucesso.'); } saveData(); closeModal(); renderAll(); });
}
function inventoryCountModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem realizar a contagem física.');
  const locationId = currentLocationId();
  const rows = [...data.products].sort((a,b) => a.name.localeCompare(b.name)).map(product => `<label class="inventory-count-row"><span><b>${escapeHtml(product.name)}</b><small>Stock no sistema: ${number(stockAt(product, locationId))} ${escapeHtml(product.unit || 'un.')}</small></span><input type="number" min="0" step="0.001" name="count_${escapeHtml(product.id)}" value="${stockAt(product, locationId)}" aria-label="Quantidade contada de ${escapeHtml(product.name)}" /></label>`).join('');
  openModal(`${modalHeader('Contagem física de stock', `Conte os produtos em ${locationName(locationId)}. O sistema compara com o saldo actual e só grava diferenças.`)}<form id="inventoryCountForm"><div class="modal-form"><label class="full">Data da contagem<input name="countDate" type="date" value="${dateISO()}" required /></label><div class="full inventory-count-list">${rows || '<p>Não existem produtos cadastrados.</p>'}</div><label class="full">Observação geral<input name="note" maxlength="200" placeholder="Ex.: inventário mensal" /></label></div><p class="modal-note">Ao confirmar, cada diferença será registada como ajuste de inventário. A contagem não cria vendas, compras nem movimentos de caixa.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit" ${data.products.length ? '' : 'disabled'}>Confirmar contagem</button></div></form>`);
  $('#inventoryCountForm').addEventListener('submit', event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const snapshot = captureDataSnapshot();
    const differences = data.products.map(product => { const counted = Number(values[`count_${product.id}`]); return {product, counted, difference:counted-stockAt(product, locationId)}; }).filter(row => Number.isFinite(row.counted) && row.counted >= 0 && Math.abs(row.difference) > 0.0001);
    const countId = uid('count'); const countDate = `${values.countDate}T12:00:00`; const count = {id:countId, date:countDate, locationId, userId:currentUser.id, userName:currentUser.name, note:String(values.note || '').trim(), itemCount:data.products.length, differences:differences.map(row=>({productId:row.product.id, productName:row.product.name, expected:stockAt(row.product, locationId), counted:row.counted, difference:row.difference}))};
    differences.forEach(({product, counted, difference}) => { setStockAt(product, locationId, counted); data.movements.push({id:uid('mov'), date:countDate, locationId, productId:product.id, productName:product.name, type:difference > 0 ? 'Entrada inventário' : 'Saída inventário', quantity:Math.abs(difference), note:`Contagem física ${countId}${values.note ? ` · ${values.note}` : ''}`, userId:currentUser.id}); });
    data.inventoryCounts ||= []; data.inventoryCounts.push(count); audit('Contagem física de inventário', `${countId} · ${differences.length} diferenças · ${locationName(locationId)}`, {entityType:'product', entityId:countId, eventData:{itemCount:count.itemCount, differenceCount:differences.length}});
    if (!persistOrRollback(snapshot)) return; closeModal(); notify(`Contagem concluída. ${differences.length} diferença(s) corrigida(s).`); renderAll();
  });
}
function adjustmentModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem ajustar stock.');
  const locationId = currentLocationId(); openModal(`${modalHeader('Ajustar stock', `Registe um movimento em ${locationName(locationId)}.`)}<form id="adjustmentForm"><div class="modal-form"><label class="full">Produto<select name="productId" required><option value="">Seleccione o produto</option>${options([...data.products].sort((a,b) => a.name.localeCompare(b.name)), '', item => `${item.name} — ${number(stockAt(item, locationId))} un.`)}</select></label><label>Movimento<select name="type"><option>Entrada</option><option>Saída</option></select></label><label>Quantidade<input name="quantity" type="number" min="0.001" step="0.001" required /></label><label class="full">Motivo / nota<input name="note" required placeholder="Ex.: contagem física, mercadoria danificada" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar movimento</button></div></form>`);
  $('#adjustmentForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const product = productById(values.productId); const quantity = Number(values.quantity); if (!product) return notify('Seleccione um produto.'); if (values.type === 'Saída' && quantity > stockAt(product, locationId)) return notify('A saída não pode ser superior ao stock deste local.'); changeStock(product, locationId, values.type === 'Entrada' ? quantity : -quantity); data.movements.push({ id: uid('mov'), date: new Date().toISOString(), locationId, productId: product.id, productName: product.name, type: values.type, quantity, note: values.note, userId: currentUser.id }); audit('Ajuste de stock', `${product.name} · ${values.type} ${number(quantity)} · ${locationName(locationId)}`); saveData(); closeModal(); notify('Movimento de stock registado.'); renderAll(); });
}
function transferLine(productId = '') {
  return `<div class="purchase-line transfer-line"><div><span class="line-label">Produto</span><select name="productId" required><option value="">Seleccione</option>${options([...data.products].sort((a, b) => a.name.localeCompare(b.name)), productId, product => `${product.name} (${number(stockAt(product))} disponível)`)}</select></div><div><span class="line-label">Quantidade</span><input name="quantity" type="number" min="0.001" step="0.001" required value="1" /></div><button class="remove-line" type="button" title="Remover linha">×</button></div>`;
}
function transferModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem transferir stock.');
  const originId = currentLocationId(); const destinations = activeLocations().filter(location => location.id !== originId);
  if (!destinations.length) return notify('Crie ou active pelo menos outro local antes de transferir stock.');
  openModal(`${modalHeader('Transferir stock', 'A transferência baixa o stock da origem e dá entrada no destino com um único registo rastreável.')}<form id="transferForm"><div class="modal-form"><label>Origem<select name="fromLocationId">${options(activeLocations(), originId, location => `${location.name} · ${location.type}`)}</select></label><label>Destino<select name="toLocationId">${options(activeLocations(), destinations[0].id, location => `${location.name} · ${location.type}`)}</select></label><label>Data<input name="date" type="date" required value="${dateISO()}" /></label><label>Observação<input name="note" placeholder="Ex.: reposição de loja" /></label><div class="full"><div class="transfer-meta" id="transferAvailability">O stock disponível mostrado é o da origem seleccionada.</div><span class="line-label">Artigos a transferir</span><div id="transferLines" class="purchase-lines">${transferLine()}</div><button class="add-line" type="button" id="addTransferLine">＋ Adicionar artigo</button></div></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar transferência</button></div></form>`);
  const form = $('#transferForm'); const refresh = () => { const fromId = form.elements.fromLocationId.value; const destination = form.elements.toLocationId; [...destination.options].forEach(option => { option.disabled = option.value === fromId; }); if (destination.value === fromId) destination.value = [...destination.options].find(option => !option.disabled)?.value || ''; $('#transferAvailability').textContent = `Origem: ${locationName(fromId)}. As quantidades serão validadas antes de confirmar.`; $$('.transfer-line select[name="productId"]', form).forEach(select => { const selected = select.value; select.innerHTML = '<option value="">Seleccione</option>' + options([...data.products].sort((a, b) => a.name.localeCompare(b.name)), selected, product => `${product.name} (${number(stockAt(product, fromId))} disponível)`); }); };
  refresh(); form.elements.fromLocationId.addEventListener('change', refresh); form.elements.toLocationId.addEventListener('change', refresh); $('#addTransferLine').addEventListener('click', () => { $('#transferLines').insertAdjacentHTML('beforeend', transferLine()); refresh(); }); $('#transferLines').addEventListener('click', event => { if (event.target.classList.contains('remove-line')) { const lines = $$('.transfer-line', $('#transferLines')); if (lines.length === 1) return notify('A transferência deve ter pelo menos um artigo.'); event.target.closest('.transfer-line').remove(); } });
  form.addEventListener('submit', event => { event.preventDefault(); if (checkoutSubmitting) return; const values = Object.fromEntries(new FormData(form).entries()); if (values.fromLocationId === values.toLocationId) return notify('A origem e o destino devem ser diferentes.'); const lines = $$('.transfer-line', form).map(line => ({ productId: $('[name="productId"]', line).value, quantity: Number($('[name="quantity"]', line).value) })); if (lines.some(line => !line.productId || line.quantity <= 0)) return notify('Preencha todos os artigos da transferência.'); const quantities = lines.reduce((map, line) => ({ ...map, [line.productId]: Number(map[line.productId] || 0) + line.quantity }), {}); const insufficient = Object.entries(quantities).find(([productId, quantity]) => stockAt(productById(productId), values.fromLocationId) < quantity); if (insufficient) return notify(`Stock insuficiente em ${locationName(values.fromLocationId)} para ${productById(insufficient[0])?.name || 'este produto'}.`); const items = Object.entries(quantities).map(([productId, quantity]) => { const product = productById(productId); return { productId, name: product.name, code: product.code, quantity }; }); const reference = nextReference('TR', data.transfers); const transfer = { id: uid('transfer'), reference, date: `${values.date}T12:00:00`, fromLocationId: values.fromLocationId, toLocationId: values.toLocationId, items, note: values.note.trim(), operatorId: currentUser.id, operatorName: currentUser.name }; items.forEach(item => { const product = productById(item.productId); changeStock(product, transfer.fromLocationId, -item.quantity); changeStock(product, transfer.toLocationId, item.quantity); data.movements.push({ id: uid('mov'), date: transfer.date, locationId: transfer.fromLocationId, productId: product.id, productName: product.name, type: 'Saída transferência', quantity: item.quantity, note: `${reference} → ${locationName(transfer.toLocationId)}` }, { id: uid('mov'), date: transfer.date, locationId: transfer.toLocationId, productId: product.id, productName: product.name, type: 'Entrada transferência', quantity: item.quantity, note: `${reference} ← ${locationName(transfer.fromLocationId)}` }); }); data.transfers.push(transfer); audit('Transferência de stock', `${reference} · ${locationName(transfer.fromLocationId)} → ${locationName(transfer.toLocationId)} · ${number(sum(items, item => item.quantity))} un.`); saveData(); closeModal(); notify(`Transferência ${reference} registada.`); renderAll(); });
}
function updateCustomerForm(form) {
  const isCompany = form.elements.type.value === 'Empresa';
  $('#customerNameLabel', form).firstChild.textContent = isCompany ? 'Razão social' : 'Nome completo';
  const nif = form.elements.nif;
  nif.required = isCompany;
  nif.placeholder = isCompany ? 'Obrigatório para empresa' : 'Opcional para particular';
  $('#customerNifHint', form).textContent = isCompany ? 'obrigatório' : 'opcional';
}
function expensePaymentModal(expense) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem liquidar despesas.');
  if (!expense || Number(expense.balanceDue || 0) <= 0) return notify('Esta despesa não tem saldo pendente.');
  openModal(`${modalHeader('Liquidar despesa', `${escapeHtml(expense.description)} · saldo ${money(expense.balanceDue)}`)}<form id="expensePaymentForm"><div class="modal-form"><label>Valor pago (Kz)<input name="amount" type="number" min="0.01" step="0.01" max="${Number(expense.balanceDue).toFixed(2)}" required value="${Number(expense.balanceDue).toFixed(2)}" /></label><label>Meio de pagamento<select name="payment"><option>Dinheiro</option><option>Multicaixa</option><option>Transferência</option></select></label><label class="full">Data do pagamento<input name="date" type="date" required value="${dateISO()}" /></label><label class="full">Observação<input name="note" maxlength="240" placeholder="Referência ou comprovativo" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar pagamento</button></div></form>`);
  $('#expensePaymentForm').addEventListener('submit', event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const amount = roundMoney(Number(values.amount));
    if (!Number.isFinite(amount) || amount <= 0 || amount > Number(expense.balanceDue) + 0.001) return notify('O valor deve ser positivo e não pode ultrapassar o saldo da despesa.');
    const session = values.payment === 'Dinheiro' ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === expense.locationId) : null;
    if (values.payment === 'Dinheiro' && !session) return notify('Abra o seu caixa nesta loja antes de liquidar a despesa em dinheiro.');
    const snapshot = captureDataSnapshot();
    expense.amountPaid = roundMoney(Number(expense.amountPaid || 0) + amount); expense.balanceDue = roundMoney(Math.max(0, Number(expense.balanceDue || 0) - amount)); expense.paymentStatus = expense.balanceDue === 0 ? 'Pago' : 'Parcial';
    data.expensePayments.push({ id: uid('exppay'), expenseId: expense.id, userId: currentUser.id, cashSessionId: session?.id || '', date: `${values.date}T12:00:00`, amount, payment: values.payment, note: values.note.trim() });
    if (session) data.cashMovements.push({ id: uid('cashmov'), sessionId: session.id, userId: currentUser.id, date: `${values.date}T12:00:00`, type: 'Saída', amount, note: `Liquidação de despesa: ${expense.description}` });
    postFinancialEntry({ idempotencyKey: `expense-payment:${data.expensePayments.at(-1).id}`, sourceType: 'expense-payment', sourceId: data.expensePayments.at(-1).id, eventType: 'Liquidação de despesa', category: 'Pagamento de despesa', description: expense.description, amount, date: `${values.date}T12:00:00`, locationId: expense.locationId, cashImpact: -amount, liabilityImpact: -amount, payment: values.payment });
    audit('Liquidação de despesa', `${expense.description} · ${money(amount)} · ${values.payment}`);
    if (!persistOrRollback(snapshot, false)) return;
    closeModal(); renderReports(); renderCash(); notify('Pagamento da despesa registado.');
  });
}

function contactModal(kind, entity, afterSave = null) {
  if (kind === 'supplier' && !canManage()) return notify('Apenas administradores e gerentes podem gerir fornecedores.');
  if (kind === 'customer' && !canManage() && (entity || !afterSave)) return notify('O vendedor pode apenas cadastrar um novo cliente durante a venda.');
  const isCustomer = kind === 'customer'; const title = isCustomer ? 'cliente' : 'fornecedor';
  const item = isCustomer ? normaliseCustomer(entity || { type: 'Particular', name: '', phone: '', email: '', nif: '', address: '', creditLimit: 0 }) : (entity || { name: '', phone: '', email: '', nif: '', address: '' });
  const customerFields = isCustomer ? `<label class="full">Tipo de cliente<select name="type" id="customerType"><option value="Particular" ${item.type !== 'Empresa' ? 'selected' : ''}>Particular</option><option value="Empresa" ${item.type === 'Empresa' ? 'selected' : ''}>Empresa</option></select></label><label id="customerNameLabel">Nome completo<input name="name" required value="${escapeHtml(item.name)}" /></label><label>Telefone<input name="phone" required value="${escapeHtml(item.phone)}" placeholder="Ex.: +244 9XX XXX XXX" /></label><label>E-mail<input name="email" type="email" value="${escapeHtml(item.email)}" /></label><label>NIF <small id="customerNifHint"></small><input name="nif" value="${escapeHtml(item.nif)}" /></label>${isSeller() ? '' : `<label>Limite de crédito (Kz)<input name="creditLimit" type="number" min="0" step="0.01" value="${item.creditLimit}" /></label>`}<label class="full">Morada de facturação<input name="address" value="${escapeHtml(item.address)}" /></label>` : `<label>Nome / empresa<input name="name" required value="${escapeHtml(item.name)}" /></label><label>Telefone<input name="phone" value="${escapeHtml(item.phone)}" /></label><label>E-mail<input name="email" type="email" value="${escapeHtml(item.email)}" /></label><label>NIF<input name="nif" value="${escapeHtml(item.nif)}" /></label><label class="full">Morada<input name="address" value="${escapeHtml(item.address)}" /></label>`;
  openModal(`${modalHeader(entity ? `Editar ${title}` : `Novo ${title}`, isCustomer ? 'Os dados guardados serão usados em facturas, recibos e vendas a crédito.' : 'Guarde os contactos dos seus parceiros de compra.')}<form id="contactForm"><div class="modal-form">${customerFields}</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">${entity ? 'Guardar alterações' : `Criar ${title}`}</button></div></form>`);
  const form = $('#contactForm');
  if (isCustomer) { updateCustomerForm(form); form.elements.type.addEventListener('change', () => updateCustomerForm(form)); }
  form.addEventListener('submit', event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); const list = isCustomer ? data.customers : data.suppliers;
    values.name = values.name.trim(); values.phone = values.phone.trim(); values.email = values.email.trim(); values.nif = values.nif.trim().toUpperCase(); values.address = values.address.trim();
    if (isCustomer) {
      values.creditLimit = isSeller() ? 0 : Math.max(0, Number(values.creditLimit || 0));
      if (values.type === 'Empresa' && !values.nif) return notify('O NIF é obrigatório para clientes empresariais.');
      if (values.nif && data.customers.some(customer => customer.nif === values.nif && customer.id !== entity?.id)) return notify('Já existe um cliente com este NIF.');
    }
    let saved = entity;
    if (entity) Object.assign(entity, values); else { saved = { id: uid(isCustomer ? 'customer' : 'supplier'), ...values }; list.push(saved); }
    saveData(); closeModal(); notify(`${isCustomer ? 'Cliente' : 'Fornecedor'} guardado com sucesso.`);
    if (afterSave) afterSave(saved); else renderAll();
  });
}
function purchaseLine(productId = '', quantity = 1) { const product = productById(productId); const locationId = currentLocationId(); return `<div class="purchase-line"><div><span class="line-label">Produto</span><select name="productId" required><option value="">Seleccione</option>${options([...data.products].sort((a,b) => a.name.localeCompare(b.name)), productId, productItem => `${productItem.name} (${number(stockAt(productItem, locationId))} ${productItem.unit || 'un.'})`)}</select></div><div><span class="line-label">Quantidade</span><input name="quantity" type="number" min="0.001" step="0.001" required value="${quantity}" /></div><div><span class="line-label">Custo (Kz)</span><input name="unitCost" type="number" min="0" step="0.01" required value="${product ? product.cost : ''}" /></div><button class="remove-line" type="button" title="Remover linha">×</button></div>`; }
function purchaseModal(suggested = []) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem registar compras.');
  const suggestedLines = suggested.length ? suggested.map(product => purchaseLine(product.id, Math.max(1, Number(product.minStock) * 2 - stockAt(product)))).join('') : purchaseLine();
  const subtitle = suggested.length ? 'Sugestão baseada nos limites mínimos de stock. Confirme o fornecedor e as quantidades.' : 'O stock será actualizado assim que guardar o documento.';
  openModal(`${modalHeader('Registar compra', subtitle)}<form id="purchaseForm"><div class="modal-form"><label>Fornecedor<select name="supplierId" required><option value="">Seleccione o fornecedor</option>${options([...data.suppliers].sort((a,b) => a.name.localeCompare(b.name)), '')}</select></label><label>Local de entrada<select name="locationId">${options(activeLocations(), currentLocationId(), location => `${location.name} · ${location.type}`)}</select></label><label>Data<input name="date" type="date" required value="${dateISO()}" /></label><label>Pagamento<select name="payment"><option>Dinheiro</option><option>Multicaixa</option><option>Transferência</option><option>Crédito</option></select></label><label class="full">Referência (opcional)<input name="reference" placeholder="Ex.: FT 1234" /></label><div class="full"><span class="line-label">Artigos comprados</span><div id="purchaseLines" class="purchase-lines">${suggestedLines}</div><button class="add-line" type="button" id="addPurchaseLine">＋ Adicionar artigo</button></div></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Registar compra</button></div></form>`);
  $('#addPurchaseLine').addEventListener('click', () => { $('#purchaseLines').insertAdjacentHTML('beforeend', purchaseLine()); });
  $('#purchaseLines').addEventListener('click', event => { if (event.target.classList.contains('remove-line')) { const lines = $$('.purchase-line', $('#purchaseLines')); if (lines.length === 1) return notify('A compra deve ter pelo menos um artigo.'); event.target.closest('.purchase-line').remove(); } });
  $('#purchaseForm').addEventListener('submit', event => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries());
    const lines = $$('.purchase-line', form).map(line => ({ productId: $('[name="productId"]', line).value, quantity: Number($('[name="quantity"]', line).value), unitCost: Number($('[name="unitCost"]', line).value) }));
    if (lines.some(line => !line.productId || !Number.isFinite(line.quantity) || line.quantity <= 0 || !Number.isFinite(line.unitCost) || line.unitCost < 0 || !productById(line.productId))) return notify('Preencha todos os artigos da compra com quantidades e custos válidos.');
    const items = lines.map(line => ({ ...line, unitCost: roundMoney(line.unitCost), name: productById(line.productId).name }));
    const total = roundMoney(sum(items, item => item.quantity * item.unitCost)); const credit = values.payment === 'Crédito';
    const locationId = values.locationId || currentLocationId();
    const cashSession = values.payment === 'Dinheiro' ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === locationId) : null;
    if (values.payment === 'Dinheiro' && !cashSession) return notify('Abra o seu caixa nesta loja antes de registar uma compra paga em dinheiro.');
    const reference = values.reference.trim().toUpperCase() || nextReference('CP', data.purchases); if (data.purchases.some(purchase => purchase.reference === reference)) return notify('Já existe uma compra com esta referência.');
    const snapshot = captureDataSnapshot();
    const purchase = { id: uid('buy'), reference, date: values.date, locationId, supplierId: values.supplierId, payment: values.payment, paymentStatus: credit ? 'Pendente' : 'Pago', amountPaid: credit ? 0 : total, balanceDue: credit ? total : 0, total, items };
    data.purchases.push(purchase);
    items.forEach(item => { const product = productById(item.productId); const stockBefore = totalStock(product); const weightedCost = window.VendaMaisFinance.weightedAverageCost(stockBefore, Number(product.cost || 0), item.quantity, item.unitCost); changeStock(product, purchase.locationId, item.quantity); product.cost = roundMoney(weightedCost); data.movements.push({ id: uid('mov'), date: `${values.date}T12:00:00`, locationId: purchase.locationId, productId: product.id, productName: product.name, type: 'Entrada', quantity: item.quantity, note: `Compra ${purchase.reference}` }); });
    if (!credit) {
      data.supplierPayments.push({ id: uid('suppay'), purchaseId: purchase.id, supplierId: purchase.supplierId, userId: currentUser.id, cashSessionId: cashSession?.id || '', date: `${values.date}T12:00:00`, amount: total, payment: values.payment, note: `Pagamento inicial da compra ${purchase.reference}` });
      if (cashSession) data.cashMovements.push({ id: uid('cashmov'), sessionId: cashSession.id, userId: currentUser.id, date: `${values.date}T12:00:00`, type: 'Saída', amount: total, note: `Compra ${purchase.reference}` });
    }
    postFinancialEntry({ idempotencyKey: `purchase:${purchase.id}:created`, sourceType: 'purchase', sourceId: purchase.id, eventType: 'Compra de mercadoria', category: 'Estoque', description: `Compra ${purchase.reference}`, amount: total, date: `${values.date}T12:00:00`, locationId, cashImpact: 0, inventoryImpact: total, liabilityImpact: total, payment: values.payment });
    if (!credit) { const initialPayment = data.supplierPayments.find(item => item.purchaseId === purchase.id); if (initialPayment) postFinancialEntry({ idempotencyKey: `supplier-payment:${initialPayment.id}`, sourceType: 'supplier-payment', sourceId: initialPayment.id, eventType: 'Pagamento de fornecedor', category: 'Liquidação de fornecedor', description: `Pagamento inicial da compra ${purchase.reference}`, amount: total, date: `${values.date}T12:00:00`, locationId, cashImpact: -total, liabilityImpact: -total, payment: values.payment }); }
    audit('Compra registada', `${purchase.reference} · ${locationName(purchase.locationId)} · ${money(total)} · ${values.payment}`);
    if (!persistOrRollback(snapshot, false)) return;
    closeModal(); notify('Compra registada e stock actualizado.'); renderAll();
  });
}
function purchaseOrderModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem criar encomendas.');
  const lines = () => purchaseLine();
  openModal(`${modalHeader('Nova encomenda a fornecedor', 'A encomenda não altera o stock nem cria uma dívida até receber a mercadoria.')}<form id="purchaseOrderForm"><div class="modal-form"><label>Fornecedor<select name="supplierId" required><option value="">Seleccione</option>${options([...data.suppliers].sort((a,b)=>a.name.localeCompare(b.name)), '')}</select></label><label>Local de entrega<select name="locationId">${options(activeLocations(), currentLocationId(), item=>`${item.name} · ${item.type}`)}</select></label><label>Data da encomenda<input name="date" type="date" value="${dateISO()}" required></label><label>Entrega prevista<input name="expectedDate" type="date"></label><label class="full">Observação<input name="note" maxlength="200" placeholder="Ex.: entregar no armazém central"></label><div class="full"><span class="line-label">Produtos encomendados</span><div id="orderLines" class="purchase-lines">${lines()}</div><button class="add-line" type="button" id="addOrderLine">＋ Adicionar artigo</button></div></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar encomenda</button></div></form>`);
  $('#addOrderLine').addEventListener('click',()=>$('#orderLines').insertAdjacentHTML('beforeend',purchaseLine()));
  $('#orderLines').addEventListener('click',event=>{if(event.target.classList.contains('remove-line')){if($$('.purchase-line',$('#orderLines')).length===1)return notify('A encomenda deve ter pelo menos um artigo.');event.target.closest('.purchase-line').remove();}});
  $('#purchaseOrderForm').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;const values=Object.fromEntries(new FormData(form).entries());const lines=$$('.purchase-line',form).map(line=>({productId:$('[name="productId"]',line).value,quantity:Number($('[name="quantity"]',line).value),unitCost:Number($('[name="unitCost"]',line).value)}));if(lines.some(line=>!productById(line.productId)||!Number.isFinite(line.quantity)||line.quantity<=0||!Number.isFinite(line.unitCost)||line.unitCost<0)||new Set(lines.map(line=>line.productId)).size!==lines.length)return notify('Verifique os produtos, quantidades e custos. Não repita o mesmo produto na encomenda.');const items=lines.map(line=>({...line,name:productById(line.productId).name,receivedQuantity:0}));const snapshot=captureDataSnapshot();const reference=`ENC-${String((data.purchaseOrders||[]).length+1).padStart(4,'0')}`;const order={id:uid('po'),reference,date:values.date,expectedDate:values.expectedDate||'',locationId:values.locationId||currentLocationId(),supplierId:values.supplierId,note:values.note.trim(),items,status:'Encomendada',createdAt:new Date().toISOString(),userId:currentUser.id};data.purchaseOrders||=[];data.purchaseOrders.push(order);audit('Encomenda a fornecedor criada',`${reference} · ${supplierById(order.supplierId)?.name||''}`);if(!persistOrRollback(snapshot,false))return;closeModal();notify('Encomenda guardada. O stock ainda não foi alterado.');renderPurchases();});
}
function receivePurchaseOrderModal(order) {
  if(!canManage())return notify('Apenas administradores e gerentes podem receber encomendas.');if(!order||['Recebida','Cancelada'].includes(order.status))return notify('Esta encomenda já não pode receber mercadoria.');
  const rows=order.items.map((item,index)=>{const remaining=Math.max(0,Number(item.quantity)-Number(item.receivedQuantity||0));return `<label class="inventory-count-row"><span><b>${escapeHtml(item.name)}</b><small>Encomendado: ${number(item.quantity)} · Recebido: ${number(item.receivedQuantity||0)} · Em falta: ${number(remaining)}</small></span><input type="number" min="0" max="${remaining}" step="0.001" name="receive_${index}" value="${remaining}" aria-label="Quantidade recebida de ${escapeHtml(item.name)}"></label>`;}).join('');
  openModal(`${modalHeader('Receber mercadoria',`${escapeHtml(order.reference)} · ${escapeHtml(supplierById(order.supplierId)?.name||'Fornecedor')}. Pode receber apenas parte dos artigos.`)}<form id="receiveOrderForm"><div class="modal-form"><label>Data de recepção<input type="date" name="date" value="${dateISO()}" required></label><label>Pagamento<select name="payment"><option>Crédito</option><option>Transferência</option><option>Multicaixa</option><option>Dinheiro</option></select></label><div class="full inventory-count-list">${rows}</div><label class="full">Referência da factura<input name="reference" placeholder="Ex.: factura do fornecedor"></label></div><p class="modal-note">Só as quantidades recebidas entram no stock. Cada recepção cria um documento de compra e a respectiva dívida/pagamento uma única vez.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Confirmar recepção</button></div></form>`);
  $('#receiveOrderForm').addEventListener('submit',event=>{event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget).entries());const received=order.items.map((item,index)=>{const quantity=Number(values[`receive_${index}`]||0);const remaining=Math.max(0,Number(item.quantity)-Number(item.receivedQuantity||0));return {...item,quantity,remaining};});if(received.some(item=>!Number.isFinite(item.quantity)||item.quantity<0||item.quantity>item.remaining+0.0001))return notify('A quantidade recebida não pode ultrapassar a quantidade ainda em falta.');const validReceived=received.filter(item=>item.quantity>0);if(!validReceived.length)return notify('Indique pelo menos uma quantidade recebida.');const locationId=order.locationId;const cashSession=values.payment==='Dinheiro'?data.cashSessions.find(item=>item.status==='Aberto'&&item.userId===currentUser.id&&item.locationId===locationId):null;if(values.payment==='Dinheiro'&&!cashSession)return notify('Abra o caixa nesta loja antes de pagar em dinheiro.');const total=roundMoney(sum(validReceived,item=>item.quantity*item.unitCost));const snapshot=captureDataSnapshot();const reference=nextReference('CP',data.purchases);const purchase={id:uid('buy'),reference,date:values.date,locationId,supplierId:order.supplierId,payment:values.payment,paymentStatus:values.payment==='Crédito'?'Pendente':'Pago',amountPaid:values.payment==='Crédito'?0:total,balanceDue:values.payment==='Crédito'?total:0,total,items:validReceived.map(({productId,name,quantity,unitCost})=>({productId,name,quantity,unitCost})),purchaseOrderId:order.id};data.purchases.push(purchase);validReceived.forEach(item=>{const product=productById(item.productId);const stockBefore=totalStock(product);product.cost=roundMoney(window.VendaMaisFinance.weightedAverageCost(stockBefore,Number(product.cost||0),item.quantity,item.unitCost));changeStock(product,locationId,item.quantity);data.movements.push({id:uid('mov'),date:`${values.date}T12:00:00`,locationId,productId:product.id,productName:product.name,type:'Entrada',quantity:item.quantity,note:`Recepção ${order.reference} · Compra ${reference}`,userId:currentUser.id});});order.items.forEach(item=>{const line=validReceived.find(row=>row.productId===item.productId);if(line)item.receivedQuantity=roundMoney(Number(item.receivedQuantity||0)+line.quantity);});const complete=order.items.every(item=>Number(item.receivedQuantity||0)>=Number(item.quantity));order.status=complete?'Recebida':'Parcialmente recebida';if(values.payment!=='Crédito'){const payment={id:uid('suppay'),purchaseId:purchase.id,supplierId:purchase.supplierId,userId:currentUser.id,cashSessionId:cashSession?.id||'',date:`${values.date}T12:00:00`,amount:total,payment:values.payment,note:`Pagamento da recepção ${order.reference}`};data.supplierPayments.push(payment);if(cashSession)data.cashMovements.push({id:uid('cashmov'),sessionId:cashSession.id,userId:currentUser.id,date:`${values.date}T12:00:00`,type:'Saída',amount:total,note:`Compra ${reference}`});postFinancialEntry({idempotencyKey:`supplier-payment:${payment.id}`,sourceType:'supplier-payment',sourceId:payment.id,eventType:'Pagamento de fornecedor',category:'Liquidação de fornecedor',description:`Pagamento ${reference}`,amount:total,date:`${values.date}T12:00:00`,locationId,cashImpact:-total,liabilityImpact:-total,payment:values.payment});}postFinancialEntry({idempotencyKey:`purchase:${purchase.id}:created`,sourceType:'purchase',sourceId:purchase.id,eventType:'Compra de mercadoria',category:'Estoque',description:`Compra ${reference} · ${order.reference}`,amount:total,date:`${values.date}T12:00:00`,locationId,cashImpact:0,inventoryImpact:total,liabilityImpact:total,payment:values.payment});audit('Mercadoria recebida',`${order.reference} · ${reference} · ${money(total)} · ${order.status}`);if(!persistOrRollback(snapshot,false))return;closeModal();notify(`Recepção registada. ${order.status}. Stock actualizado.`);renderAll();});
}

function supplierPaymentModal(purchase) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem registar pagamentos a fornecedores.');
  if (!purchase || Number(purchase.balanceDue || 0) <= 0) return notify('Esta compra não tem saldo pendente.'); const supplier = supplierById(purchase.supplierId);
  openModal(`${modalHeader('Registar pagamento ao fornecedor', `${escapeHtml(purchase.reference)} · ${escapeHtml(supplier?.name || 'Fornecedor')} · saldo ${money(purchase.balanceDue)}`)}<form id="supplierPaymentForm"><div class="modal-form"><label>Valor pago (Kz)<input name="amount" type="number" min="0.01" step="0.01" required value="${Number(purchase.balanceDue).toFixed(2)}" /></label><label>Meio de pagamento<select name="payment"><option>Transferência</option><option>Multicaixa</option><option>Dinheiro</option></select></label><label class="full">Observação<input name="note" placeholder="Ex.: referência bancária" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Registar pagamento</button></div></form>`);
  $('#supplierPaymentForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const amount = roundMoney(Number(values.amount)); if (!Number.isFinite(amount) || amount <= 0 || amount > Number(purchase.balanceDue) + 0.001) return notify('O valor deve ser maior que zero e não pode ultrapassar o saldo pendente.'); const session = values.payment === 'Dinheiro' ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === purchase.locationId) : null; if (values.payment === 'Dinheiro' && !session) return notify('Abra o seu caixa na loja da compra antes de pagar em dinheiro.'); const snapshot = captureDataSnapshot(); purchase.amountPaid = roundMoney(Number(purchase.amountPaid || 0) + amount); purchase.balanceDue = roundMoney(Math.max(0, Number(purchase.balanceDue) - amount)); purchase.paymentStatus = purchase.balanceDue === 0 ? 'Pago' : 'Parcial'; purchase.settlementIntegrityWarning = false; data.supplierPayments.push({ id: uid('suppay'), purchaseId: purchase.id, supplierId: purchase.supplierId, userId: currentUser.id, cashSessionId: session?.id || '', date: new Date().toISOString(), amount, payment: values.payment, note: values.note.trim() }); if (session) data.cashMovements.push({ id: uid('cashmov'), sessionId: session.id, userId: currentUser.id, date: new Date().toISOString(), type: 'Saída', amount, note: `Pagamento fornecedor ${purchase.reference}` }); postFinancialEntry({ idempotencyKey: `supplier-payment:${data.supplierPayments.at(-1).id}`, sourceType: 'supplier-payment', sourceId: data.supplierPayments.at(-1).id, eventType: 'Pagamento de dívida', category: 'Liquidação de fornecedor', description: `Pagamento fornecedor ${purchase.reference}`, amount, locationId: purchase.locationId, cashImpact: -amount, liabilityImpact: -amount, payment: values.payment }); audit('Pagamento a fornecedor', `${purchase.reference} · ${money(amount)} · ${values.payment}`); if (!persistOrRollback(snapshot, false)) return; closeModal(); notify('Pagamento ao fornecedor registado.'); renderPurchases(); });
}
function updateCheckoutFields(form, total) {
  const credit = form.elements.settlement.value === 'credit';
  const payment = form.elements.payment.value;
  form.elements.documentType.disabled = credit;
  if (credit) form.elements.documentType.value = 'Factura';
  $('#salePaymentMethodField', form).hidden = credit;
  $('#saleDueDateField', form).hidden = !credit;
  $('#saleCashReceivedField', form).hidden = credit || payment !== 'Dinheiro';
  const feedback = $('#salePaymentFeedback', form);
  if (credit) { feedback.textContent = 'A venda ficará em dívida até ao pagamento registado na ficha do cliente.'; return; }
  if (payment === 'Dinheiro') {
    const received = Number(form.elements.amountReceived.value || 0); const change = Math.max(0, received - total);
    feedback.textContent = received < total ? `Faltam ${money(total - received)} para concluir.` : `Troco: ${money(change)}`;
  } else feedback.textContent = 'Pagamento integral a confirmar.';
}
async function requestProductDiscountModal() {
  if (!isSeller()) return notify('Apenas vendedores precisam de solicitar autorização.');
  if (!window.VendaMaisCloud?.connected?.()) return notify('A aprovação remota exige ligação online activa.');
  if (!cart.length) return notify('Adicione primeiro o produto à venda.');
  const options = cart.map(item => `<option value="${escapeHtml(item.productId)}">${escapeHtml(item.name)} · ${money(item.price)} · qtd. ${number(item.quantity)}</option>`).join('');
  openModal(`${modalHeader('Solicitar desconto de produto', 'O administrador receberá o pedido no seu próprio computador. O seu caixa e esta venda permanecem abertos.')}<form id="discountRequestForm"><div class="modal-form"><label class="full">Produto<select name="productId" required>${options}</select></label><label>Desconto solicitado (%)<input name="discountPercent" type="number" min="0.01" max="100" step="0.01" required placeholder="Ex.: 10" /></label><label class="full">Motivo<textarea name="reason" rows="3" maxlength="240" required placeholder="Ex.: desconto negociado com o cliente"></textarea></label></div><p class="modal-note">O desconto só será aplicado depois da aprovação. O administrador não precisa abrir caixa nem registar uma venda.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Enviar pedido</button></div></form>`);
  $('#discountRequestForm').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const item = cart.find(row => row.productId === values.productId); const pct = Number(values.discountPercent);
    if (!item || !Number.isFinite(pct) || pct <= 0 || pct > 100) return notify('Indique um desconto válido para o produto seleccionado.');
    if (item.discountRequestStatus === 'Pendente' || Number(item.discountPct || 0) > 0) return notify('Este produto já tem um pedido pendente ou um desconto aprovado.');
    try {
      const result = await window.VendaMaisCloud.requestDiscount({ product_id: item.productId, product_name: item.name, quantity: item.quantity, unit_price: item.price, discount_percent: pct, reason: String(values.reason || '').trim(), location_id: currentLocationId(), cash_session_id: currentCashSession()?.id || '' });
      item.discountRequestId = result.id; item.discountRequestStatus = 'Pendente'; renderCart(); closeModal(); notify('Pedido enviado. Aguarde a aprovação do administrador.');
    } catch (error) { notify(error.message || 'Não foi possível enviar o pedido de desconto.'); }
  });
}
function renderDiscountRequestCards(requests) {
  return requests.length ? requests.map(request => `<article class="discount-request-card"><div class="panel-head"><div><b>${escapeHtml(request.product_name)}</b><p>${escapeHtml(request.requester_name || 'Vendedor')} · ${fullDate(request.created_at)}</p></div><span class="badge">Pendente</span></div><div class="discount-request-values"><span>Preço: <b>${money(request.unit_price)}</b></span><span>Desconto: <b>${number(request.discount_percent)}%</b></span><span>Quantidade: <b>${number(request.quantity)}</b></span><span>Redução: <b>${money(request.discount_value)}</b></span></div><p class="muted">${escapeHtml(request.reason)}</p><p class="muted">Local: ${escapeHtml(locationName(request.location_id))} · ${request.cash_session_id ? 'Turno do vendedor vinculado' : 'Sem turno de caixa associado'}</p><div class="inline-actions"><button class="btn primary" data-discount-review="approve" data-id="${request.id}">Aprovar</button><button class="btn secondary" data-discount-review="reject" data-id="${request.id}">Rejeitar</button></div></article>`).join('') : '<div class="empty-state">Não existem pedidos de desconto pendentes.</div>';
}
async function discountApprovalModal() {
  if (!isAdministrator()) return notify('Apenas o administrador pode aprovar descontos.');
  if (!window.VendaMaisCloud?.connected?.()) return notify('Inicie sessão online para receber pedidos de desconto.');
  let requests = [];
  const draw = () => {
    const host = $('#discountRequestsList'); if (!host) return;
    host.innerHTML = renderDiscountRequestCards(requests);
    $('#discountInboxCount').textContent = String(requests.length);
  };
  openModal(`${modalHeader('Central de aprovação de descontos', 'Aprove sem abrir caixa. A venda e o turno continuam pertencendo ao vendedor.')}<div id="discountRequestsList"><div class="empty-state">A carregar pedidos…</div></div>`);
  const load = async () => { try { requests = await window.VendaMaisCloud.discountRequests(); draw(); } catch (error) { const host = $('#discountRequestsList'); if (host) host.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`; } };
  await load();
}
function handleDiscountRequestUpdate(request) {
  if (!request?.id) return;
  if (isAdministrator()) { if (request.status === 'Pendente') notify(`Novo pedido de desconto: ${request.product_name || 'produto'}.`); window.VendaMaisCloud.discountRequests().then(rows => { const badge = $('#discountInboxCount'); if (badge) badge.textContent = String(rows.length); }).catch(() => {}); }
  if (isSeller() && request.requester_id === (currentUser?.cloudUserId || currentUser?.id)) {
    const item = cart.find(row => row.productId === request.product_id && row.discountRequestId === request.id);
    if (item && (request.status === 'Aprovado' || request.status === 'Rejeitado')) {
      item.discountRequestStatus = request.status;
      if (request.status === 'Aprovado') { item.discountPct = Number(request.discount_percent); item.discountValue = roundMoney(Number(item.price) * Number(item.quantity) * item.discountPct / 100); item.discountApprovalId = request.id; item.discountApprovedBy = request.decided_by; item.discountApprovedAt = request.decided_at; notify(`Desconto aprovado: ${item.name}. Pode continuar a venda.`); }
      else { item.discountRequestId = ''; notify(`Pedido de desconto rejeitado: ${item.name}. O preço original foi mantido.`); }
      renderCart();
    }
  }
  if (isAdministrator() && $('#discountRequestsList')) window.VendaMaisCloud.discountRequests().then(rows => { const host = $('#discountRequestsList'); if (host) host.innerHTML = renderDiscountRequestCards(rows); const count = $('#discountInboxCount'); if (count) count.textContent = String(rows.length); }).catch(() => {});
}
function saleModal() {
  if (sessionLocked) return accountModal();
  if (!cart.length) return notify('Adicione pelo menos um produto à venda.'); const locationId = currentLocationId(); const totals = cartNumbers(); const customer = customerById($('#saleCustomer').value); const customerText = customer ? `${customer.name}${customer.nif ? ` · NIF ${customer.nif}` : ''}` : 'Consumidor final'; const seller = isSeller();
  openModal(`${modalHeader('Finalizar venda', seller ? 'Venda imediata. Descontos e crédito requerem autorização de gerente ou administrador.' : 'Confirme os dados comerciais e o pagamento antes de concluir.')}<div class="sale-summary"><div><span>Local</span><strong>${escapeHtml(locationName(locationId))}</strong></div><div><span>Cliente</span><strong>${escapeHtml(customerText)}</strong></div><div><span>Artigos</span><strong>${sum(cart, item => item.quantity)}</strong></div><div><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>${totals.discountValue ? `<div><span>Desconto total</span><strong>− ${money(totals.discountValue)}</strong></div>` : ''}<div><span>IVA (${number(data.settings.taxRate)}%)</span><strong>${money(totals.tax)}</strong></div><div><span>Total a pagar</span><strong>${money(totals.total)}</strong></div></div><form id="saleForm"><div class="modal-form"><label class="full">Documento<select name="documentType"><option value="Factura-Recibo">Factura-recibo</option><option value="Factura">Factura</option><option value="Venda a dinheiro">Venda a dinheiro</option></select></label><label class="full" ${seller ? 'hidden' : ''}>Condição de pagamento<select name="settlement" id="saleSettlement"><option value="paid">Pagamento imediato</option><option value="credit">Venda a crédito</option></select></label><input name="settlement" type="hidden" value="paid" ${seller ? '' : 'disabled'} /><label id="salePaymentMethodField">Meio de pagamento<select name="payment"><option>Dinheiro</option><option>Multicaixa</option><option>Transferência</option></select></label><label id="saleCashReceivedField">Valor recebido (Kz)<input name="amountReceived" type="number" min="0" step="0.01" value="${totals.total.toFixed(2)}" /></label><label id="saleDueDateField" class="full" hidden>Data de vencimento<input name="dueDate" type="date" value="${dateISO(30)}" /></label><div id="salePaymentFeedback" class="payment-feedback full"></div></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Voltar</button><button class="btn primary" type="submit">Confirmar venda</button></div></form>`);
  const form = $('#saleForm'); let checkoutSubmitting = false; updateCheckoutFields(form, totals.total);
  form.addEventListener('input', () => updateCheckoutFields(form, totals.total));
  form.addEventListener('change', () => updateCheckoutFields(form, totals.total));
  form.addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); const credit = values.settlement === 'credit'; const payment = credit ? 'Crédito' : values.payment; const received = Number(values.amountReceived || 0);
    if (isSeller() && credit) return notify('Vendas a crédito requerem autorização de gerente ou administrador.');
    if (cart.some(item => item.discountRequestStatus === 'Pendente')) return notify('Existe um pedido de desconto pendente. Aguarde a decisão do administrador antes de finalizar a venda.');
    if (credit && !customer) return notify('Seleccione ou cadastre um cliente para fazer uma venda a crédito.');
    if (credit && customer.creditLimit > 0 && customerStats(customer.id).balance + totals.total > customer.creditLimit) return notify('Esta venda ultrapassa o limite de crédito definido para o cliente.');
    if (!credit && payment === 'Dinheiro' && received < totals.total) return notify('O valor recebido é inferior ao total da venda.');
    const operatorCashSession = currentCashSession(); const cashSession = payment === 'Dinheiro' ? operatorCashSession : null;
    if (payment === 'Dinheiro' && !cashSession) return notify('Abra o caixa antes de concluir uma venda em dinheiro.');
    for (const item of cart) { const product = productById(item.productId); if (!product || stockAt(product, locationId) < item.quantity) return notify(`${item.name} já não tem stock suficiente neste local.`); }
    if (window.VendaMaisCloud?.configured?.() && !window.VendaMaisCloud.connected()) return notify('Inicie a sessão em Dados online antes de confirmar vendas desta empresa.');
    const balanceDue = credit ? totals.total : 0; checkoutSubmitting = true; const submitButton = form.querySelector('button[type="submit"]'); if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'A registar venda…'; }
    let sale = { id: uid('sale'), reference: nextReference('VD', data.sales), date: new Date().toISOString(), locationId, customerId: customer?.id || '', customer: customerSnapshot(customer), operatorId: currentUser.id, operatorName: currentUser.name, cashSessionId: operatorCashSession?.id || '', documentType: credit ? 'Factura' : values.documentType, payment, paymentStatus: credit ? 'Pendente' : 'Pago', amountPaid: credit ? 0 : totals.total, balanceDue, dueDate: credit ? values.dueDate : '', amountReceived: !credit && payment === 'Dinheiro' ? received : totals.total, taxRate: Number(data.settings.taxRate), change: !credit && payment === 'Dinheiro' ? Math.max(0, received - totals.total) : 0, items: cart.map(item => ({ ...item, discountValue: roundMoney(Number(item.price) * Number(item.quantity) * Number(item.discountPct || 0) / 100), fiscalTreatment: item.fiscalTreatment || 'UNCLASSIFIED_INTERNAL', fiscalRate: item.fiscalRate ?? '', fiscalReason: item.fiscalReason || '' })), subtotal: totals.subtotal, discount: totals.discount, discountValue: totals.discountValue, tax: totals.tax, total: totals.total, status: 'Concluída', syncStatus: 'Local' };
    if (window.VendaMaisCloud?.connected?.()) {
      const recorded = await window.VendaMaisCloud.recordSale(sale);
      if (!recorded?.ok) { checkoutSubmitting = false; if (submitButton) { submitButton.disabled = false; submitButton.textContent = 'Confirmar venda'; } return notify(recorded?.error || 'A venda não foi concluída porque não foi possível registá-la na base central.'); }
      sale = recorded.sale || sale;
      if (recorded.queued) notify('Sem internet: a venda foi guardada neste equipamento e será sincronizada automaticamente.');
    }
    // A venda e os movimentos de stock devem ser persistidos como uma única operação local.
    // Se o armazenamento falhar, repomos o estado anterior e não anunciamos sucesso.
    const previousData = JSON.stringify(data);
    cart.forEach(item => changeStock(productById(item.productId), locationId, -item.quantity));
    const existingSaleIndex = data.sales.findIndex(item => item.id === sale.id);
    if (existingSaleIndex >= 0) data.sales[existingSaleIndex] = sale; else data.sales.push(sale);
    const saleCost = sum(sale.items, item => Number(item.cost || 0) * Number(item.quantity || 0)); postFinancialEntry({ idempotencyKey: `sale:${sale.id}:created`, sourceType: 'sale', sourceId: sale.id, eventType: 'Venda', category: 'Receita de vendas', description: `Venda ${sale.reference}`, amount: sale.total, date: sale.date, locationId, cashImpact: Number(sale.amountPaid || 0), profitImpact: roundMoney(Number(sale.total || 0) - Number(sale.tax || 0) - saleCost), receivableImpact: Number(sale.balanceDue || 0), payment: sale.payment });
    audit('Venda concluída', `${sale.reference} · ${locationName(locationId)} · ${money(sale.total)} · ${sale.payment}`);
    if (!saveData({ skipCloudSync: Boolean(window.VendaMaisCloud?.connected?.()) })) {
      data = normaliseData(JSON.parse(previousData));
      currentUser = getSessionUser();
      renderAll();
      checkoutSubmitting = false; const retryButton = form.querySelector('button[type="submit"]'); if (retryButton) { retryButton.disabled = false; retryButton.textContent = 'Confirmar venda'; }
      return;
    }
    closeModal(); cart = []; renderPos(); notify(`Venda ${sale.reference} concluída com sucesso.`); printReceipt(sale);
  });
}
function receivePaymentModal(customer) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem registar recebimentos.');
  const dueSales = data.sales.filter(sale => sale.customerId === customer.id && saleBalanceDue(sale) > 0).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (!dueSales.length) return notify('Este cliente não tem valores pendentes.');
  openModal(`${modalHeader('Registar recebimento', `Cliente: ${escapeHtml(customer.name)}`)}<form id="receiptForm"><div class="modal-form"><label class="full">Documento em dívida<select name="saleId">${dueSales.map(sale => `<option value="${sale.id}">${sale.reference} · vence ${shortDate(sale.dueDate || sale.date)} · saldo ${money(saleBalanceDue(sale))}</option>`).join('')}</select></label><label>Valor recebido (Kz)<input name="amount" type="number" min="0.01" step="0.01" required value="${saleBalanceDue(dueSales[0]).toFixed(2)}" /></label><label>Meio de pagamento<select name="payment"><option>Dinheiro</option><option>Multicaixa</option><option>Transferência</option></select></label><label class="full">Data do recebimento<input name="date" type="date" required value="${dateISO()}" /></label><label class="full">Observação<input name="note" placeholder="Ex.: pagamento parcial, referência bancária" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Registar recebimento</button></div></form>`);
  const form = $('#receiptForm');
  form.elements.saleId.addEventListener('change', () => { const sale = data.sales.find(item => item.id === form.elements.saleId.value); form.elements.amount.value = saleBalanceDue(sale).toFixed(2); });
  form.addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); const sale = data.sales.find(item => item.id === values.saleId); const amount = roundMoney(Number(values.amount)); if (!sale || !Number.isFinite(amount) || amount <= 0) return notify('Introduza um valor válido.'); if (amount > saleBalanceDue(sale) + 0.001) return notify('O valor é superior ao saldo deste documento.'); const cashSession = values.payment === 'Dinheiro' ? data.cashSessions.find(item => item.status === 'Aberto' && item.userId === currentUser.id && item.locationId === sale.locationId) : null; if (values.payment === 'Dinheiro' && !cashSession) return notify('Abra o seu caixa na loja desta venda antes de receber em dinheiro.'); const snapshot = captureDataSnapshot(); sale.amountPaid = roundMoney(Number(sale.amountPaid || 0) + amount); sale.balanceDue = roundMoney(Math.max(0, saleBalanceDue(sale) - amount)); sale.paymentStatus = sale.balanceDue === 0 ? 'Pago' : 'Parcial'; sale.settlementIntegrityWarning = false; const receipt = { id: uid('receipt'), saleId: sale.id, customerId: customer.id, userId: currentUser.id, cashSessionId: cashSession?.id || '', date: `${values.date}T12:00:00`, amount, payment: values.payment, note: values.note.trim() }; data.receipts.push(receipt); postFinancialEntry({ idempotencyKey: `receipt:${receipt.id}`, sourceType: 'receipt', sourceId: receipt.id, eventType: 'Recebimento de cliente', category: 'Liquidação de cliente', description: receipt.note || `Recebimento ${sale.reference}`, amount, date: receipt.date, locationId: sale.locationId, cashImpact: amount, receivableImpact: -amount, payment: values.payment }); audit('Recebimento registado', `${sale.reference} · ${money(amount)} · ${values.payment}`); if (!persistOrRollback(snapshot, false)) return; window.VendaMaisCloud?.updateSale(sale).then(result => { if (result?.queued) notify('Recebimento guardado localmente; sincronização online pendente.'); }); closeModal(); notify(`Recebimento de ${money(amount)} registado.`); renderAll(); });
}
function amountInWordsPt(value) {
  const units = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const teens = ['dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezasseis', 'dezassete', 'dezoito', 'dezanove'];
  const tens = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const hundreds = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const underThousand = number => {
    if (number === 0) return '';
    if (number === 100) return 'cem';
    const parts = [];
    const h = Math.floor(number / 100), rest = number % 100;
    if (h) parts.push(hundreds[h]);
    if (rest >= 10 && rest < 20) parts.push(teens[rest - 10]);
    else {
      const t = Math.floor(rest / 10), u = rest % 10;
      if (t) parts.push(tens[t]);
      if (u) parts.push(units[u]);
    }
    return parts.join(' e ');
  };
  const integerWords = number => {
    if (!Number.isFinite(number) || number < 0 || number > 999999999) return String(number);
    if (number === 0) return 'zero';
    const millions = Math.floor(number / 1000000);
    const thousands = Math.floor((number % 1000000) / 1000);
    const remainder = number % 1000;
    const parts = [];
    if (millions) parts.push(`${millions === 1 ? 'um milhão' : `${underThousand(millions)} milhões`}`);
    if (thousands) parts.push(`${thousands === 1 ? 'mil' : `${underThousand(thousands)} mil`}`);
    if (remainder) parts.push(underThousand(remainder));
    return parts.join(' e ');
  };
  const centsValue = Math.round((Number(value) || 0) * 100);
  const kwanzas = Math.floor(centsValue / 100);
  const cents = centsValue % 100;
  const whole = `${integerWords(kwanzas)} ${kwanzas === 1 ? 'kwanza' : 'kwanzas'}`;
  return cents ? `${whole} e ${integerWords(cents)} ${cents === 1 ? 'cêntimo' : 'cêntimos'}` : whole;
}

function printReceipt(sale) {
  const customer = saleCustomer(sale);
  const location = data.locations.find(item => item.id === sale.locationId);
  const date = new Date(sale.date);
  const dateTime = Number.isNaN(date.getTime()) ? fullDate(sale.date) : `${date.toLocaleDateString('pt-AO')} ${date.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })}`;
  const clientDetails = `${escapeHtml(customer.name)}${customer.nif ? `<br><small>NIF: ${escapeHtml(customer.nif)}</small>` : ''}${customer.address ? `<br><small>${escapeHtml(customer.address)}</small>` : ''}`;
  const taxRate = Number(sale.taxRate ?? data.settings.taxRate ?? 0);
  const taxDescription = Number(sale.tax || 0) > 0
    ? `IVA (${number(taxRate)}%)`
    : `IVA (${number(taxRate)}%)`;
  const taxReason = Number(sale.tax || 0) === 0
    ? '<div class="fiscal-missing"><b>Motivo de não liquidação do IVA:</b> NÃO CONFIGURADO. Indicar o fundamento legal aplicável antes de qualquer emissão fiscal.</div>'
    : '';
  const items = (sale.items || []).map(item => `<tr><td>${escapeHtml(item.name)}<br><small>${number(item.quantity)} × ${money(item.price)}</small></td><td class="right">${money(item.quantity * item.price)}</td></tr>`).join('');
  const win = window.open('', '_blank', 'width=480,height=760');
  if (!win) return;
  win.document.write(`<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pré-visualização ${escapeHtml(sale.reference)}</title><style>
    body{font-family:Arial,sans-serif;padding:24px;color:#222;font-size:13px;max-width:720px;margin:auto}
    .warning{border:2px solid #a33;color:#922;text-align:center;font-weight:bold;padding:10px;margin-bottom:16px}
    .head{text-align:center;border-bottom:1px dashed #999;padding-bottom:13px}.head h2{margin:0 0 6px}
    .meta{line-height:1.55}table{width:100%;border-collapse:collapse;margin:17px 0}td{padding:6px 0;border-bottom:1px solid #eee;vertical-align:top}
    .right{text-align:right;white-space:nowrap}.total{font-size:17px;font-weight:bold;border-top:2px solid #222;padding-top:9px;margin-top:8px}
    .words{margin-top:9px;font-size:12px}.fiscal-missing{margin-top:9px;padding:8px;border:1px solid #b88;background:#fff8e8}
    .foot{text-align:center;color:#666;margin-top:22px;font-size:11px}
    button{margin-top:14px}@media print{button{display:none}body{padding:8mm}.warning{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body>
    <div class="warning">DOCUMENTO NÃO VALIDADO PELA AGT — SEM VALIDADE FISCAL</div>
    <div class="head"><h2>${escapeHtml(data.settings.company || 'Empresa')}</h2>
      <div>NIF: ${escapeHtml(data.settings.nif || 'NÃO CONFIGURADO')}</div>
      <div>${escapeHtml(data.settings.address || 'Morada não configurada')}</div>
      ${data.settings.phone ? `<div>Telefone: ${escapeHtml(data.settings.phone)}</div>` : ''}
      ${data.settings.email ? `<div>${escapeHtml(data.settings.email)}</div>` : ''}
    </div>
    <p class="meta"><b>Pré-visualização de ${escapeHtml(sale.documentType || 'documento')}</b><br>
      <b>Referência interna:</b> ${escapeHtml(sale.reference || '—')}<br>
      <b>Data e hora:</b> ${escapeHtml(dateTime)}<br>
      <b>Local da operação:</b> ${escapeHtml(location?.address || location?.name || 'NÃO CONFIGURADO')}<br>
      <b>Cliente:</b><br>${clientDetails}
    </p>
    <table><tbody>${items}</tbody></table>
    <div>Subtotal <span class="right" style="float:right">${money(sale.subtotal)}</span></div>
    ${sale.discountValue ? `<div>Desconto <span class="right" style="float:right">− ${money(sale.discountValue)}</span></div>` : ''}
    <div>${taxDescription} <span class="right" style="float:right">${money(sale.tax)}</span></div>
    ${taxReason}
    <div class="total">TOTAL <span class="right" style="float:right">${money(sale.total)}</span></div>
    <div class="words"><b>Total por extenso:</b> ${escapeHtml(amountInWordsPt(sale.total))}</div>
    <p>Pagamento: <b>${escapeHtml(sale.payment || '—')}</b><br>
      Estado: <b>${escapeHtml(sale.paymentStatus || 'Pago')}</b>
      ${saleBalanceDue(sale) ? `<br>Saldo por pagar: <b>${money(saleBalanceDue(sale))}</b>${sale.dueDate ? `<br>Vencimento: ${shortDate(sale.dueDate)}` : ''}` : ''}
      ${sale.change ? `<br>Troco: <b>${money(sale.change)}</b>` : ''}
    </p>
    <div class="foot">Documento interno de demonstração/gestão emitido pelo VendaMais. Não substitui factura fiscal emitida por software validado pela AGT.<br>Não contém série fiscal autorizada, assinatura digital nem código hash fiscal.</div>
    <button onclick="window.print()">Imprimir pré-visualização</button>
  </body></html>`);
  win.document.close();
}

function xmlEscape(value = '') { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]); }
function excelColumn(index) { let column = ''; for (let current = index + 1; current; current = Math.floor((current - 1) / 26)) column = String.fromCharCode(65 + (current - 1) % 26) + column; return column; }
function excelDate(value) { const date = value instanceof Date ? value : new Date(value); return Math.round(((date.getTime() - Date.UTC(1899, 11, 30)) / 86400000) * 100000) / 100000; }
function byte16(value) { return Uint8Array.of(value & 255, (value >>> 8) & 255); }
function byte32(value) { return Uint8Array.of(value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255); }
function combineBytes(parts) { const size = parts.reduce((total, part) => total + part.length, 0); const result = new Uint8Array(size); let offset = 0; parts.forEach(part => { result.set(part, offset); offset += part.length; }); return result; }
function crc32(bytes) { let crc = -1; for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0); } return (crc ^ -1) >>> 0; }
function zipStore(entries) {
  const encoder = new TextEncoder(); const local = []; const central = []; let offset = 0;
  entries.forEach(([name, content]) => {
    const nameBytes = encoder.encode(name); const contentBytes = typeof content === 'string' ? encoder.encode(content) : content; const crc = crc32(contentBytes); const flag = 0x0800;
    const localHeader = combineBytes([byte32(0x04034b50), byte16(20), byte16(flag), byte16(0), byte16(0), byte16(0), byte32(crc), byte32(contentBytes.length), byte32(contentBytes.length), byte16(nameBytes.length), byte16(0), nameBytes]);
    local.push(localHeader, contentBytes);
    central.push(combineBytes([byte32(0x02014b50), byte16(20), byte16(20), byte16(flag), byte16(0), byte16(0), byte16(0), byte32(crc), byte32(contentBytes.length), byte32(contentBytes.length), byte16(nameBytes.length), byte16(0), byte16(0), byte16(0), byte16(0), byte32(0), byte32(offset), nameBytes]));
    offset += localHeader.length + contentBytes.length;
  });
  const centralBytes = combineBytes(central); const end = combineBytes([byte32(0x06054b50), byte16(0), byte16(0), byte16(entries.length), byte16(entries.length), byte32(centralBytes.length), byte32(offset), byte16(0)]);
  return combineBytes([...local, centralBytes, end]);
}
function xlsxCell(reference, cell = {}) {
  const value = cell && typeof cell === 'object' && !Array.isArray(cell) ? cell.value : cell; const style = cell && typeof cell === 'object' && !Array.isArray(cell) ? cell.style || 0 : 0; const type = cell && typeof cell === 'object' && !Array.isArray(cell) ? cell.type : '';
  if (type === 'number' || typeof value === 'number') return `<c r="${reference}" s="${style}"><v>${Number.isFinite(Number(value)) ? Number(value) : 0}</v></c>`;
  if (type === 'date') return `<c r="${reference}" s="${style || 4}"><v>${excelDate(value)}</v></c>`;
  if (type === 'formula') return `<c r="${reference}" s="${style}"><f>${xmlEscape(value)}</f></c>`;
  return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value ?? '')}</t></is></c>`;
}
function xlsxSheet(rows, widths = [], freezeRows = 1) {
  const rowCount = Math.max(1, rows.length); const columnCount = Math.max(1, ...rows.map(row => row.length)); const endReference = `${excelColumn(columnCount - 1)}${rowCount}`;
  const columns = widths.length ? `<cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>` : '';
  const data = rows.map((row, rowIndex) => `<row r="${rowIndex + 1}">${row.map((cell, columnIndex) => xlsxCell(`${excelColumn(columnIndex)}${rowIndex + 1}`, cell)).join('')}</row>`).join('');
  const pane = freezeRows ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRows}" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freezeRows + 1}" sqref="A${freezeRows + 1}"/></sheetView></sheetViews>` : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const filter = rowCount > freezeRows ? `<autoFilter ref="A${freezeRows}:${excelColumn(columnCount - 1)}${rowCount}"/>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${columns}<sheetData>${data}</sheetData>${filter}<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`;
}
function xlsxStyles() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00 &quot;Kz&quot;"/></numFmts><fonts count="3"><font><sz val="10"/><color rgb="FF1D2B27"/><name val="Aptos"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font><font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F6B54"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5F3ED"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD2DED9"/></left><right style="thin"><color rgb="FFD2DED9"/></right><top style="thin"><color rgb="FFD2DED9"/></top><bottom style="thin"><color rgb="FFD2DED9"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="14" fontId="0" fillId="0" borderId="1" xfId="0"/><xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0"/><xf numFmtId="164" fontId="1" fillId="3" borderId="1" xfId="0"/><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0"/></cellXfs></styleSheet>`;
}
function createExcelWorkbook(sheets) {
  const sheetXml = sheets.map(sheet => xlsxSheet(sheet.rows, sheet.widths, sheet.freezeRows)); const overrides = sheetXml.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sheet, index) => `<sheet name="${xmlEscape(sheet.name.slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`;
  const relationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>`;
  const rootRelationships = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  const files = [['[Content_Types].xml', contentTypes], ['_rels/.rels', rootRelationships], ['xl/workbook.xml', workbook], ['xl/_rels/workbook.xml.rels', relationships], ['xl/styles.xml', xlsxStyles()], ...sheetXml.map((xml, index) => [`xl/worksheets/sheet${index + 1}.xml`, xml])];
  return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function excelText(value, style = 0) { return { value, style }; }
function excelNumber(value, style = 5) { return { value: Number(value || 0), style, type: 'number' }; }
function excelDateCell(value) { return { value, style: 4, type: 'date' }; }
function reportPeriod(start, end) { return `${start ? shortDate(start) : 'Início'} até ${end ? shortDate(end) : 'Hoje'}`; }
function reportSalesRows(sales) { return sales.map(sale => { const customer = saleCustomer(sale); return [excelDateCell(sale.date), excelText(sale.reference), excelText(sale.documentType || 'Venda'), excelText(locationName(sale.locationId)), excelText(saleOperatorName(sale)), excelText(customer.name), excelText(customer.type), excelText(customer.nif || '—'), excelText(sale.payment), excelText(sale.paymentStatus || 'Pago'), excelNumber(saleBalanceDue(sale), 6), excelNumber(sale.subtotal, 6), excelNumber(sale.discountValue, 6), excelNumber(sale.tax, 6), excelNumber(sale.total, 6)]; }); }
function reportProductRows(sales) { return productPerformance(sales).map(product => [excelText(product.code), excelText(product.name), excelNumber(product.quantity), excelNumber(product.gross, 6), excelNumber(product.net, 6), excelNumber(product.cost, 6), excelNumber(product.margin, 6)]); }
function exportReportExcel() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem exportar relatórios.');
  const start = $('#reportStart').value || monthStart(); const end = $('#reportEnd').value || dateISO(); const locationFilter = $('#reportLocationFilter')?.value || 'all'; if (end < start) return notify('A data final do relatório deve ser igual ou posterior à data inicial.');
  const report = calculateReport(start, end, locationFilter); const payments = paymentMethods(report.sales).map(payment => { const direct = report.sales.filter(sale => sale.payment === payment && sale.payment !== 'Crédito'); const receipts = report.receipts.filter(receipt => receipt.payment === payment); return [excelText(payment), excelNumber(direct.length + receipts.length), excelNumber(roundMoney(sum(direct, sale => sale.amountPaid ?? sale.total) + sum(receipts, receipt => receipt.amount)), 6)]; }).filter(row => row[2].value > 0);
  const summaryRows = [[excelText('Relatório de gestão VendaMais', 1)], [excelText(`Empresa: ${data.settings.company}`, 8)], [excelText(`Período: ${reportPeriod(start, end)}`, 8)], [excelText(`Loja: ${locationFilter === 'all' ? 'Todas as lojas' : locationName(locationFilter)}`, 8)], [excelText(`Gerado em: ${fullDate(new Date().toISOString())}`, 8)], [], [excelText('Resumo financeiro', 3), excelText('Valor', 3)], [excelText('Faturação (com IVA)'), excelNumber(report.revenue, 7)], [excelText('IVA incluído'), excelNumber(report.tax, 6)], [excelText('Vendas líquidas (sem IVA)'), excelNumber(report.netRevenue, 7)], [excelText('Custo dos produtos vendidos'), excelNumber(report.cogs, 6)], [excelText('Resultado bruto'), excelNumber(report.grossProfit, 7)], [excelText('Custos fixos configurados (pro rata)'), excelNumber(report.configuredFixedTotal, 6)], [excelText('Despesas fixas registadas'), excelNumber(report.registeredFixed, 6)], [excelText('Custos fixos totais'), excelNumber(report.fixedTotal, 6)], [excelText('Custos variáveis'), excelNumber(report.variableTotal, 6)], [excelText(report.costIssues ? 'Resultado líquido estimado (POR APURAR: inconsistências financeiras)' : 'Resultado líquido estimado'), report.costIssues ? excelText('POR APURAR') : excelNumber(report.profit, 7)], [excelText('Contas a receber do período'), excelNumber(report.receivable, 7)], [excelText('Contas a pagar (saldo actual)'), excelNumber(report.payable, 7)], [excelText('Vendas concluídas'), excelNumber(report.sales.length)], [], [excelText('Faturação por meio de pagamento', 3), excelText('Nº de vendas', 3), excelText('Total', 3)], ...payments];
  const saleHeaders = ['Data', 'Referência', 'Documento', 'Local', 'Vendedor', 'Cliente', 'Tipo de cliente', 'NIF', 'Pagamento', 'Estado', 'Saldo em dívida', 'Subtotal', 'Desconto', 'IVA', 'Total'].map(label => excelText(label, 3));
  const salesRows = reportSalesRows(report.sales); const saleTotals = [excelText(''), excelText(''), excelText(''), excelText(''), excelText(''), excelText(''), excelText(''), excelText(''), excelText(''), excelText('Total do período', 2), excelNumber(report.receivable, 7), excelNumber(sum(report.sales, sale => sale.subtotal), 7), excelNumber(sum(report.sales, sale => sale.discountValue), 7), excelNumber(report.tax, 7), excelNumber(report.revenue, 7)];
  const productHeaders = ['Código', 'Produto', 'Quantidade vendida', 'Vendas brutas', 'Vendas líquidas s/ IVA', 'Custo vendido', 'Margem bruta'].map(label => excelText(label, 3));
  const stockHeaders = ['Código', 'Produto', 'Categoria', 'Unidade', 'Preço de venda', 'Custo', 'Stock total', 'Stock mínimo', 'Estado'].map(label => excelText(label, 3));
  const stockRows = [...data.products].sort((a, b) => a.name.localeCompare(b.name)).map(product => [excelText(product.code), excelText(product.name), excelText(product.category), excelText(product.unit || 'un.'), excelNumber(product.price, 6), excelNumber(product.cost, 6), excelNumber(totalStock(product)), excelNumber(product.minStock), excelText(totalStock(product) <= 0 ? 'Sem stock' : totalStock(product) <= product.minStock ? 'Repor' : 'Disponível')]);
  const locationStockHeaders = ['Local', 'Tipo', 'Código', 'Produto', 'Categoria', 'Unidade', 'Stock no local', 'Stock mínimo', 'Estado'].map(label => excelText(label, 3));
  const locationStockRows = data.locations.flatMap(location => [...data.products].sort((a, b) => a.name.localeCompare(b.name)).map(product => { const localStock = stockAt(product, location.id); return [excelText(location.name), excelText(location.type), excelText(product.code), excelText(product.name), excelText(product.category), excelText(product.unit || 'un.'), excelNumber(localStock), excelNumber(product.minStock), excelText(localStock <= 0 ? 'Sem stock' : localStock <= product.minStock ? 'Repor' : 'Disponível')]; }));
  const customerHeaders = ['Nome', 'Tipo', 'NIF', 'Telefone', 'E-mail', 'Morada', 'Limite de crédito'].map(label => excelText(label, 3));
  const customerRows = [...data.customers].sort((a, b) => a.name.localeCompare(b.name)).map(customer => [excelText(customer.name), excelText(customer.type), excelText(customer.nif || '—'), excelText(customer.phone || '—'), excelText(customer.email || '—'), excelText(customer.address || '—'), excelNumber(customer.creditLimit, 6)]);
  const supplierHeaders = ['Fornecedor', 'NIF', 'Telefone', 'E-mail', 'Morada'].map(label => excelText(label, 3));
  const supplierRows = [...data.suppliers].sort((a, b) => a.name.localeCompare(b.name)).map(supplier => [excelText(supplier.name), excelText(supplier.nif || '—'), excelText(supplier.phone || '—'), excelText(supplier.email || '—'), excelText(supplier.address || '—')]);
  const expenseHeaders = ['Data considerada', 'Descrição', 'Categoria', 'Tipo de custo', 'Periodicidade', 'Loja', 'Pagamento', 'Valor', 'Saldo pendente', 'Estado', 'Observação'].map(label => excelText(label, 3));
  const expenseRows = report.expenses.map(item => [excelDateCell(item.occurrenceDate), excelText(item.description), excelText(item.category), excelText(item.costType || 'Variável'), excelText(item.recurrence || 'Única'), excelText(locationName(item.locationId)), excelText(item.payment), excelNumber(item.amount, 6), excelNumber(item.balanceDue, 6), excelText(item.paymentStatus || 'Pago'), excelText(item.note || '—')]);
  const storeRows = report.stores.map(location => { const local = calculateReport(start, end, location.id); return [excelText(location.name), excelNumber(local.revenue, 6), excelNumber(local.netRevenue, 6), excelNumber(local.cogs, 6), excelNumber(local.fixedTotal, 6), excelNumber(local.variableTotal, 6), excelNumber(local.profit, 6), excelNumber(local.sales.length)]; });
  const sellerData = sellerRollup(report.sales); const sellerRows = sellerData.summary.map(row => [excelText(row.seller), excelNumber(row.count), excelNumber(row.total, 6), excelNumber(row.average, 6), excelNumber(row.receivable, 6)]); const sellerDailyRows = sellerData.daily.map(row => [excelDateCell(row.date), excelText(row.seller), excelNumber(row.count), excelNumber(row.total, 6), excelNumber(row.average, 6)]); const sellerMonthlyRows = sellerData.monthly.map(row => [excelText(shortMonth(row.month)), excelText(row.seller), excelNumber(row.count), excelNumber(row.total, 6), excelNumber(row.average, 6)]); const fixedRows = report.configuredFixed.map(row => [excelText(row.location.name), excelText(row.label), excelNumber(row.monthly, 6), excelNumber(row.allocated, 6)]);
  const file = createExcelWorkbook([{ name: 'Resumo', rows: summaryRows, widths: [42, 20, 18], freezeRows: 7 }, { name: 'Vendas', rows: [saleHeaders, ...salesRows, saleTotals], widths: [14, 14, 18, 24, 24, 25, 15, 18, 16, 14, 16, 15, 15, 15, 16] }, { name: 'Artigos vendidos', rows: [productHeaders, ...reportProductRows(report.sales)], widths: [16, 32, 18, 18, 22, 18, 18] }, { name: 'Stock actual', rows: [stockHeaders, ...stockRows], widths: [16, 32, 18, 12, 18, 16, 14, 14, 16] }, { name: 'Stock por local', rows: [locationStockHeaders, ...locationStockRows], widths: [24, 14, 16, 32, 18, 12, 16, 14, 16] }, { name: 'Clientes', rows: [customerHeaders, ...customerRows], widths: [28, 14, 18, 18, 28, 32, 18] }, { name: 'Fornecedores', rows: [supplierHeaders, ...supplierRows], widths: [30, 18, 18, 28, 32] }, { name: 'Despesas', rows: [expenseHeaders, ...expenseRows], widths: [16, 32, 22, 18, 18, 24, 18, 16, 18, 16, 32] }, { name: 'Lojas', rows: [['Loja', 'Faturação c/ IVA', 'Vendas s/ IVA', 'Custo produtos', 'Custos fixos', 'Custos variáveis', 'Resultado estimado', 'Nº vendas'].map(label => excelText(label, 3)), ...storeRows], widths: [24, 18, 18, 18, 18, 18, 20, 14] }, { name: 'Custos fixos', rows: [['Loja', 'Tipo de custo', 'Valor mensal', 'No período'].map(label => excelText(label, 3)), ...fixedRows], widths: [24, 22, 18, 18] }, { name: 'Vendedores', rows: [['Vendedor', 'Nº vendas', 'Faturação', 'Média por venda', 'Por receber'].map(label => excelText(label, 3)), ...sellerRows], widths: [28, 14, 18, 20, 18] }, { name: 'Vendas diárias', rows: [['Data', 'Vendedor', 'Nº vendas', 'Faturação', 'Média'].map(label => excelText(label, 3)), ...sellerDailyRows], widths: [16, 28, 14, 18, 18] }, { name: 'Vendas mensais', rows: [['Mês', 'Vendedor', 'Nº vendas', 'Faturação', 'Média'].map(label => excelText(label, 3)), ...sellerMonthlyRows], widths: [18, 28, 14, 18, 18] }]);
  download(`relatorio-vendamais-${start}-${end}.xlsx`, file); notify('Relatório Excel preparado com 13 folhas organizadas.');
}
function exportDocuments() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem exportar documentos.');
  const headers = ['Data', 'Referência', 'Tipo', 'Cliente', 'NIF', 'Pagamento', 'Total', 'Estado', 'Operador'].map(label => excelText(label, 3)); const rows = [...data.sales].sort((a, b) => new Date(b.date) - new Date(a.date)).map(sale => { const customer = saleCustomer(sale); return [excelDateCell(sale.date), excelText(sale.reference), excelText(sale.documentType || 'Documento'), excelText(customer.name), excelText(customer.nif || '—'), excelText(sale.payment), excelNumber(sale.total, 6), excelText(sale.status), excelText(saleOperatorName(sale))]; });
  download(`documentos-vendamais-${dateISO()}.xlsx`, createExcelWorkbook([{ name: 'Documentos', rows: [headers, ...rows], widths: [14, 15, 20, 28, 18, 16, 16, 16, 22] }])); notify('Documentos exportados em formato Excel.');
}
function download(filename, blob) { const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function backupPayload(source = data) {
  const copy = JSON.parse(JSON.stringify(source));
  copy.users = (copy.users || []).map(({ pin, ...user }) => ({ ...user, pinMustChange: true }));
  copy.backupInfo = { format: 'VendaMais Backup', version: 1, createdAt: new Date().toISOString(), pinPolicy: 'PINs não incluídos; cada utilizador deverá definir um novo PIN.' };
  return copy;
}
const AUTO_BACKUP_DB = 'vendamais_auto_backups_v1';
const AUTO_BACKUP_STORE = 'daily_snapshots';
const AUTO_BACKUP_RETENTION_DAYS = 7;
let autoBackupPromise = null;
function openAutoBackupDb() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('Este navegador não suporta cópias automáticas locais.'));
  if (autoBackupPromise) return autoBackupPromise;
  autoBackupPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(AUTO_BACKUP_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(AUTO_BACKUP_STORE)) db.createObjectStore(AUTO_BACKUP_STORE, { keyPath: 'day' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { autoBackupPromise = null; reject(request.error || new Error('Não foi possível abrir o arquivo de cópias.')); };
  });
  return autoBackupPromise;
}
function autoBackupTransaction(mode, operation) {
  return openAutoBackupDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(AUTO_BACKUP_STORE, mode);
    const store = tx.objectStore(AUTO_BACKUP_STORE);
    let result;
    try { result = operation(store); } catch (error) { reject(error); return; }
    tx.oncomplete = () => resolve(result?.result ?? result);
    tx.onerror = () => reject(tx.error || new Error('Falha ao aceder às cópias automáticas.'));
    tx.onabort = () => reject(tx.error || new Error('Operação de cópia cancelada.'));
  }));
}
function automaticBackupIntegritySource(record) {
  return JSON.stringify({
    day: record.day,
    createdAt: record.createdAt,
    company: record.company,
    productCount: Number(record.productCount || 0),
    saleCount: Number(record.saleCount || 0),
    payload: record.payload
  });
}
async function calculateAutomaticBackupChecksum(record) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder === 'undefined') throw new Error('Este navegador não disponibiliza SHA-256. Abra o VendaMais numa ligação segura (HTTPS) para verificar as cópias.');
  const bytes = new TextEncoder().encode(automaticBackupIntegritySource(record));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return `sha256:${Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')}`;
}
async function calculateBackupPayloadChecksum(payload) {
  if (!globalThis.crypto?.subtle || typeof TextEncoder === 'undefined') throw new Error('Este navegador não disponibiliza SHA-256. Abra o VendaMais numa ligação segura (HTTPS) para verificar as cópias.');
  const copy = JSON.parse(JSON.stringify(payload));
  if (copy.backupInfo) delete copy.backupInfo.integrity;
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(copy)));
  return `sha256:${Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')}`;
}
async function verifyImportedBackupIntegrity(payload) {
  const integrity = payload?.backupInfo?.integrity;
  if (!integrity) return { status: 'legacy', verified: false, message: 'Ficheiro antigo sem checksum. A estrutura será validada, mas não é possível confirmar criptograficamente se foi alterado.' };
  if (integrity.algorithm !== 'SHA-256' || integrity.scope !== 'payload-json' || !/^sha256:[a-f0-9]{64}$/i.test(integrity.checksum || '')) return { status: 'invalid', verified: false, message: 'O marcador de integridade do ficheiro é inválido ou não é suportado.' };
  const actual = await calculateBackupPayloadChecksum(payload);
  if (actual !== integrity.checksum.toLowerCase()) return { status: 'corrupt', verified: false, message: 'O checksum SHA-256 do ficheiro não corresponde. O restauro foi bloqueado.' };
  return { status: 'valid', verified: true, message: 'Checksum SHA-256 do ficheiro confirmado.' };
}
async function verifyAutomaticBackupIntegrity(record) {
  if (!record || !record.payload) throw new Error('A cópia não contém dados para verificar.');
  if (!record.integrity?.algorithm || !record.integrity?.checksum) return { status: 'legacy', verified: false, message: 'Cópia antiga: não possui checksum SHA-256. A estrutura ainda será validada, mas não é possível confirmar se foi alterada.' };
  if (record.integrity.algorithm !== 'SHA-256' || !/^sha256:[a-f0-9]{64}$/i.test(record.integrity.checksum)) return { status: 'invalid', verified: false, message: 'Os dados de integridade da cópia estão inválidos.' };
  const actual = await calculateAutomaticBackupChecksum(record);
  if (actual !== record.integrity.checksum.toLowerCase()) return { status: 'corrupt', verified: false, message: 'A verificação SHA-256 falhou. A cópia pode estar corrompida ou ter sido modificada. A recuperação foi bloqueada.' };
  return { status: 'valid', verified: true, message: 'Integridade confirmada: checksum SHA-256 válido.' };
}
async function scheduleAutomaticBackup() {
  if (scheduleAutomaticBackup.running) return;
  scheduleAutomaticBackup.running = true;
  try {
    const day = dateISO();
    const existing = await autoBackupTransaction('readonly', store => store.get(day));
    if (existing) return;
    const payload = backupPayload(data);
    const record = { day, createdAt: new Date().toISOString(), company: String(data.settings?.company || 'Empresa'), productCount: (data.products || []).length, saleCount: (data.sales || []).length, payload };
    const checksum = await calculateAutomaticBackupChecksum(record);
    record.integrity = { algorithm: 'SHA-256', checksum, createdAt: new Date().toISOString() };
    await autoBackupTransaction('readwrite', store => store.put(record));
    const all = await autoBackupTransaction('readonly', store => store.getAll());
    const keep = new Set((all || []).sort((a, b) => b.day.localeCompare(a.day)).slice(0, AUTO_BACKUP_RETENTION_DAYS).map(item => item.day));
    for (const item of all || []) if (!keep.has(item.day)) await autoBackupTransaction('readwrite', store => store.delete(item.day));
  } catch (error) {
    console.warn('VendaMais: cópia automática local não concluída.', error);
  } finally { scheduleAutomaticBackup.running = false; }
}
const BACKUP_AUDIT_KEY = 'vendamais_backup_recovery_audit_v1';
const BACKUP_AUDIT_LIMIT = 200;
function readBackupAudit() {
  try {
    const rows = JSON.parse(localStorage.getItem(BACKUP_AUDIT_KEY) || '[]');
    return Array.isArray(rows) ? rows.filter(row => row && typeof row === 'object').slice(0, BACKUP_AUDIT_LIMIT) : [];
  } catch { return []; }
}
function recordBackupAudit(action, outcome, backupId, detail = '', actorOverride = null) {
  try {
    const rows = readBackupAudit();
    const auditId = uid('backup-audit');
    const auditAt = new Date().toISOString();
    rows.unshift({
      id: auditId, at: auditAt,
      company: String(data?.settings?.company || 'Empresa sem nome').slice(0, 120),
      actor: String(actorOverride?.name || currentUser?.name || currentUser?.fullName || currentUser?.email || 'Utilizador não identificado').slice(0, 120),
      actorRole: String(actorOverride?.role || currentUser?.role || 'Sem sessão').slice(0, 40),
      actorId: String(actorOverride?.id || currentUser?.id || '').slice(0, 100),
      action: String(action || 'Operação').slice(0, 60),
      outcome: ['success', 'failure', 'cancelled', 'started'].includes(outcome) ? outcome : 'success',
      backupId: String(backupId || '').slice(0, 100), detail: String(detail || '').slice(0, 500)
    });
    localStorage.setItem(BACKUP_AUDIT_KEY, JSON.stringify(rows.slice(0, BACKUP_AUDIT_LIMIT)));
    const cloud = window.VendaMaisCloud;
    if (typeof cloud?.recordBackupAuditEvent === 'function' && (actorOverride?.role || currentUser?.role) === 'Administrador') {
      cloud.recordBackupAuditEvent({ eventId: auditId, occurredAt: auditAt, action: String(action || 'Operação').slice(0, 60), outcome: ['success', 'failure', 'cancelled', 'started'].includes(outcome) ? outcome : 'success', backupId: String(backupId || '').slice(0, 100), detail: String(detail || '').slice(0, 500) })
        .catch(error => console.warn('VendaMais: evento guardado localmente, mas não foi enviado para a auditoria central.', error));
    }
    return true;
  } catch { return false; }
}
function backupAuditHistoryModal() {
  if (!isAdministrator()) return notify('Apenas administradores podem consultar o histórico de recuperação.');
  const rows = readBackupAudit();
  const labels = { success: 'Concluído', failure: 'Falhou', cancelled: 'Cancelado', started: 'Iniciado' };
  const list = rows.length ? rows.map(row => {
    const at = new Date(row.at);
    const when = Number.isNaN(at.getTime()) ? 'Data desconhecida' : new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }).format(at);
    const status = labels[row.outcome] || row.outcome;
    return `<div class="audit-row"><div><b>${escapeHtml(row.action)} · ${escapeHtml(status)}</b><span>${escapeHtml(when)} · ${escapeHtml(row.actor)} (${escapeHtml(row.actorRole)})</span><span>${escapeHtml(row.company)} · Cópia: ${escapeHtml(row.backupId || '—')}</span>${row.detail ? `<small>${escapeHtml(row.detail)}</small>` : ''}</div></div>`;
  }).join('') : '<div class="empty-state">Ainda não existem operações de cópia ou recuperação registadas neste navegador.</div>';
  openModal(`${modalHeader('Histórico de cópias e recuperação', 'Histórico local e, quando configurado, registos centrais da empresa.')}<div class="audit-list" id="backupAuditHistoryList">${list}</div><p class="modal-note" id="backupAuditCentralStatus">O histórico local fica neste navegador. Os novos eventos são enviados para o Supabase quando existe sessão online e a migração da Etapa 12 está instalada.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button></div>`);
  const cloud = window.VendaMaisCloud;
  if (cloud?.connected?.()) cloud.auditEvents().then(events => {
    const central = (events || []).filter(row => row.entity_type === 'backup_recovery').slice(0, 200);
    const status = $('#backupAuditCentralStatus');
    if (status) status.textContent = `${central.length} eventos centrais encontrados. O histórico local deste navegador continua preservado.`;
    const target = $('#backupAuditHistoryList');
    if (!target || !central.length) return;
    const labels = { success: 'Concluído', failure: 'Falhou', cancelled: 'Cancelado', started: 'Iniciado' };
    const centralHtml = central.map(row => {
      const at = row.created_at ? new Date(row.created_at) : null;
      const when = at && !Number.isNaN(at.getTime()) ? new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }).format(at) : 'Data desconhecida';
      const event = row.event_data || {};
      return `<div class="audit-row"><div><b>${escapeHtml(row.action || 'Operação')} · ${escapeHtml(labels[event.outcome] || event.outcome || 'Registado')}</b><span>${escapeHtml(when)} · Registo central · ${escapeHtml(String(row.actor_id || 'Utilizador'))}</span><span>Cópia: ${escapeHtml(event.backup_id || row.entity_id || '—')}</span>${row.detail ? `<small>${escapeHtml(row.detail)}</small>` : ''}</div></div>`;
    }).join('');
    target.innerHTML = `${centralHtml}${target.innerHTML}`;
  }).catch(error => { const status = $('#backupAuditCentralStatus'); if (status) status.textContent = `Não foi possível consultar os registos centrais: ${error.message || 'erro de comunicação'}. O histórico local permanece disponível.`; });
}

async function automaticBackupModal() {
  if (!isAdministrator()) return notify('Apenas administradores podem consultar cópias de segurança.');
  try {
    const rows = await autoBackupTransaction('readonly', store => store.getAll()) || [];
    rows.sort((a, b) => b.day.localeCompare(a.day));
    const list = rows.length ? rows.map(item => `<div class="audit-row"><div><b>${escapeHtml(item.day)} · ${escapeHtml(item.company || 'Empresa')}</b><span>${Number(item.productCount || 0)} produtos · ${Number(item.saleCount || 0)} vendas</span></div><div class="backup-row-actions"><button class="btn secondary" type="button" data-preview-auto-backup="${escapeHtml(item.day)}">Ver / recuperar</button><button class="btn secondary" type="button" data-download-auto-backup="${escapeHtml(item.day)}">Descarregar</button></div></div>`).join('') : '<div class="empty-state">Ainda não existe uma cópia automática. Será criada depois de uma gravação bem-sucedida.</div>';
    openModal(`${modalHeader('Cópias automáticas neste dispositivo', 'Escolha uma cópia para consultar ou recuperar. O restauro só acontece após análise e confirmação.')}<div class="audit-list">${list}</div><p class="modal-note">Estas cópias ficam neste navegador. Não substituem uma cópia exportada para outro dispositivo ou armazenamento externo. O navegador tem de estar aberto para criar a cópia diária.</p><div class="modal-footer"><button class="btn secondary" type="button" data-backup-audit-history>Histórico de operações</button><button class="btn primary" type="button" data-close-modal>Fechar</button></div>`);
  } catch (error) { notify(error.message || 'Não foi possível consultar as cópias automáticas.'); }
}
async function previewAutomaticBackup(day) {
  if (!isAdministrator()) return notify('Apenas administradores podem recuperar cópias de segurança.');
  try {
    const record = await autoBackupTransaction('readonly', store => store.get(day));
    if (!record?.payload) return notify('Esta cópia já não está disponível.');
    const integrity = await verifyAutomaticBackupIntegrity(record);
    if (integrity.status === 'corrupt' || integrity.status === 'invalid') throw new Error(integrity.message);
    validateBackupPayload(record.payload);
    const candidate = record.payload;
    const warnings = assessBackupRestore(candidate, data);
    if (integrity.status === 'legacy') warnings.unshift(integrity.message);
    const created = record.createdAt ? new Date(record.createdAt) : new Date(`${day}T00:00:00`);
    const createdLabel = Number.isNaN(created.getTime()) ? day : new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }).format(created);
    const sections = ['products', 'sales', 'purchases', 'customers', 'suppliers', 'movements', 'expenses', 'receipts', 'journalEntries', 'cashSessions', 'employees', 'assets', 'contracts'];
    const sectionSummary = sections.filter(key => Array.isArray(candidate[key]) && candidate[key].length).map(key => `${candidate[key].length} ${key}`).join(' · ') || 'Sem registos nas secções resumidas';
    const integrityMarkup = integrity.verified
      ? `<div class="backup-restore-ok"><b>Integridade confirmada</b><p>${escapeHtml(integrity.message)}</p></div>`
      : `<div class="backup-restore-warning"><b>Verificação limitada</b><p>${escapeHtml(integrity.message)}</p></div>`;
    const warningMarkup = warnings.length
      ? `<div class="backup-restore-warning"><b>Atenção: diferenças detectadas</b><p>${warnings.map(escapeHtml).join('<br>')}</p></div>`
      : '<div class="backup-restore-ok">A validação estrutural passou e não foram detectados alertas de volume.</div>';
    recordBackupAudit('Análise de cópia automática', 'success', day, integrity.message);
    openModal(`${modalHeader('Análise da cópia automática', 'Esta análise não altera os dados actuais.')}<div class="audit-list"><div class="audit-row"><div><b>Data da cópia</b><span>${escapeHtml(createdLabel)}</span></div></div><div class="audit-row"><div><b>Empresa</b><span>${escapeHtml(candidate.settings?.company || record.company || 'Empresa')}</span></div></div><div class="audit-row"><div><b>Conteúdo</b><span>${Number(candidate.products?.length || 0)} produtos · ${Number(candidate.sales?.length || 0)} vendas · ${Number(candidate.purchases?.length || 0)} compras</span><span>${escapeHtml(sectionSummary)}</span></div></div></div>${integrityMarkup}${warningMarkup}<p class="modal-note">Ao recuperar, os dados actuais serão substituídos pelos dados desta cópia. O VendaMais tentará descarregar primeiro uma cópia de segurança do estado actual. PINs não estão incluídos nas cópias.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="button" data-restore-auto-backup-confirm="${escapeHtml(day)}">Confirmar recuperação</button></div>`);
  } catch (error) {
    recordBackupAudit('Análise de cópia automática', 'failure', day, error.message || 'Falha na análise');
    notify(error.message || 'Não foi possível analisar esta cópia automática.');
  }
}
async function restoreAutomaticBackup(day) {
  if (!isAdministrator()) return notify('Apenas administradores podem recuperar cópias de segurança.');
  let recoveryActor = currentUser ? { id: currentUser.id, name: currentUser.name || currentUser.fullName || currentUser.email, role: currentUser.role } : null;
  try {
    const record = await autoBackupTransaction('readonly', store => store.get(day));
    if (!record?.payload) return notify('Esta cópia já não está disponível. Actualize a lista e tente novamente.');
    const integrity = await verifyAutomaticBackupIntegrity(record);
    if (integrity.status === 'corrupt' || integrity.status === 'invalid') throw new Error(integrity.message);
    const candidate = record.payload;
    validateBackupPayload(candidate);
    const warnings = assessBackupRestore(candidate, data);
    if (integrity.status === 'legacy') warnings.unshift(integrity.message);
    const company = String(candidate.settings?.company || record.company || 'Empresa sem nome');
    const warningText = warnings.length ? `\n\nATENÇÃO — foram encontrados estes riscos:\n• ${warnings.join('\n• ')}` : '';
    if (!confirm(`Vai recuperar a cópia de ${day} da empresa “${company}”. Os dados actuais serão substituídos.${warningText}\n\nConfirma que pretende continuar?`)) { recordBackupAudit('Recuperação de cópia automática', 'cancelled', day, 'Operação cancelada na confirmação inicial.'); return; }
    if (warnings.length && !confirm('CONFIRMAÇÃO ADICIONAL: compreendeu os avisos e aceita substituir os dados actuais?')) { recordBackupAudit('Recuperação de cópia automática', 'cancelled', day, 'Operação cancelada na confirmação adicional.'); return; }
    recoveryActor = currentUser ? { id: currentUser.id, name: currentUser.name || currentUser.fullName || currentUser.email, role: currentUser.role } : recoveryActor;
    recordBackupAudit('Recuperação de cópia automática', 'started', day, 'Validação concluída; recuperação autorizada pelo administrador.', recoveryActor);
    const currentBackup = backupPayload(data);
    download(`vendamais-antes-restauro-${dateISO()}.json`, new Blob([JSON.stringify(currentBackup, null, 2)], { type: 'application/json' }));
    const previousData = data;
    const restored = normaliseData(candidate);
    if (!restored.users.some(user => user.role === 'Administrador' && user.active)) throw new Error('A cópia não tem administrador activo.');
    data = restored;
    if (!saveData()) {
      data = previousData;
      try { localStorage.setItem(STORE, JSON.stringify(previousData)); } catch { /* preservar o estado anterior em memória */ }
      renderAll();
      throw new Error('Não foi possível guardar os dados recuperados. Os dados anteriores foram mantidos em memória; liberte espaço e tente novamente.');
    }
    currentUser = getSessionUser();
    if (!currentUser) { localStorage.removeItem(USER_SESSION); sessionLocked = true; pinChangeRequired = false; }
    else { sessionLocked = false; pinChangeRequired = Boolean(currentUser.pinMustChange); }
    cart = [];
    $('#companyName').textContent = data.settings.company;
    renderAccountButton(); applyRoleInterface(); renderAll(); closeModal();
    if (currentUser && pinChangeRequired) changePinModal(currentUser, true);
    audit('Cópia automática recuperada', `Cópia de ${day} · ${data.products.length} produtos · ${data.sales.length} vendas`, { entityType: 'security' });
    recordBackupAudit('Recuperação de cópia automática', 'success', day, `${data.products.length} produtos · ${data.sales.length} vendas`, recoveryActor);
    saveData();
    notify('Cópia automática recuperada. A cópia anterior também foi preparada para descarregar.');
  } catch (error) {
    recordBackupAudit('Recuperação de cópia automática', 'failure', day, error.message || 'Falha na recuperação', recoveryActor);
    notify(error.message || 'Não foi possível recuperar a cópia automática.');
  }
}
async function downloadAutomaticBackup(day) {
  try {
    const record = await autoBackupTransaction('readonly', store => store.get(day));
    if (!record?.payload) return notify('Esta cópia já não está disponível.');
    const integrity = await verifyAutomaticBackupIntegrity(record);
    if (integrity.status === 'corrupt' || integrity.status === 'invalid') throw new Error(integrity.message);
    const exportPayload = JSON.parse(JSON.stringify(record.payload));
    if (integrity.verified) {
      const payloadChecksum = await calculateBackupPayloadChecksum(exportPayload);
      exportPayload.backupInfo = { ...(exportPayload.backupInfo || {}), integrity: { algorithm: 'SHA-256', checksum: payloadChecksum, scope: 'payload-json' } };
    }
    download(`vendamais-copia-automatica-${day}.json`, new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' }));
    recordBackupAudit('Descarga de cópia automática', 'success', day, integrity.verified ? 'Checksum SHA-256 confirmado.' : 'Cópia antiga sem confirmação criptográfica.');
    notify(integrity.verified ? `Cópia de ${day} verificada e preparada para descarregar.` : `Cópia antiga de ${day} descarregada sem confirmação criptográfica.`);
  } catch (error) { recordBackupAudit('Descarga de cópia automática', 'failure', day, error.message || 'Falha na descarga'); notify(error.message || 'Não foi possível descarregar a cópia.'); }
}

function backup() {
  if (!isAdministrator()) return notify('Apenas administradores podem guardar cópias completas.');
  const payload = backupPayload();
  download(`vendamais-copia-${dateISO()}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  audit('Cópia de segurança exportada', `${data.products.length} produtos, ${data.sales.length} vendas e ${data.purchases.length} compras`, { entityType: 'security' });
  saveData();
  notify('Cópia preparada. Os PINs foram excluídos por segurança. Guarde o ficheiro fora deste computador.');
}
function validateBackupPayload(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) throw new Error('Formato inválido.');
  if (!candidate.settings || typeof candidate.settings !== 'object' || Array.isArray(candidate.settings)) throw new Error('Os dados da empresa estão em falta.');
  const requiredCollections = ['products', 'users', 'locations', 'sales', 'purchases', 'customers', 'suppliers', 'movements'];
  for (const key of requiredCollections) if (!Array.isArray(candidate[key])) throw new Error(`A secção obrigatória “${key}” está em falta ou danificada. Escolha uma cópia completa do VendaMais.`);
  if (!candidate.users.some(user => user && user.role === 'Administrador' && user.active !== false)) throw new Error('A cópia não contém um administrador activo.');
  if (candidate.backupInfo && (candidate.backupInfo.format !== 'VendaMais Backup' || Number(candidate.backupInfo.version) !== 1)) throw new Error('O formato ou a versão desta cópia não é reconhecido pelo VendaMais.');
  if (Number(candidate.meta?.schemaVersion || 0) > STORAGE_VERSION) throw new Error('Esta cópia foi criada por uma versão mais recente do VendaMais. Actualize o sistema antes de restaurar.');
  const identityCollections = ['products', 'users', 'locations', 'sales', 'purchases', 'customers', 'suppliers', 'movements', 'receipts', 'expenses', 'journalEntries'];
  for (const key of identityCollections) {
    if (!Array.isArray(candidate[key])) continue;
    const ids = candidate[key].map(item => item?.id).filter(Boolean).map(String);
    if (new Set(ids).size !== ids.length) throw new Error(`Foram encontrados identificadores repetidos na secção “${key}”. A cópia não será restaurada.`);
  }
  const optionalCollections = ['employees', 'attendance', 'salaryPayments', 'assets', 'assetMaintenance', 'inventoryCounts', 'purchaseOrders', 'deliveries', 'contracts', 'receipts', 'supplierPayments', 'expensePayments', 'cashSessions', 'cashMovements', 'cashMovementRequests', 'treasuryMovements', 'treasuryReconciliations', 'treasuryStatementLines', 'returns', 'auditLog', 'transfers', 'expenses', 'journalEntries', 'restaurantTables', 'restaurantOrders'];
  for (const key of optionalCollections) if (candidate[key] !== undefined && !Array.isArray(candidate[key])) throw new Error(`A secção ${key} está danificada.`);
  if (candidate.treasuryOpeningBalances !== undefined && (candidate.treasuryOpeningBalances === null || typeof candidate.treasuryOpeningBalances !== 'object' || Array.isArray(candidate.treasuryOpeningBalances))) throw new Error('A secção dos saldos iniciais da tesouraria está danificada.');
  return true;
}
function assessBackupRestore(candidate, current = data) {
  const warnings = [];
  const labels = { products: 'produtos', sales: 'vendas', purchases: 'compras', customers: 'clientes', suppliers: 'fornecedores' };
  for (const [key, label] of Object.entries(labels)) {
    const oldCount = Array.isArray(current[key]) ? current[key].length : 0;
    const newCount = Array.isArray(candidate[key]) ? candidate[key].length : 0;
    if (oldCount > 0 && newCount === 0) warnings.push(`A cópia não contém ${label}, mas o sistema actual tem ${oldCount}.`);
    else if (oldCount >= 10 && newCount < oldCount * 0.5) warnings.push(`A cópia tem menos de metade dos ${label} actuais (${newCount} contra ${oldCount}).`);
  }
  const currentCompany = String(current.settings?.company || '').trim();
  const backupCompany = String(candidate.settings?.company || '').trim();
  if (currentCompany && backupCompany && currentCompany.toLocaleLowerCase() !== backupCompany.toLocaleLowerCase()) warnings.push(`A empresa da cópia (“${backupCompany}”) é diferente da empresa actual (“${currentCompany}”).`);
  return warnings;
}
function restore(file) {
  if (!isAdministrator()) return notify('Apenas administradores podem restaurar cópias.');
  if (!file) return;
  if (file.size > 25 * 1024 * 1024) { notify('O ficheiro excede o limite de 25 MB.'); return; }
  if (file.size === 0) { notify('O ficheiro está vazio. Escolha uma cópia válida.'); return; }
  const restoreActor = currentUser ? { id: currentUser.id, name: currentUser.name || currentUser.fullName || currentUser.email, role: currentUser.role } : null;
  const restoreFileName = String(file.name || 'ficheiro-importado').slice(0, 120);
  const reader = new FileReader();
  reader.onload = async event => {
    try {
      const candidate = JSON.parse(event.target.result);
      const integrity = await verifyImportedBackupIntegrity(candidate);
      if (integrity.status === 'corrupt' || integrity.status === 'invalid') throw new Error(integrity.message);
      validateBackupPayload(candidate);
      const productCount = candidate.products.length;
      const saleCount = candidate.sales.length;
      const company = String(candidate.settings.company || 'Empresa sem nome');
      const warnings = assessBackupRestore(candidate, data);
      if (integrity.status === 'legacy') warnings.unshift(integrity.message);
      const warningText = warnings.length ? `\n\nATENÇÃO — foram encontrados estes riscos:\n• ${warnings.join('\n• ')}\n\nSó continue se tiver a certeza de que esta é a cópia correcta.` : '';
      if (!confirm(`Vai substituir os dados actuais pela cópia da empresa “${company}” (${productCount} produtos e ${saleCount} vendas).${warningText}\n\nAntes da substituição, o VendaMais vai descarregar uma cópia dos dados actuais. Confirma que pretende continuar?`)) { recordBackupAudit('Restauro de ficheiro', 'cancelled', restoreFileName, 'Operação cancelada na confirmação inicial.', restoreActor); return; }
      if (warnings.length && !confirm('CONFIRMAÇÃO ADICIONAL: compreendeu os avisos? A restauração substitui os dados actuais e pode fazer desaparecer registos que não existam nesta cópia. Pretende mesmo continuar?')) { recordBackupAudit('Restauro de ficheiro', 'cancelled', restoreFileName, 'Operação cancelada na confirmação adicional.', restoreActor); return; }
      recordBackupAudit('Restauro de ficheiro', 'started', restoreFileName, `Empresa da cópia: ${company}.`, restoreActor);
      const currentBackup = backupPayload(data);
      download(`vendamais-antes-restauro-${dateISO()}.json`, new Blob([JSON.stringify(currentBackup, null, 2)], { type: 'application/json' }));
      const previousData = data;
      const restored = normaliseData(candidate);
      if (!restored.users.some(user => user.role === 'Administrador' && user.active)) throw new Error('A cópia não tem administrador activo.');
      data = restored;
      if (!saveData()) {
        data = previousData;
        try { localStorage.setItem(STORE, JSON.stringify(previousData)); } catch { /* armazenamento indisponível: manter a cópia anterior em memória */ }
        renderAll();
        throw new Error('Não foi possível guardar os dados restaurados neste navegador. Os dados anteriores foram mantidos na memória; liberte espaço e tente novamente.');
      }
      currentUser = getSessionUser();
      if (!currentUser) { localStorage.removeItem(USER_SESSION); sessionLocked = true; pinChangeRequired = false; }
      else { sessionLocked = false; pinChangeRequired = Boolean(currentUser.pinMustChange); }
      cart = [];
      $('#companyName').textContent = data.settings.company;
      renderAccountButton(); applyRoleInterface(); renderAll();
      if (currentUser && pinChangeRequired) changePinModal(currentUser, true);
      recordBackupAudit('Restauro de ficheiro', 'success', restoreFileName, `${productCount} produtos · ${saleCount} vendas`, restoreActor);
      notify('Cópia restaurada. A cópia anterior também foi descarregada.');
    } catch (error) {
      recordBackupAudit('Restauro de ficheiro', 'failure', restoreFileName, error.message || 'Falha no restauro do ficheiro.', restoreActor);
      notify(error.message || 'Este ficheiro não parece ser uma cópia válida do VendaMais.');
    } finally {
      const picker = $('#restoreData'); if (picker) picker.value = '';
    }
  };
  reader.onerror = () => { recordBackupAudit('Restauro de ficheiro', 'failure', restoreFileName, 'Não foi possível ler o ficheiro seleccionado.', restoreActor); notify('Não foi possível ler o ficheiro seleccionado.'); };
  reader.readAsText(file);
}
function clearBusinessDataModal() {
  if (!isAdministrator()) return notify('Apenas administradores podem limpar os dados comerciais.');
  openModal(`${modalHeader('Começar com dados próprios', 'Esta operação remove os dados comerciais actuais, incluindo os de demonstração.')}<p class="modal-note">Antes de continuar, guarde uma cópia de segurança. Serão removidos produtos, clientes, fornecedores, vendas, compras, stock, caixa e movimentos. Os dados da empresa e os utilizadores serão mantidos.</p><form id="clearBusinessDataForm"><div class="modal-form"><label class="full">Escreva <b>LIMPAR</b> para confirmar<input name="confirmation" required autocomplete="off" placeholder="LIMPAR" /></label></div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Começar sem dados</button></div></form>`);
  $('#clearBusinessDataForm').addEventListener('submit', async event => {
    event.preventDefault();
    const confirmation = String(new FormData(event.currentTarget).get('confirmation') || '').trim().toUpperCase();
    if (confirmation !== 'LIMPAR') return notify('Escreva LIMPAR para confirmar esta operação.');
    const cleaned = emptyBusinessData(data);
    const submit = event.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true; submit.textContent = 'A limpar…';
    try {
      if (window.VendaMaisCloud?.configured?.() && !window.VendaMaisCloud?.connected?.()) {
        throw new Error('A base online está configurada mas não está ligada. Inicie sessão e tente novamente para limpar também o Supabase.');
      } else if (window.VendaMaisCloud?.connected?.()) {
        await window.VendaMaisCloud.clearBusinessData();
      } else {
        data = cleaned; currentUser = getSessionUser(); cart = [];
        saveData({ skipCloudSync: true });
      }
      currentUser = getSessionUser(); cart = [];
      localStorage.removeItem('vendamais_pending_sales_v1');
      closeModal(); $('#companyName').textContent = data.settings.company;
      renderAccountButton(); renderAll();
      notify('Dados comerciais eliminados. A limpeza foi guardada e não será revertida ao atualizar.');
    } catch (error) {
      submit.disabled = false; submit.textContent = 'Começar sem dados';
      notify(error.message || 'Não foi possível limpar os dados online.');
    }
  });
}
function renderAccountButton() { const button = $('#accountButton'); if (!button || !currentUser) return; button.textContent = currentUser.initials || currentUser.name.split(' ').map(name => name[0]).join('').slice(0, 2).toUpperCase(); button.title = `${currentUser.name} · ${currentUser.role}`; }
function accountModal() {
  if (window.VendaMaisCloud?.configured?.()) return cloudModal();
  const locked = sessionLocked;
  const users = data.users.filter(user => user.active);
  const loginTitle = locked ? 'Bem-vindo ao VendaMais' : 'Trocar utilizador';
  const loginDescription = locked ? 'Entre com as suas credenciais para continuar.' : 'Confirme o PIN pessoal para mudar de utilizador.';
  openModal(`<div class="account-login-layout"><section class="account-login-brand"><div class="account-login-logo"><span class="brand-mark">V</span><span>Venda<strong>Mais</strong></span></div><span class="account-login-kicker">GESTÃO EMPRESARIAL INTELIGENTE</span><h2>O seu negócio, sob controlo.</h2><p>Vendas, stock, caixa e gestão num só lugar.</p><div class="account-login-decoration" aria-hidden="true"><i></i><i></i><i></i></div><small>VendaMais ERP · ${new Date().getFullYear()}</small></section><section class="account-login-panel">${modalHeader(loginTitle, loginDescription, !locked)}<form id="accountForm"><div class="modal-form"><label class="full">Utilizador<select name="userId" required>${users.map(user => `<option value="${user.id}" ${user.id === currentUser?.id ? 'selected' : ''}>${escapeHtml(user.name)} · ${escapeHtml(user.role)}</option>`).join('')}</select></label><label class="full">PIN pessoal<input class="pin-input" name="pin" type="password" inputmode="numeric" autocomplete="current-password" minlength="4" maxlength="8" pattern="[0-9]{4,8}" required placeholder="Introduza o seu PIN" /></label></div><p class="modal-note">Cada colaborador deve utilizar o seu próprio PIN. Nunca partilhe este código.</p><div class="modal-footer">${locked ? '' : '<button class="btn secondary" id="changeOwnPin" type="button">Alterar PIN</button><button class="btn secondary" type="button" data-close-modal>Cancelar</button>'}<button class="btn primary" type="submit">${locked ? 'Entrar na conta' : 'Confirmar'}</button></div></form><p class="account-login-help">Acesso protegido · Os seus dados permanecem associados à empresa.</p></section></div>`);
  $('#modal').classList.add('account-login-modal');
  $('#accountForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const next = userById(values.userId); if (!next || !next.active || next.pin !== values.pin) return notify('Utilizador ou PIN inválido.'); const mustChangePin = next.pinMustChange; currentUser = next; sessionLocked = false; pinChangeRequired = false; localStorage.setItem(USER_SESSION, next.id); audit('Sessão iniciada', `${next.name} · ${next.role}`); saveData(); if (!mustChangePin) closeModal(); renderAccountButton(); applyRoleInterface(); showView(canAccessView('modules') ? 'modules' : (canAccessView('dashboard') ? 'dashboard' : 'pos')); if (mustChangePin) return changePinModal(next, true); notify(`Sessão activa: ${next.name}.`); });
}
function lockSession() {
  if (cart.length && !confirm('A venda actual será limpa ao bloquear a sessão. Continuar?')) return;
  cart = []; sessionLocked = true; $('#sidebar').classList.remove('open'); notify('Sessão bloqueada.');
  if (window.VendaMaisCloud?.connected?.()) { window.VendaMaisCloud.signOut().finally(() => cloudModal()); return; }
  accountModal();
}
function changePinModal(user = currentUser, mandatory = false) {
  if (!user || (user.id !== currentUser?.id && !isAdministrator())) return notify('Não tem permissão para alterar este PIN.');
  pinChangeRequired = mandatory;
  openModal(`${modalHeader('Definir PIN pessoal', mandatory ? 'Por segurança, defina agora um novo PIN de 4 a 8 dígitos.' : 'Escolha um PIN de 4 a 8 dígitos para este utilizador.', !mandatory)}<form id="pinForm"><div class="modal-form"><label class="full">Novo PIN<input class="pin-input" name="pin" type="password" inputmode="numeric" autocomplete="new-password" minlength="4" maxlength="8" pattern="[0-9]{4,8}" required placeholder="••••" /></label><label class="full">Confirmar PIN<input class="pin-input" name="confirmation" type="password" inputmode="numeric" autocomplete="new-password" minlength="4" maxlength="8" pattern="[0-9]{4,8}" required placeholder="••••" /></label></div><div class="modal-footer">${mandatory ? '' : '<button class="btn secondary" type="button" data-close-modal>Cancelar</button>'}<button class="btn primary" type="submit">Guardar PIN</button></div></form>`);
  $('#pinForm').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); if (!/^\d{4,8}$/.test(values.pin)) return notify('O PIN deve ter apenas 4 a 8 dígitos.'); if (values.pin !== values.confirmation) return notify('Os dois PINs não coincidem.'); user.pin = values.pin; user.pinMustChange = false; audit('PIN actualizado', `Utilizador: ${user.name}`); saveData(); pinChangeRequired = false; closeModal(); notify('PIN guardado com sucesso.'); });
}
function locationsModal() {
  if (!canManage()) return notify('Apenas a área de gestão pode gerir lojas e armazéns.');
  const rows = data.locations.map(location => { const units = sum(data.products, product => stockAt(product, location.id)); const value = sum(data.products, product => stockAt(product, location.id) * product.cost); const users = data.users.filter(user => user.locationId === location.id && user.active).length; const fixed = sum(FIXED_COST_LABELS, label => location.fixedCosts?.[label]); const colour = brandTheme(location.colorId); return `<div class="location-card" style="--location-card-color:${colour.primary};--location-card-soft:${colour.soft}"><span class="mini-icon">${location.type === 'Armazém' ? '▦' : '⌂'}</span><div class="item-main"><strong>${escapeHtml(location.name)}</strong><span><i class="location-color-dot" aria-hidden="true"></i>${escapeHtml(colour.name)} · ${escapeHtml(location.type)}${location.address ? ` · ${escapeHtml(location.address)}` : ''} · ${location.active ? 'Activo' : 'Inactivo'}</span></div><div class="location-summary"><b>${number(units)} un.</b><span>${money(value)} · ${users} operador${users === 1 ? '' : 'es'}${location.type === 'Loja' ? ` · fixos/mês ${money(fixed)}` : ''}</span></div><button class="action-btn" data-edit-location="${location.id}" type="button">Editar</button></div>`; }).join('');
  openModal(`${modalHeader('Lojas e armazéns', 'Cada local possui stock próprio. Vendedores ficam limitados ao local atribuído.')}<div class="locations-list">${rows}</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button><button class="btn primary" id="newLocation" type="button">＋ Novo local</button></div>`);
}
function locationModal(location = null) {
  if (!canManage()) return notify('Apenas a área de gestão pode gerir lojas e armazéns.');
  const item = normaliseLocation(location || { name: '', type: 'Loja', address: '', active: true, colorId: 'oceano' }); const fixedFields = FIXED_COST_LABELS.map(label => `<label>${label} (Kz/mês)<input name="fixedCost_${label}" type="number" min="0" step="0.01" value="${Number(item.fixedCosts?.[label] || 0)}" /></label>`).join('');
  openModal(`${modalHeader(location ? 'Editar local' : 'Novo local', 'Os locais activos podem receber stock, compras, vendas e caixas próprios.')}<form id="locationForm"><div class="modal-form"><label>Nome do local<input name="name" required value="${escapeHtml(item.name)}" placeholder="Ex.: Loja Kilamba" /></label><label>Tipo<select name="type"><option ${item.type === 'Loja' ? 'selected' : ''}>Loja</option><option ${item.type === 'Armazém' ? 'selected' : ''}>Armazém</option></select></label><label class="full">Morada / referência<input name="address" value="${escapeHtml(item.address || '')}" /></label><label>Estado<select name="active"><option value="true" ${item.active !== false ? 'selected' : ''}>Activo</option><option value="false" ${item.active === false ? 'selected' : ''}>Inactivo</option></select></label></div><section class="fixed-cost-editor"><h3>Custos fixos mensais</h3><p>Estes valores são imputados proporcionalmente aos dias incluídos no relatório. Deixe a zero o que não se aplica.</p><div class="modal-form">${fixedFields}</div><div class="fixed-cost-total"><span>Total mensal configurado</span><strong id="fixedCostPreview">${money(sum(FIXED_COST_LABELS, label => item.fixedCosts?.[label]))}</strong></div></section><p class="modal-note">Um local com stock ou operadores atribuídos não pode ser desactivado até ser regularizado. Não duplique aqui despesas que já regista mensalmente na aba Despesas.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">${location ? 'Guardar alterações' : 'Criar local'}</button></div></form>`);
  const form = $('#locationForm');
  $('.modal-form', form).insertAdjacentHTML('beforeend', `<label>Meta diária (Kz)<input name="dailyTarget" type="number" min="0" step="0.01" value="${Number(item.dailyTarget || 0)}" /></label><label>Meta mensal (Kz)<input name="monthlyTarget" type="number" min="0" step="0.01" value="${Number(item.monthlyTarget || 0)}" /></label><div class="full">${themePickerHtml('colorId', item.colorId, 'Cor desta loja', 'A cor identifica a loja nos cartões e no selector de local. Pode ser diferente da empresa.')}</div>`);
  const refreshFixedTotal = () => { $('#fixedCostPreview').textContent = money(sum(FIXED_COST_LABELS, label => form.elements[`fixedCost_${label}`].value)); }; FIXED_COST_LABELS.forEach(label => form.elements[`fixedCost_${label}`].addEventListener('input', refreshFixedTotal));
  form.addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); const fixedCosts = Object.fromEntries(FIXED_COST_LABELS.map(label => [label, Math.max(0, Number(values[`fixedCost_${label}`] || 0))])); FIXED_COST_LABELS.forEach(label => delete values[`fixedCost_${label}`]); values.dailyTarget = Math.max(0, Number(values.dailyTarget || 0)); values.monthlyTarget = Math.max(0, Number(values.monthlyTarget || 0)); values.name = values.name.trim(); values.address = values.address.trim(); values.active = values.active === 'true'; values.fixedCosts = fixedCosts; if (!values.name) return notify('Indique o nome do local.'); const duplicate = data.locations.find(existing => existing.name.toLowerCase() === values.name.toLowerCase() && existing.id !== location?.id); if (duplicate) return notify('Já existe um local com este nome.'); if (location && !values.active) { const units = sum(data.products, product => stockAt(product, location.id)); const assigned = data.users.some(user => user.locationId === location.id && user.active); if (units > 0 || assigned) return notify('Transfira o stock e atribua os operadores a outro local antes de desactivar.'); if (location.id === currentLocationId()) return notify('Seleccione outro local activo antes de desactivar este.'); } if (location) { Object.assign(location, normaliseLocation({ ...location, ...values })); } else data.locations.push(normaliseLocation({ id: uid('loc'), ...values })); audit(location ? 'Local actualizado' : 'Local criado', values.name); saveData(); closeModal(); applyRoleInterface(); renderAll(); notify('Local guardado.'); locationsModal(); });
}
function changeActiveLocation(locationId) {
  if (isSeller()) return notify('O vendedor trabalha apenas no local que lhe foi atribuído.');
  if (!locationById(locationId)?.active) return notify('Seleccione um local activo.');
  if (locationId === currentLocationId()) return;
  if (cart.length && !confirm('A venda actual será limpa ao trocar de local. Continuar?')) { applyRoleInterface(); return; }
  cart = []; data.settings.activeLocationId = locationId; applyLocationAccent(locationId); audit('Local de operação alterado', locationName(locationId)); saveData(); applyRoleInterface(); renderAll(); notify(`Local de operação: ${locationName(locationId)}.`);
}
function userModal(user = null) {
  if (!canManage()) return notify('Apenas a área de gestão pode criar ou alterar utilizadores.');
  if (!isAdministrator() && user?.role === 'Administrador') return notify('Apenas um administrador pode alterar outro administrador.');
  const item = user || { name: '', initials: '', role: 'Vendedor', locationId: currentLocationId(), active: true, pin: '' };
  const roleOptions = isAdministrator() ? ['Vendedor', 'Gerente', 'Administrador'] : ['Vendedor', 'Gerente'];
  const allowedViews = ROLE_VIEWS[item.role] || ROLE_VIEWS.Vendedor;
  const permissionControls = roleOptions.length && item.role !== 'Administrador' ? `<fieldset class="permission-editor full"><legend>Autorizações individuais (apenas restringem o perfil)</legend><div class="permission-grid">${allowedViews.filter(view => !['modules', 'admin', 'settings'].includes(view)).map(view => `<label><input type="checkbox" name="viewPermission" value="${view}" ${item.viewPermissions?.[view] === false ? '' : 'checked'} />${({dashboard:'Painel operacional',pos:'Ponto de venda',cash:'Caixa',documents:'Documentos',products:'Produtos e stock',inventory:'Inventário',customers:'Clientes',suppliers:'Fornecedores',purchases:'Compras',reports:'Relatórios',restaurant:'Restaurante'}[view] || view)}</label>`).join('')}</div><small>As autorizações individuais não concedem acesso a funções acima do perfil. A área administrativa e as definições permanecem exclusivas do administrador.</small></fieldset>` : '';
  openModal(`${modalHeader(user ? 'Editar utilizador' : 'Novo utilizador', 'Escolha a loja, a função e as autorizações individuais.')}<form id="userForm"><div class="modal-form"><label>Nome completo<input name="name" required value="${escapeHtml(item.name)}" /></label><label>Iniciais<input name="initials" maxlength="3" required value="${escapeHtml(item.initials || '')}" placeholder="Ex.: JM" /></label><label>Função<select name="role">${roleOptions.map(role => `<option ${item.role === role ? 'selected' : ''}>${role}</option>`).join('')}</select></label><label>Loja atribuída<select name="locationId">${options(activeLocations(), item.locationId || currentLocationId(), location => `${location.name} · ${location.type}`)}</select></label><label>Estado<select name="active"><option value="true" ${item.active !== false ? 'selected' : ''}>Activo</option><option value="false" ${item.active === false ? 'selected' : ''}>Inactivo</option></select></label><label class="full">${user ? 'Novo PIN (deixe vazio para manter)' : 'PIN temporário'}<input class="pin-input" name="pin" type="password" inputmode="numeric" minlength="4" maxlength="8" pattern="[0-9]{4,8}" ${user ? '' : 'required'} placeholder="4 a 8 dígitos" /></label>${permissionControls}</div><p class="role-note"><b>Segurança:</b> o administrador controla as autorizações. O gerente não pode criar ou promover administradores. O vendedor fica associado à loja atribuída.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">${user ? 'Guardar alterações' : 'Criar utilizador'}</button></div></form>`);
  if (window.VendaMaisCloud?.connected?.()) $('#userForm').insertAdjacentHTML('afterbegin', '<p class="modal-note">Para o acesso em outro computador, use <b>Dados online → Gerir acessos → Convidar colaborador</b>. O convite já leva a loja e a função escolhidas.</p>');
  $('#userForm').addEventListener('submit', event => { event.preventDefault(); const formData = new FormData(event.currentTarget); const values = Object.fromEntries(formData.entries()); const selectedViews = formData.getAll('viewPermission'); delete values.viewPermission; values.viewPermissions = {}; (ROLE_VIEWS[values.role] || []).forEach(view => { if (!['modules', 'admin', 'settings'].includes(view)) values.viewPermissions[view] = selectedViews.includes(view); }); values.name = values.name.trim(); values.initials = values.initials.trim().toUpperCase(); values.active = values.active === 'true'; const pin = String(values.pin || '').trim(); delete values.pin; if (!isAdministrator() && values.role === 'Administrador') return notify('Apenas um administrador pode atribuir o perfil Administrador.'); if (pin && !/^\d{4,8}$/.test(pin)) return notify('O PIN deve ter apenas 4 a 8 dígitos.'); if (!user && !pin) return notify('Defina um PIN temporário para o utilizador.'); const activeAdmins = data.users.filter(existing => existing.role === 'Administrador' && existing.active && existing.id !== user?.id); if (user?.id === currentUser.id && !values.active) return notify('Não pode desactivar o utilizador que está em sessão.'); if (user?.role === 'Administrador' && user.active && (values.role !== 'Administrador' || !values.active) && activeAdmins.length === 0) return notify('O sistema deve manter pelo menos um administrador activo.'); const userId = user?.id || uid('user');
    if (user) { Object.assign(user, values); if (pin) Object.assign(user, { pin, pinMustChange: true }); }
    else data.users.push(normaliseUser({ id: userId, ...values, pin, pinMustChange: true }));
    audit(user ? 'Utilizador actualizado' : 'Utilizador criado', `${values.name} · ${values.role}`); saveData(); closeModal(); if (user?.id === currentUser.id) { renderAccountButton(); applyRoleInterface(); const activeView = $('.view.active')?.id.replace('View', ''); if (!canAccessView(activeView)) showView(canAccessView('dashboard') ? 'dashboard' : 'pos'); } notify('Utilizador guardado.'); if (isAdministrator()) usersModal(); else renderAll(); });
}
function usersModal() {
  if (!canManage()) return notify('Apenas a área de gestão pode gerir utilizadores.');
  openModal(`${modalHeader('Utilizadores e permissões', 'Cada utilizador entra na sua própria área. O perfil escolhido define os ecrãs, operações e dados a que pode aceder.')}<div class="users-list">${data.users.map(user => `<div class="user-row"><div class="user-initials">${escapeHtml(user.initials || '—')}</div><div class="item-main"><b>${escapeHtml(user.name)}</b><span>${escapeHtml(user.role)} · ${escapeHtml(locationName(user.locationId))} · ${user.active ? 'Activo' : 'Inactivo'}${user.pinMustChange ? ' · PIN pendente' : ''}</span></div><button class="action-btn" type="button" data-edit-user="${user.id}">Editar</button></div>`).join('')}</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button><button class="btn primary" id="newUser" type="button">＋ Novo utilizador</button></div>`);
}
function auditModal() {
  if (!canManage()) return notify('Apenas gerentes e administradores podem consultar a auditoria.');
  let entries = data.auditLog.slice(0, 1000).map(entry => ({ ...entry, created_at: entry.date, source: 'local' }));
  const csvCell = value => { const raw = String(value ?? '').replace(/[\r\n]+/g, ' '); const safe = /^[\s]*[=+@\-]/.test(raw) ? `'${raw}` : raw; return `"${safe.replace(/"/g, '""')}"`; };
  const filtered = () => {
    const term = ($('#auditSearch')?.value || '').trim().toLocaleLowerCase('pt-PT');
    const kind = $('#auditType')?.value || '';
    const from = $('#auditFrom')?.value || '';
    const to = $('#auditTo')?.value || '';
    return entries.filter(entry => {
      const date = String(entry.created_at || entry.date || '').slice(0, 10);
      const haystack = `${entry.action || ''} ${entry.detail || ''} ${entry.userName || entry.actor_name || ''} ${entry.entityType || entry.entity_type || ''}`.toLocaleLowerCase('pt-PT');
      return (!term || haystack.includes(term)) && (!kind || (entry.entityType || entry.entity_type || '') === kind) && (!from || date >= from) && (!to || date <= to);
    });
  };
  const renderEntries = items => items.length ? items.map(entry => {
    const changes = entry.eventData || entry.event_data || {};
    const actor = entry.userName || changes.user_name || entry.actor_name || userById(entry.userId || entry.actor_id)?.name || 'Utilizador não identificado';
    const when = entry.created_at || entry.date;
    const source = entry.source === 'central' ? ' · central' : ' · equipamento';
    const entity = entry.entityType || entry.entity_type || '';
    const before = changes.before ? `<small class="audit-change">Antes: ${escapeHtml(JSON.stringify(changes.before))}</small>` : '';
    const after = changes.after ? `<small class="audit-change">Depois: ${escapeHtml(JSON.stringify(changes.after))}</small>` : '';
    return `<div class="audit-row"><div><b>${escapeHtml(entry.action || 'Acção registada')}</b><span>${escapeHtml(entry.detail || '')}</span>${entity ? `<small class="audit-change">Registo: ${escapeHtml(entity)}${entry.entityId || entry.entity_id ? ` · ${escapeHtml(entry.entityId || entry.entity_id)}` : ''}</small>` : ''}${before}${after}</div><small>${escapeHtml(fullDate(when))} · ${escapeHtml(actor)}${source}</small></div>`;
  }).join('') : '<div class="empty-state">Não existem acções para os filtros seleccionados.</div>';
  openModal(`${modalHeader('Registo de auditoria', 'Histórico de acções, alterações e utilizadores. Os registos centrais são apenas de consulta.')}
    <div class="audit-filters">
      <label>Pesquisar<input id="auditSearch" type="search" placeholder="Acção, descrição ou utilizador" /></label>
      <label>Tipo de registo<select id="auditType"><option value="">Todos os tipos</option><option value="expense">Despesas</option><option value="sale">Vendas</option><option value="product">Produtos</option><option value="user">Utilizadores</option><option value="treasury">Tesouraria</option></select></label>
      <label>De<input id="auditFrom" type="date" /></label><label>Até<input id="auditTo" type="date" /></label>
    </div>
    <div class="audit-toolbar"><span id="auditCount">${entries.length} registos</span><button class="btn secondary" id="exportAuditCsv" type="button">Exportar CSV</button></div>
    <div class="audit-list" id="auditEntries">${renderEntries(filtered())}</div>
    <div class="modal-footer"><button class="btn primary" type="button" data-close-modal>Fechar</button></div>`);
  const refresh = () => { const visible = filtered(); $('#auditEntries').innerHTML = renderEntries(visible); $('#auditCount').textContent = `${visible.length} registo${visible.length === 1 ? '' : 's'}`; };
  ['auditSearch','auditType','auditFrom','auditTo'].forEach(id => { const node = $(`#${id}`); node?.addEventListener(id === 'auditSearch' ? 'input' : 'change', refresh); });
  $('#exportAuditCsv')?.addEventListener('click', () => {
    const visible = filtered();
    const rows = [['Data e hora','Utilizador','Acção','Detalhe','Tipo','ID do registo','Origem'], ...visible.map(entry => [entry.created_at || entry.date, entry.userName || entry.actor_name || userById(entry.userId || entry.actor_id)?.name || '', entry.action, entry.detail, entry.entityType || entry.entity_type || '', entry.entityId || entry.entity_id || '', entry.source === 'central' ? 'Central' : 'Equipamento'])];
    const csv = '\ufeff' + rows.map(row => row.map(csvCell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `vendamais-auditoria-${dateISO()}.csv`; link.click(); URL.revokeObjectURL(url);
  });
  if (window.VendaMaisCloud?.connected?.()) window.VendaMaisCloud.auditEvents().then(events => {
    const central = (events || []).map(entry => ({ ...entry, source: 'central' }));
    const localOnly = entries.filter(local => local.source !== 'central' && !central.some(remote => remote.action === local.action && (remote.detail || '') === (local.detail || '') && Math.abs(new Date(remote.created_at).getTime() - new Date(local.date).getTime()) < 120000));
    entries = [...central, ...localOnly].sort((a,b) => new Date(b.created_at || b.date) - new Date(a.created_at || a.date)).slice(0, 1000);
    refresh();
  }).catch(error => notify(`Não foi possível carregar a auditoria central: ${error.message || 'erro de comunicação'}`));
}
function integrationsModal() {
  if (!canManage()) return notify('Apenas a área de gestão pode gerir integrações.');
  const items = [['thermalPrinter', 'Impressora térmica', 'Permite imprimir documentos através da janela de impressão do navegador.'], ['barcodeScanner', 'Leitor de código de barras', 'Aceita pesquisa por código de barras no ponto de venda.'], ['multicaixa', 'Integração Multicaixa', 'Requer contrato, credenciais e integração homologada do fornecedor.'], ['accountingExport', 'Exportação contabilística', 'Prepara exportações para integração com o software de contabilidade.']];
  openModal(`${modalHeader('Integrações e equipamentos', 'Active apenas funcionalidades já configuradas pela empresa.')}<form id="integrationsForm"><div class="integration-list">${items.map(([key, title, description]) => `<label class="integration-row"><input type="checkbox" name="${key}" ${data.integrations[key] ? 'checked' : ''} /><span><b>${title}</b><small>${description}</small></span></label>`).join('')}</div><p class="modal-note">A activação no sistema não cria uma ligação bancária real. Pagamentos Multicaixa exigem fornecedor autorizado, credenciais e testes oficiais.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar preferências</button></div></form>`);
  $('#integrationsForm').addEventListener('submit', event => { event.preventDefault(); const values = new FormData(event.currentTarget); Object.keys(data.integrations).forEach(key => { data.integrations[key] = values.has(key); }); audit('Integrações actualizadas', 'Preferências operacionais alteradas'); saveData(); closeModal(); notify('Preferências de integração guardadas.'); });
}

function devicePresenceStatus(device, now = Date.now()) {
  const seen = Date.parse(device.last_seen_at || '');
  const age = Number.isFinite(seen) ? Math.max(0, now - seen) : Infinity;
  if (age <= 3 * 60 * 1000) return { key: 'active', label: 'Activo agora', tone: 'online', seen };
  if (age <= 30 * 60 * 1000) return { key: 'recent', label: 'Visto recentemente', tone: 'pending', seen };
  return { key: 'offline', label: 'Sem contacto recente', tone: 'offline', seen };
}

function filteredDevicePresence(devices, filter = 'all', search = '', now = Date.now()) {
  const normalizedSearch = String(search || '').trim().toLocaleLowerCase('pt');
  return devices.map(device => ({ device, presence: devicePresenceStatus(device, now), pending: Math.max(0, Number(device.pending_count || 0)) }))
    .filter(({ device, presence, pending }) => {
      if (filter === 'active' && presence.key !== 'active') return false;
      if (filter === 'recent' && presence.key !== 'recent') return false;
      if (filter === 'offline' && presence.key !== 'offline') return false;
      if (filter === 'pending' && pending === 0) return false;
      const haystack = [device.user_name, device.role, device.device_label, device.device_id].join(' ').toLocaleLowerCase('pt');
      return !normalizedSearch || haystack.includes(normalizedSearch);
    })
    .sort((a, b) => (b.presence.seen || 0) - (a.presence.seen || 0));
}

function exportCompanyDevicesCsv(devices, filter = 'all', search = '') {
  const visible = filteredDevicePresence(devices, filter, search);
  const cell = value => {
    const raw = String(value ?? '').replace(/[\r\n]+/g, ' ');
    const safe = /^[\s]*[=+@\-]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = [
    ['Utilizador', 'Função', 'Dispositivo', 'Identificador', 'Estado', 'Operações pendentes', 'Último contacto', 'Última sincronização confirmada'],
    ...visible.map(({ device, presence, pending }) => [
      device.user_name || '', device.role || '', device.device_label || '', device.device_id || '', presence.label,
      pending, device.last_seen_at || '', device.last_sync_at || ''
    ])
  ];
  const csv = '\ufeff' + rows.map(row => row.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `vendamais-dispositivos-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return visible.length;
}

function deviceHealthAlerts(devices, now = Date.now()) {
  const alerts = [];
  for (const device of devices || []) {
    const presence = devicePresenceStatus(device, now);
    const pending = Math.max(0, Number(device.pending_count || 0));
    const lastSync = Date.parse(device.last_sync_at || '');
    if (presence.key === 'offline') alerts.push({ severity: 'warning', key: 'offline', deviceId: device.device_id || '', device: device.device_label || 'Dispositivo', user: device.user_name || 'Utilizador', message: 'Sem contacto há mais de 30 minutos.' });
    if (pending > 0) alerts.push({ severity: 'critical', key: 'pending', deviceId: device.device_id || '', device: device.device_label || 'Dispositivo', user: device.user_name || 'Utilizador', message: `${pending} operação(ões) aguardam sincronização.` });
    if (pending > 0 && (!Number.isFinite(lastSync) || now - lastSync > 30 * 60 * 1000)) alerts.push({ severity: 'warning', key: 'sync-stale', deviceId: device.device_id || '', device: device.device_label || 'Dispositivo', user: device.user_name || 'Utilizador', message: 'Não existe sincronização confirmada recente apesar das operações pendentes.' });
  }
  return alerts.sort((a, b) => (a.severity === 'critical' ? -1 : 1) - (b.severity === 'critical' ? -1 : 1));
}

const DEVICE_INCIDENTS_KEY = 'vendamais_device_incidents_v1';
const DEVICE_INCIDENTS_LIMIT = 300;

function readDeviceIncidentState() {
  try {
    const value = JSON.parse(localStorage.getItem(DEVICE_INCIDENTS_KEY) || 'null');
    return { active: Array.isArray(value?.active) ? value.active : [], events: Array.isArray(value?.events) ? value.events : [] };
  } catch { return { active: [], events: [] }; }
}

function recordDeviceIncidentChanges(devices, now = Date.now()) {
  const state = readDeviceIncidentState();
  const current = deviceHealthAlerts(devices, now).map(alert => ({
    id: `${alert.deviceId || alert.user}|${alert.key}`,
    key: alert.key, severity: alert.severity, deviceId: alert.deviceId || '',
    device: alert.device || 'Dispositivo', user: alert.user || 'Utilizador', message: alert.message
  }));
  const previousById = new Map(state.active.map(item => [item.id, item]));
  const currentById = new Map(current.map(item => [item.id, item]));
  const events = [...state.events];
  for (const item of current) {
    if (!previousById.has(item.id)) events.unshift({ ...item, event: 'opened', occurredAt: new Date(now).toISOString() });
  }
  for (const item of state.active) {
    if (!currentById.has(item.id)) events.unshift({ ...item, event: 'resolved', occurredAt: new Date(now).toISOString(), message: 'Condição deixou de ser identificada na última consulta.' });
  }
  const next = { active: current, events: events.slice(0, DEVICE_INCIDENTS_LIMIT) };
  try { localStorage.setItem(DEVICE_INCIDENTS_KEY, JSON.stringify(next)); } catch { /* O monitor continua disponível mesmo sem armazenamento local. */ }
  return next.events;
}

function deviceIncidentHistoryMarkup(events = readDeviceIncidentState().events) {
  if (!events.length) return '<div class="empty-state">Ainda não existem incidentes registados neste navegador. O histórico começa a ser criado quando o monitor consulta os dispositivos.</div>';
  return `<div class="device-incident-list">${events.slice(0, DEVICE_INCIDENTS_LIMIT).map(item => {
    const date = item.occurredAt && Number.isFinite(Date.parse(item.occurredAt)) ? new Date(item.occurredAt).toLocaleString('pt-PT') : 'Data indisponível';
    const status = item.event === 'resolved' ? 'Resolvido' : 'Detectado';
    return `<article class="device-incident-row ${item.event === 'resolved' ? 'resolved' : item.severity}"><div><b>${escapeHtml(item.device || 'Dispositivo')} · ${escapeHtml(item.user || 'Utilizador')}</b><small>${escapeHtml(status)} · ${escapeHtml(item.message || '')}</small></div><time>${escapeHtml(date)}</time></article>`;
  }).join('')}</div><p class="modal-note">Histórico local deste navegador, limitado aos últimos ${DEVICE_INCIDENTS_LIMIT} eventos. Não é um registo central nem prova de perda de dados.</p>`;
}

function deviceIncidentHistoryModal() {
  if (!isAdministrator()) return notify('Apenas o administrador pode consultar o histórico de incidentes.');
  const events = readDeviceIncidentState().events;
  openModal(`${modalHeader('Histórico de incidentes', `${events.length} evento(s) guardado(s) neste navegador.`)}${deviceIncidentHistoryMarkup(events)}<div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button></div>`);
}

function deviceHealthAlertsMarkup(devices, now = Date.now()) {
  const alerts = deviceHealthAlerts(devices, now);
  const critical = alerts.filter(alert => alert.severity === 'critical').length;
  const warnings = alerts.length - critical;
  if (!alerts.length) return `<section class="device-health-panel healthy" aria-live="polite"><div><b>✓ Sem alertas identificados</b><small>Os dispositivos consultados não apresentam pendências nem ausência prolongada de contacto.</small></div></section>`;
  const rows = alerts.slice(0, 12).map(alert => `<li class="device-health-alert ${alert.severity}"><span class="device-health-dot" aria-hidden="true"></span><span><b>${escapeHtml(alert.device)} · ${escapeHtml(alert.user)}</b><small>${escapeHtml(alert.message)}</small></span></li>`).join('');
  const extra = alerts.length > 12 ? `<p class="modal-note">Mais ${alerts.length - 12} alerta(s) não apresentados. Use os filtros para localizar os dispositivos.</p>` : '';
  return `<section class="device-health-panel" aria-live="polite"><div class="device-health-heading"><b>Alertas de sincronização</b><span>${critical} crítico(s) · ${warnings} aviso(s)</span></div><ul class="device-health-list">${rows}</ul>${extra}<p class="modal-note">Os alertas são calculados a partir do último contacto, operações pendentes e última sincronização devolvidos pelo servidor. Não significam, por si só, perda de dados.</p></section>`;
}

function companyDevicesMarkup(devices, filter = 'all', search = '') {
  const now = Date.now();
  const enriched = devices.map(device => ({ device, presence: devicePresenceStatus(device, now), pending: Math.max(0, Number(device.pending_count || 0)) }));
  const activeCount = enriched.filter(item => item.presence.key === 'active').length;
  const pendingCount = enriched.filter(item => item.pending > 0).length;
  const pendingOperations = enriched.reduce((total, item) => total + item.pending, 0);
  const synced24h = enriched.filter(({ device }) => { const stamp = Date.parse(device.last_sync_at || ''); return Number.isFinite(stamp) && stamp <= now && now - stamp <= 24 * 60 * 60 * 1000; }).length;
  const withoutConfirmedSync = enriched.filter(({ device }) => !device.last_sync_at || !Number.isFinite(Date.parse(device.last_sync_at))).length;
  const filtered = filteredDevicePresence(devices, filter, search, now);
  const cards = filtered.map(({ device, presence, pending }) => {
    const lastSeen = Number.isFinite(presence.seen) ? new Date(presence.seen).toLocaleString('pt-PT') : '—';
    const lastSync = device.last_sync_at && Number.isFinite(Date.parse(device.last_sync_at)) ? new Date(device.last_sync_at).toLocaleString('pt-PT') : 'Ainda não confirmada';
    return `<article class="device-presence-card"><div class="device-presence-head"><div><b>${escapeHtml(device.device_label || 'Dispositivo')}</b><small>${escapeHtml(device.user_name || 'Utilizador')} · ${escapeHtml(device.role || '')}</small></div><span class="device-presence-status ${presence.tone}">${presence.label}</span></div><div class="device-presence-meta"><span><small>Identificador</small><b>${escapeHtml(device.device_id || '—')}</b></span><span><small>Operações pendentes</small><b>${pending}</b></span><span><small>Último contacto</small><b>${escapeHtml(lastSeen)}</b></span><span><small>Última sincronização confirmada</small><b>${escapeHtml(lastSync)}</b></span></div></article>`;
  }).join('');
  const empty = devices.length ? 'Nenhum dispositivo corresponde à pesquisa ou ao filtro seleccionado.' : 'Ainda não existem dispositivos registados. O equipamento aparece depois de iniciar sessão e contactar o Supabase com a migração da Etapa 15 instalada.';
  return `${deviceHealthAlertsMarkup(devices, now)}<section class="device-performance-panel" aria-label="Indicadores de sincronização"><div class="device-performance-heading"><b>Desempenho da sincronização</b><small>Indicadores da consulta actual; não representam uma taxa histórica de sucesso.</small></div><div class="device-performance-grid"><div><small>Dispositivos registados</small><strong>${devices.length}</strong></div><div><small>Sincronizados nas últimas 24 h</small><strong>${synced24h}</strong></div><div><small>Operações pendentes</small><strong>${pendingOperations}</strong></div><div><small>Sem sincronização confirmada</small><strong>${withoutConfirmedSync}</strong></div></div></section><div class="device-presence-summary"><div><small>Total registado</small><b>${devices.length}</b></div><div><small>Activos agora</small><b>${activeCount}</b></div><div><small>Com pendências</small><b>${pendingCount}</b></div></div><div class="device-presence-tools"><label class="device-presence-search"><span>Pesquisar dispositivo ou utilizador</span><input type="search" id="devicePresenceSearch" value="${escapeHtml(search)}" placeholder="Nome, navegador ou identificador" autocomplete="off"></label><label class="device-presence-filter"><span>Estado</span><select id="devicePresenceFilter"><option value="all" ${filter === 'all' ? 'selected' : ''}>Todos</option><option value="active" ${filter === 'active' ? 'selected' : ''}>Activos agora</option><option value="recent" ${filter === 'recent' ? 'selected' : ''}>Vistos recentemente</option><option value="offline" ${filter === 'offline' ? 'selected' : ''}>Sem contacto</option><option value="pending" ${filter === 'pending' ? 'selected' : ''}>Com pendências</option></select></label></div><div class="device-presence-list">${cards || `<div class="empty-state">${empty}</div>`}</div><p class="modal-note">“Activo agora” significa que o dispositivo comunicou nos últimos 3 minutos. “Visto recentemente” significa até 30 minutos. A presença é actualizada quando a aplicação comunica com o Supabase; um dispositivo desligado pode continuar listado com o último contacto conhecido.</p>`;
}

async function companyDevicesModal() {
  if (!isAdministrator()) return notify('Apenas o administrador pode consultar os dispositivos.');
  if (!window.VendaMaisCloud?.connected?.()) return notify('Ligue a base online para consultar os dispositivos.');
  let filter = 'all';
  let search = '';
  let devices = [];
  let refreshing = false;
  openModal(`${modalHeader('Dispositivos do VendaMais', 'A carregar os dispositivos e os últimos registos de sincronização…')}<div class="empty-state">A consultar o registo central…</div>`);
  const render = (keepSearchFocus = false) => {
    const modal = $('#modal');
    if (!modal) return;
    const focused = keepSearchFocus && document.activeElement?.id === 'devicePresenceSearch';
    const cursor = focused ? $('#devicePresenceSearch')?.selectionStart : null;
    modal.innerHTML = `${modalHeader('Dispositivos do VendaMais', `${devices.length} dispositivo(s) registado(s) em todos os utilizadores.`)}${companyDevicesMarkup(devices, filter, search)}<div class="modal-footer"><button class="btn secondary" id="showDeviceIncidentHistory" type="button">Histórico de incidentes</button><button class="btn secondary" id="exportCompanyDevicesCsv" type="button">⇩ Exportar CSV</button><button class="btn secondary" id="refreshCompanyDevices" type="button" ${refreshing ? 'disabled' : ''}>${refreshing ? 'A actualizar…' : '↻ Actualizar lista'}</button><button class="btn secondary" type="button" data-close-modal>Fechar</button></div>`;
    $('#devicePresenceSearch')?.addEventListener('input', event => {
      search = event.currentTarget.value;
      render(true);
    });
    $('#devicePresenceFilter')?.addEventListener('change', event => {
      filter = event.currentTarget.value;
      render(false);
    });
    $('#showDeviceIncidentHistory')?.addEventListener('click', () => deviceIncidentHistoryModal());
    $('#exportCompanyDevicesCsv')?.addEventListener('click', () => {
      const count = exportCompanyDevicesCsv(devices, filter, search);
      notify(`${count} dispositivo(s) exportado(s) para CSV.`);
    });
    $('#refreshCompanyDevices')?.addEventListener('click', async () => {
      refreshing = true;
      render(false);
      try {
        devices = await window.VendaMaisCloud.companyDevices();
        recordDeviceIncidentChanges(devices);
      } catch (error) {
        notify(`Não foi possível actualizar os dispositivos: ${error.message || 'erro de comunicação'}`);
      } finally {
        refreshing = false;
        render(false);
      }
    });
    if (focused) {
      const input = $('#devicePresenceSearch');
      input?.focus();
      if (Number.isInteger(cursor)) input?.setSelectionRange(cursor, cursor);
    }
  };
  try {
    devices = await window.VendaMaisCloud.companyDevices();
    recordDeviceIncidentChanges(devices);
    render(false);
  } catch (error) {
    $('#modal').innerHTML = `${modalHeader('Dispositivos do VendaMais', 'Não foi possível consultar o registo central.')}<div class="sync-detail">${escapeHtml(error.message || 'Verifique se a migração da Etapa 15 foi aplicada no Supabase.')}</div><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button></div>`;
  }
}

function cloudInitials(name = '') { return String(name).split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 3).toUpperCase() || 'VM'; }
function updateCloudUi(status = window.VendaMaisCloud?.status?.()) {
  const clearExpensesButton = $('#clearFalseExpenses'); if (clearExpensesButton) clearExpensesButton.hidden = !(isAdministrator() && window.VendaMaisCloud?.connected?.());
  const devicesButton = $('#viewCompanyDevices'); if (devicesButton) devicesButton.hidden = !(isAdministrator() && window.VendaMaisCloud?.connected?.());
  if (!status) return;
  const indicator = $('#cloudStatus'); const text = $('#cloudStatusText'); const hint = $('#cloudSettingsHint');
  if (indicator) { indicator.className = `cloud-status ${status.kind}`; indicator.title = status.message; }
  if (text) text.textContent = status.kind === 'online' ? 'Online' : status.kind === 'syncing' ? 'A sincronizar' : status.kind === 'pending' ? 'Operações pendentes' : status.kind === 'error' ? 'Falha de sincronização' : status.kind === 'configured' ? 'Ligar base online' : 'Só neste dispositivo';
  const pendingOps = window.VendaMaisCloud?.pendingOperations?.() || [];
  const retryButton = $('#retryPendingSync');
  if (retryButton) retryButton.hidden = !pendingOps.length || !window.VendaMaisCloud?.connected?.();
  if (hint) {
    const base = status.kind === 'online' ? 'A empresa está ligada: as vendas entram no livro central e os relatórios são partilhados pelas lojas.' : status.kind === 'pending' ? `${status.message}. Não apague os dados deste navegador até a nuvem indicar Online.` : status.kind === 'syncing' ? 'A actualizar os dados partilhados…' : status.kind === 'error' ? `${status.message} Os dados locais foram mantidos; reveja a ligação antes de continuar a vender.` : status.kind === 'conflict' ? `${status.message} Não escolha nem apague versões sem revisão.` : 'Ligue uma base de dados segura para que todas as lojas trabalhem sobre os mesmos dados.';
    const diagnostics = pendingOps.length ? ` ${pendingOps.length} operação(ões) pendente(s): ${pendingOps.map(item => `${item.type} (${item.attempts} tentativa(s)${item.failureCategory ? `; categoria: ${item.failureCategory}` : ''}${item.retryable === false ? '; bloqueada até correcção' : ''}${item.lastError ? `; último erro: ${item.lastError}` : ''}${item.guidance ? `; ${item.guidance}` : ''})`).join(' · ')}.` : '';
    hint.textContent = base + diagnostics;
  }
  const diagnostic = window.VendaMaisCloud?.diagnosticReport?.();
  const diagnosticSummary = $('#syncDiagnosticSummary'); const diagnosticList = $('#syncDiagnosticList');
  if (diagnosticSummary && diagnostic) diagnosticSummary.textContent = `${diagnostic.total} pendente(s) · ${diagnostic.blocked} bloqueada(s) · ${diagnostic.waiting} em espera · ${diagnostic.due} pronta(s)`;
  if (diagnosticList && diagnostic) diagnosticList.innerHTML = diagnostic.actions.map(item => `<li class="sync-diagnostic-item ${escapeHtml(item.level)}"><span class="sync-diagnostic-dot"></span><span><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.guidance)}</small></span></li>`).join('') || '<li>Sem diagnóstico disponível.</li>';
  const overview = window.VendaMaisCloud?.syncOverview?.();
  if (overview) {
    const connection = $('#syncConnectionValue'); const pending = $('#syncPendingValue'); const last = $('#syncLastValue');
    const device = $('#syncDeviceLabel'); const history = $('#syncHistoryList'); const conflict = $('#syncConflictDetail');
    const auditPending = $('#syncAuditPendingValue'); const auditSent = $('#syncAuditSentValue'); const auditLast = $('#syncAuditLastValue'); const auditError = $('#syncAuditError');
    if (connection) connection.textContent = overview.conflict ? 'Conflito a rever' : overview.connected ? (status.kind === 'online' ? 'Ligado e sincronizado' : status.kind === 'syncing' ? 'A sincronizar' : 'Ligado') : 'Desligado';
    if (pending) pending.textContent = String(overview.pending.length);
    if (last) last.textContent = overview.lastSuccessfulSync ? new Date(overview.lastSuccessfulSync).toLocaleString('pt-PT') : 'Ainda não confirmada';
    if (auditPending) auditPending.textContent = String(overview.audit?.pending ?? 0);
    if (auditSent) auditSent.textContent = String(overview.audit?.sentCount ?? 0);
    if (auditLast) auditLast.textContent = overview.audit?.lastSentAt ? new Date(overview.audit.lastSentAt).toLocaleString('pt-PT') : 'Ainda não confirmado';
    if (auditError) { auditError.hidden = !overview.audit?.lastError; auditError.textContent = overview.audit?.lastError ? `Última falha no envio da auditoria: ${overview.audit.lastError}` : ''; }
    if (device) device.textContent = `Este dispositivo · ${overview.deviceId}`;
    if (history) history.innerHTML = overview.history.length ? overview.history.map(item => `<li><span class="sync-history-dot ${item.kind}"></span><span><b>${escapeHtml(item.message || item.kind)}</b><small>${new Date(item.at).toLocaleString('pt-PT')}</small></span></li>`).join('') : '<li>Sem actividade registada.</li>';
    const operationHistory = $('#syncOperationHistoryList');
    if (operationHistory) operationHistory.innerHTML = (overview.operationHistory || []).length ? overview.operationHistory.map(item => `<li><span class="sync-history-dot ${item.status === 'sincronizada' ? 'online' : item.status === 'falhou' ? 'error' : 'pending'}"></span><span><b>${escapeHtml(item.type)} · ${escapeHtml(item.status)}</b><small>${new Date(item.at).toLocaleString('pt-PT')} · ID ${escapeHtml(item.id)} · ${Number(item.attempts || 0)} tentativa(s)${item.category ? ` · ${escapeHtml(item.category)}` : ''}${item.error ? ` · ${escapeHtml(item.error)}` : ''}</small></span></li>`).join('') : '<li>Sem operações registadas.</li>';
    if (conflict) { conflict.hidden = !overview.conflict; conflict.textContent = overview.conflict ? `Existe um conflito por rever. Revisão base: ${overview.conflict.baseRevision ?? '—'} · revisão remota: ${overview.conflict.remoteRevision ?? '—'}. As versões continuam preservadas.` : ''; }
  }
}
function cloudUserForProfile(profile, authUser) {
  const cloudUserId = profile?.id || authUser?.id || currentUser?.cloudUserId;
  if (!cloudUserId) return currentUser;
  let user = data.users.find(item => item.cloudUserId === cloudUserId);
  if (!user && profile) user = data.users.find(item => item.name === profile.full_name && item.role === profile.role && (!profile.location_id || item.locationId === profile.location_id));
  if (!user && profile) user = data.users.find(item => item.role === profile.role && (!profile.location_id || item.locationId === profile.location_id));
  if (!user && profile) {
    user = normaliseUser({ id: `cloud_${cloudUserId}`, name: profile.full_name, initials: cloudInitials(profile.full_name), role: profile.role, locationId: profile.location_id || currentLocationId(), active: true, pin: '0000', pinMustChange: false }, currentLocationId());
    data.users.push(user);
  }
  if (user && profile) Object.assign(user, { cloudUserId, name: profile.full_name || user.name, initials: user.initials || cloudInitials(profile.full_name), role: normaliseRole(profile.role), locationId: profile.location_id || user.locationId, active: profile.active !== false, pinMustChange: false });
  return user || currentUser;
}
function replaceDataFromCloud(remote, profile, authUser) {
  const cloudUserId = profile?.id || authUser?.id || currentUser?.cloudUserId;
  const preferredLocationId = data?.settings?.activeLocationId;
  if (preferredLocationId && remote?.settings && Array.isArray(remote.locations) && remote.locations.some(location => location.id === preferredLocationId && location.active)) remote.settings.activeLocationId = preferredLocationId;
  data = normaliseData(remote);
  currentUser = cloudUserForProfile(profile, authUser);
  if (!profile && cloudUserId) currentUser = data.users.find(user => user.cloudUserId === cloudUserId) || currentUser || getSessionUser();
  if (currentUser) { localStorage.setItem(USER_SESSION, currentUser.id); sessionLocked = false; pinChangeRequired = false; }
  localStorage.setItem(STORE, JSON.stringify(data));
  applyBrandTheme();
  $('#companyName').textContent = data.settings.company;
  renderAccountButton(); applyRoleInterface();
  if (currentUser && canAccessView('modules')) showView('modules'); else renderAll();
  if (isAdministrator() && window.VendaMaisCloud?.connected?.()) window.VendaMaisCloud.discountRequests().then(rows => { const badge = $('#discountInboxCount'); if (badge) badge.textContent = String(rows.length); }).catch(() => {});
}
function mergeCloudSale(sale) {
  if (!sale?.id) return;
  const index = data.sales.findIndex(item => item.id === sale.id);
  if (index >= 0) data.sales[index] = normaliseSale(sale, data.customers); else data.sales.push(normaliseSale(sale, data.customers));
  localStorage.setItem(STORE, JSON.stringify(data));
  renderAll();
}
function cloudBootstrapModal() {
  openModal(`${modalHeader('Criar empresa online', 'Defina o nome e a identidade visual antes de ligar lojas, produtos e vendas à base central.')}<form id="cloudBootstrapForm"><div class="modal-form"><label class="full">Nome da empresa<input name="company" required value="${escapeHtml(data.settings.company || '')}" /></label><label class="full">NIF<input name="nif" value="${escapeHtml(data.settings.nif || '')}" /></label><div class="full">${themePickerHtml('themeId', data.settings.themeId, 'Cores da sua empresa', 'Escolha uma combinação profissional. Poderá alterá-la mais tarde nas Definições.')}</div></div><p class="modal-note">Depois desta etapa, cada venda confirmada será registada no livro central. Os PINs locais não são enviados: o acesso online usa a conta de e-mail e palavra-passe.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Criar e sincronizar</button></div></form>`);
  $('#cloudBootstrapForm').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const previousData = data;
    const clean = blankData();
    clean.settings.company = String(values.company || '').trim();
    clean.settings.nif = String(values.nif || '').trim();
    clean.settings.themeId = brandTheme(values.themeId).id;
    data = normaliseData(clean); currentUser = getSessionUser(); cart = [];
    applyBrandTheme();
    try {
      await window.VendaMaisCloud.bootstrap(values.company, values.nif);
      saveData({ skipCloudSync: true }); $('#companyName').textContent = data.settings.company;
      closeModal(); renderAll(); notify('Empresa criada vazia. Introduza os seus próprios dados para começar.');
    } catch (error) {
      data = previousData; currentUser = getSessionUser(); applyBrandTheme();
      notify(error.message || 'Não foi possível criar a empresa online.');
    }
  });
}
function cloudNoProfileModal() {
  openModal(`${modalHeader('Conta sem empresa atribuída', 'Os vendedores não criam lojas nem escolhem empresas.')}<p class="modal-note">Peça ao administrador para criar um convite para <b>este mesmo e-mail</b>, já com a loja e função correctas. Depois entre novamente e o sistema abre automaticamente os produtos e a loja preparados para si.</p><p class="modal-note">Só quem é realmente proprietário de um novo negócio deve usar a opção de registar empresa abaixo. Uma empresa criada por engano permanece isolada e não mistura dados com outra empresa.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button><button class="btn primary" id="createCloudCompany" type="button">Sou proprietário: registar empresa</button></div>`);
  $('#createCloudCompany').addEventListener('click', cloudBootstrapModal);
}
function cloudAccessRequestModal() {
  const defaultName = currentUser?.name && currentUser.name !== 'Administrador' ? currentUser.name : '';
  openModal(`${modalHeader('Pedir acesso à empresa', 'Crie a conta com o seu e-mail, indique a empresa e aguarde a aprovação do administrador.')}<form id="cloudAccessRequestForm"><div class="modal-form"><label class="full">Nome completo<input name="fullName" required value="${escapeHtml(defaultName)}" /></label><label class="full">NIF da empresa<input name="companyNif" required placeholder="Ex.: 5000048151" /></label></div><p class="modal-note">O administrador recebe o pedido, escolhe a sua loja e define se será vendedor, gerente ou administrador.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Enviar pedido</button></div></form>`);
  $('#cloudAccessRequestForm').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await window.VendaMaisCloud.requestAccess(values.companyNif, values.fullName); closeModal(); notify('Pedido enviado. Aguarde a aprovação do administrador.'); }
    catch (error) { notify(error.message || 'Não foi possível enviar o pedido.'); }
  });
}
async function cloudAccessManagementModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem aprovar acessos.');
  try {
    const [requests, invitations] = await Promise.all([window.VendaMaisCloud.accessRequests(), window.VendaMaisCloud.invitations()]); const locations = activeLocations();
    const rows = requests.length ? requests.map(request => `<form class="access-request-row" data-request-id="${request.id}"><div><b>${escapeHtml(request.full_name)}</b><span>Pedido em ${fullDate(request.requested_at)}</span></div><select name="role"><option>Vendedor</option><option>Gerente</option><option>Administrador</option></select><select name="locationId">${options(locations, currentLocationId(), location => location.name)}</select><div class="access-request-actions"><button class="action-btn" type="submit" name="decision" value="reject">Recusar</button><button class="btn primary" type="submit" name="decision" value="approve">Aprovar</button></div></form>`).join('') : '<div class="empty-state">Não há pedidos de acesso pendentes.</div>';
    const invitationRows = invitations.length ? invitations.map(invitation => `<div class="access-request-row"><div><b>${escapeHtml(invitation.full_name)}</b><span>${escapeHtml(invitation.email)} · ${escapeHtml(invitation.role)} · ${escapeHtml(locationName(invitation.location_id))}</span></div><div><b>${escapeHtml(invitation.status)}</b><span>${invitation.status === 'Pendente' ? `Expira ${fullDate(invitation.expires_at)}` : `Criado ${fullDate(invitation.created_at)}`}</span></div></div>`).join('') : '<div class="empty-state">Ainda não foram enviados convites.</div>';
    openModal(`${modalHeader('Acessos online', 'Crie o convite antes: o vendedor só encontra a loja e os produtos que lhe atribuir.')}<section class="access-section"><div class="panel-head"><div><h3>Convites criados por si</h3><p>O e-mail convidado cria a própria palavra-passe e entra directamente na loja indicada.</p></div><button class="btn primary" id="cloudInviteStaff" type="button">＋ Convidar colaborador</button></div><div class="access-request-list">${invitationRows}</div></section><section class="access-section"><div class="panel-head"><div><h3>Pedidos antigos</h3><p>Use apenas para contas criadas antes desta actualização.</p></div></div><div class="access-request-list">${rows}</div></section><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Fechar</button></div>`);
    $('#cloudInviteStaff')?.addEventListener('click', cloudInviteStaffModal);
    $$('.access-request-row').forEach(form => form.addEventListener('submit', async event => {
      event.preventDefault(); const values = Object.fromEntries(new FormData(form).entries()); const approve = event.submitter?.value === 'approve';
      try { await window.VendaMaisCloud.reviewAccess(form.dataset.requestId, values.role, values.locationId, approve); notify(approve ? 'Acesso aprovado.' : 'Pedido recusado.'); cloudAccessManagementModal(); }
      catch (error) { notify(error.message || 'Não foi possível actualizar o acesso.'); }
    }));
  } catch (error) { notify(error.message || 'Não foi possível carregar os pedidos de acesso.'); }
}
function cloudInviteStaffModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem convidar colaboradores.');
  const locations = activeLocations();
  if (!locations.length) return notify('Crie primeiro uma loja activa para atribuir ao vendedor.');
  openModal(`${modalHeader('Convidar colaborador', 'Defina a loja agora. O vendedor apenas cria a palavra-passe no e-mail que indicar.')}<form id="cloudInviteStaffForm"><div class="modal-form"><label class="full">Nome completo<input name="fullName" required placeholder="Ex.: Maria João" /></label><label class="full">E-mail do colaborador<input name="email" type="email" required autocomplete="email" placeholder="maria@exemplo.com" /></label><label>Função<select name="role"><option>Vendedor</option><option>Gerente</option>${isAdministrator() ? '<option>Administrador</option>' : ''}</select></label><label>Loja atribuída<select name="locationId">${options(locations, currentLocationId(), location => `${location.name} · ${location.type}`)}</select></label></div><p class="modal-note">Diga ao colaborador para abrir este mesmo VendaMais e criar a conta usando exactamente este e-mail. Após confirmar o e-mail e entrar, a loja e os produtos surgem automaticamente.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Criar convite</button></div></form>`);
  $('#cloudInviteStaffForm').addEventListener('submit', async event => {
    event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await window.VendaMaisCloud.inviteStaff(values.email, values.fullName, values.role, values.locationId); closeModal(); notify('Convite criado. O colaborador já pode criar a conta com este e-mail.'); cloudAccessManagementModal(); }
    catch (error) { notify(error.message || 'Não foi possível criar o convite.'); }
  });
}
async function cloudBackupModal() {
  if (!canManage()) return notify('Apenas administradores e gerentes podem consultar cópias online.');
  try {
    const backups = await window.VendaMaisCloud.backups();
    const rows = backups.length ? backups.map(item => `<div class="audit-row"><div><b>Cópia central</b><span>Estado geral guardado no Supabase · ID ${escapeHtml(String(item.id).slice(0, 8))}</span></div><div class="backup-row-actions"><small>${fullDate(item.created_at)}</small><button class="btn secondary" type="button" data-preview-cloud-backup="${escapeHtml(item.id)}">Analisar</button></div></div>`).join('') : '<div class="empty-state">Ainda não há cópias online. A primeira venda ou alteração sincronizada cria uma.</div>';
    openModal(`${modalHeader('Cópias automáticas online', 'Analise uma cópia antes de a preparar para recuperação.')}<div class="audit-list">${rows}</div><p class="modal-note">A cópia central contém o estado geral e o livro de vendas reconstituído até à data registada. Alterações posteriores feitas em vendas antigas não têm histórico de versões nesta cópia. A análise não altera dados. O descarregamento não altera nem recupera os dados; apenas prepara um ficheiro para o fluxo de restauro local.</p><div class="modal-footer"><button class="btn primary" type="button" data-close-modal>Fechar</button></div>`);
  } catch (error) { notify(error.message || 'Não foi possível carregar as cópias online.'); }
}
async function previewCloudBackup(backupId, button) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem analisar cópias online.');
  try {
    if (button) button.disabled = true;
    const remote = await window.VendaMaisCloud.backupDetails(backupId);
    const candidate = remote.state;
    validateBackupPayload(candidate);
    const warnings = assessBackupRestore(candidate, data);
    const summarySections = ['products', 'sales', 'purchases', 'customers', 'suppliers', 'movements', 'expenses', 'receipts', 'journalEntries', 'cashSessions', 'employees', 'assets', 'contracts'];
    const summary = summarySections.filter(key => Array.isArray(candidate[key]) && candidate[key].length).map(key => `${candidate[key].length} ${key}`).join(' · ') || 'Sem registos nas secções resumidas';
    const company = String(candidate.settings?.company || 'Empresa sem nome');
    const warningsMarkup = warnings.length
      ? `<div class="backup-restore-warning"><b>Atenção: diferenças em relação a este dispositivo</b><p>${warnings.map(escapeHtml).join('<br>')}</p></div>`
      : '<div class="backup-restore-ok">A estrutura passou na validação e não foram detectados alertas de volume.</div>';
    recordBackupAudit('Análise de cópia online', 'success', remote.id, `Cópia criada em ${remote.createdAt || 'data não indicada'}.`);
    const historicalNote = 'As vendas foram reconstituídas do livro central pela data de ocorrência. Alterações posteriores feitas em vendas antigas não têm versões históricas; por isso, esta cópia pode não representar exactamente o estado de cada venda no momento em que foi criada.';
    openModal(`${modalHeader('Análise da cópia online', 'Esta análise é apenas de leitura. Nenhum dado será substituído.')}<div class="audit-list"><div class="audit-row"><div><b>Empresa</b><span>${escapeHtml(company)}</span></div></div><div class="audit-row"><div><b>Data da cópia</b><span>${escapeHtml(fullDate(remote.createdAt))}</span></div></div><div class="audit-row"><div><b>Conteúdo</b><span>${Number(candidate.products?.length || 0)} produtos · ${Number(candidate.sales?.length || 0)} vendas · ${Number(candidate.purchases?.length || 0)} compras</span><span>${escapeHtml(summary)}</span></div></div><div class="audit-row"><div><b>Identificador</b><span>${escapeHtml(String(remote.id))}</span></div></div></div>${warningsMarkup}<div class="backup-restore-warning"><b>Limitação histórica das vendas</b><p>${escapeHtml(historicalNote)}</p></div><p class="modal-note">Para recuperar esta cópia com segurança: descarregue o ficheiro, volte a Definições → Cópia de segurança → Restaurar cópia e seleccione o JSON descarregado. O processo existente verificará o checksum, guardará uma cópia local actual e pedirá confirmação antes de substituir os dados. A recuperação é local; não escreve automaticamente no Supabase.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="button" data-download-cloud-backup="${escapeHtml(remote.id)}">Descarregar cópia para recuperação</button></div>`);
  } catch (error) {
    recordBackupAudit('Análise de cópia online', 'failure', backupId, error.message || 'Falha na análise online');
    notify(error.message || 'Não foi possível analisar esta cópia online.');
  } finally { if (button) button.disabled = false; }
}
async function downloadCloudBackup(backupId, button) {
  if (!canManage()) return notify('Apenas administradores e gerentes podem descarregar cópias online.');
  try {
    if (button) button.disabled = true;
    const remote = await window.VendaMaisCloud.backupDetails(backupId);
    const payload = remote.state;
    payload.backupInfo = {
      format: 'VendaMais Backup', version: 1, createdAt: remote.createdAt,
      source: 'Supabase business_backups', cloudBackupId: remote.id,
      cloudSalesCount: remote.salesCount,
      pinPolicy: 'PINs não incluídos; cada utilizador deverá definir um novo PIN.',
      limitations: 'As vendas foram reconstituídas do livro central até à data da cópia. Alterações posteriores a vendas antigas não possuem histórico de versões nesta cópia.'
    };
    const checksum = await calculateBackupPayloadChecksum(payload);
    payload.backupInfo.integrity = { algorithm: 'SHA-256', checksum, scope: 'payload-json' };
    const stamp = String(remote.createdAt || '').slice(0, 10) || dateISO();
    download(`vendamais-copia-online-${stamp}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    recordBackupAudit('Descarga de cópia online', 'success', remote.id, `${remote.salesCount} vendas; checksum SHA-256 preparado.`);
    notify(`Cópia online descarregada e verificada. ${remote.salesCount} vendas incluídas.`);
  } catch (error) {
    recordBackupAudit('Descarga de cópia online', 'failure', backupId, error.message || 'Falha na descarga online');
    notify(error.message || 'Não foi possível descarregar a cópia online.');
  } finally { if (button) button.disabled = false; }
}
function cloudModal() {
  const cloud = window.VendaMaisCloud; const config = cloud.config?.(); const connected = cloud.connected?.();
  const setup = !config ? `<form id="cloudConfigForm"><div class="modal-form"><label class="full">Endereço do projecto Supabase<input name="url" type="url" required placeholder="https://seu-projecto.supabase.co" /></label><label class="full">Chave pública anon<input name="anonKey" required autocomplete="off" placeholder="sb_publishable_… ou eyJ…" /></label></div><p class="modal-note">Crie primeiro o projecto Supabase e execute o ficheiro <b>supabase/schema.sql</b>. A chave anon é pública por desenho; nunca cole aqui a chave service_role.</p><div class="modal-footer"><button class="btn secondary" type="button" data-close-modal>Cancelar</button><button class="btn primary" type="submit">Guardar ligação</button></div></form>` : '';
  const login = config && !connected ? `<form id="cloudLoginForm"><div class="modal-form"><label class="full">E-mail<input name="email" type="email" required autocomplete="email" /></label><label class="full">Palavra-passe<input name="password" type="password" required autocomplete="current-password" minlength="8" /></label></div><p class="modal-note">Use o seu e-mail próprio. Se o administrador já lhe criou um convite, a sua loja, função e produtos aparecem automaticamente depois de confirmar o e-mail e entrar.</p><div class="modal-footer"><button class="btn secondary" id="clearCloudConfig" type="button">Alterar ligação</button><button class="btn secondary" name="mode" value="signup" type="submit">Criar conta</button><button class="btn primary" name="mode" value="signin" type="submit">Entrar</button></div></form>` : '';
  const online = connected ? `<p class="modal-note">${escapeHtml(cloud.status().message)}. Esta conta pode consultar os dados partilhados da empresa.</p><div class="modal-footer">${canManage() ? '<button class="btn secondary" id="cloudBackups" type="button">Cópias online</button><button class="btn secondary" id="cloudAccessManagement" type="button">Gerir acessos</button>' : ''}<button class="btn secondary" id="cloudSignOut" type="button">Terminar sessão online</button><button class="btn primary" type="button" data-close-modal>Fechar</button></div>` : '';
  const cloudModalContent = connected
    ? `${modalHeader('Dados online', 'Empresa ligada à base central.')} ${online}`
    : `<div class="account-login-layout"><section class="account-login-brand"><div class="account-login-logo"><span class="brand-mark">V</span><span>Venda<strong>Mais</strong></span></div><span class="account-login-kicker">GESTÃO EMPRESARIAL INTELIGENTE</span><h2>O seu negócio, sob controlo.</h2><p>Entre na sua empresa e mantenha lojas, equipas e operações ligadas.</p><div class="account-login-decoration" aria-hidden="true"><i></i><i></i><i></i></div><small>VendaMais ERP · ${new Date().getFullYear()}</small></section><section class="account-login-panel">${modalHeader(config ? 'Aceder à sua empresa' : 'Ligar o VendaMais', config ? 'Entre com o e-mail e a palavra-passe da sua conta.' : 'Configure a ligação segura à base de dados da empresa.', false)} ${setup || login}</section></div>`;
  openModal(cloudModalContent);
  if (!connected) { $('#modal').classList.add('account-login-modal'); $('#modalBackdrop').classList.add('is-fullscreen-login'); }
  const configForm = $('#cloudConfigForm');
  if (configForm) configForm.addEventListener('submit', async event => { event.preventDefault(); const values = Object.fromEntries(new FormData(configForm).entries()); try { await cloud.configure(values.url, values.anonKey); cloudModal(); } catch (error) { notify(error.message || 'Não foi possível guardar a ligação.'); } });
  const loginForm = $('#cloudLoginForm');
  if (loginForm) {
    loginForm.insertAdjacentHTML('beforeend', '<button class="text-btn" id="forgotCloudPassword" type="button">Esqueci a palavra-passe</button>');
    loginForm.addEventListener('submit', async event => { event.preventDefault(); const button = event.submitter; const values = Object.fromEntries(new FormData(loginForm).entries()); try { const result = await cloud.signIn(values.email, values.password, button?.value === 'signup'); if (result.emailConfirmationRequired) return notify('Confirme o e-mail e depois entre.'); if (result.needsBootstrap) return cloudNoProfileModal(); closeModal(); notify(result.invitationAccepted ? 'Convite aceite. A sua loja está pronta para vender.' : 'Sessão online iniciada.'); } catch (error) { notify(error.message || 'Não foi possível iniciar sessão.'); } });
    $('#forgotCloudPassword').addEventListener('click', async () => { const email = loginForm.elements.email.value.trim(); if (!email) return notify('Indique primeiro o seu e-mail.'); try { await cloud.resetPassword(email); notify('Enviámos a ligação para redefinir a palavra-passe.'); } catch (error) { notify(error.message || 'Não foi possível iniciar a recuperação.'); } });
  }
  $('#clearCloudConfig')?.addEventListener('click', () => { if (confirm('Remover a ligação deste navegador? A base online não será apagada.')) { cloud.clearConfig(); cloudModal(); } });
  $('#cloudSignOut')?.addEventListener('click', async () => { await cloud.signOut(); sessionLocked = true; cloudModal(); });
  $('#cloudAccessManagement')?.addEventListener('click', cloudAccessManagementModal);
  $('#cloudBackups')?.addEventListener('click', cloudBackupModal);
}

window.VendaMaisCloud?.setHooks({ getData: () => data, replaceData: replaceDataFromCloud, mergeSale: mergeCloudSale, onDiscountRequest: handleDiscountRequestUpdate, onStatus: updateCloudUi, onPending: () => updateCloudUi() });
window.addEventListener('online', async () => { try { const cloud = window.VendaMaisCloud; await cloud?.flushPendingBackupAudit?.(); if (cloud?.flushPendingState) await cloud.flushPendingState(); await cloud?.flushPendingSales?.(); notify('Ligação restaurada. A sincronização foi retomada.'); } catch { notify('Ligação restaurada, mas algumas operações continuam pendentes. Verifique o estado da sincronização.'); } });
window.addEventListener('offline', () => { if (window.VendaMaisCloud?.connected?.()) notify('Sem internet. As próximas vendas ficam pendentes neste equipamento até a ligação voltar.'); });

document.addEventListener('click', event => {
  const clearExpensesButton = event.target.closest('#clearFalseExpenses'); if (clearExpensesButton) { if (!isAdministrator() || !window.VendaMaisCloud?.connected?.()) return notify('Esta operação exige sessão online de administrador.'); if (!confirm('Confirma reiniciar o Diário Financeiro? Serão apagadas as vendas e despesas de teste, os respectivos lançamentos e recibos. Produtos, quantidades actuais do stock, movimentos de inventário, compras, clientes e fornecedores serão preservados. Esta operação não pode ser desfeita.')) return; clearExpensesButton.disabled = true; window.VendaMaisCloud.resetFinancialDiary().then(result => { notify(`Diário reiniciado: ${result?.removed_sales ?? 0} vendas e ${result?.removed_expenses ?? 0} despesas removidas. Produtos e stock preservados.`); renderAll(); }).catch(error => notify(error.message || 'Não foi possível limpar as despesas.')).finally(() => { clearExpensesButton.disabled = false; }); return; }
  if (event.target.closest('#requestProductDiscount')) return requestProductDiscountModal();
  if (event.target.closest('#discountInboxButton')) return discountApprovalModal();
  const discountReview = event.target.closest('[data-discount-review]'); if (discountReview) { const id = discountReview.dataset.id; const approve = discountReview.dataset.discountReview === 'approve'; const rejectionNote = approve ? '' : prompt('Indique o motivo da rejeição:'); if (!approve && rejectionNote === null) return; const note = approve ? '' : (rejectionNote.trim() || 'Pedido rejeitado pelo administrador'); window.VendaMaisCloud.reviewDiscountRequest(id, approve, note).then(() => { notify(approve ? 'Desconto aprovado. O vendedor foi notificado.' : 'Pedido rejeitado. O vendedor foi notificado.'); return window.VendaMaisCloud.discountRequests(); }).then(rows => { const host = $('#discountRequestsList'); if (host) { host.innerHTML = rows.length ? rows.map(request => `<article class="discount-request-card"><b>${escapeHtml(request.product_name)}</b><p>${escapeHtml(request.requester_name || 'Vendedor')} · ${number(request.discount_percent)}% · ${money(request.discount_value)}</p><p>${escapeHtml(request.reason)}</p><div class="inline-actions"><button class="btn primary" data-discount-review="approve" data-id="${request.id}">Aprovar</button><button class="btn secondary" data-discount-review="reject" data-id="${request.id}">Rejeitar</button></div></article>`).join('') : '<div class="empty-state">Não existem pedidos de desconto pendentes.</div>'; } const count = $('#discountInboxCount'); if (count) count.textContent = String(rows.length); }).catch(error => notify(error.message || 'Não foi possível processar o pedido.')); return; }
  const accountTab=event.target.closest('[data-account-tab]'); if(accountTab){const key=accountTab.dataset.accountTab;$$('[data-account-tab]').forEach(button=>button.classList.toggle('active',button===accountTab));$$('[data-account-panel]').forEach(panel=>{const active=panel.dataset.accountPanel===key;panel.classList.toggle('active',active);});return;}
  const reportTab=event.target.closest('[data-report-tab]'); if(reportTab){const key=reportTab.dataset.reportTab;$$('[data-report-tab]').forEach(button=>button.classList.toggle('active',button===reportTab));$$('[data-report-pane]').forEach(pane=>{const active=pane.dataset.reportPane===key;pane.hidden=!active;pane.classList.toggle('active',active);});return;}
  const moduleToggle = event.target.closest('[data-module-toggle]'); if (moduleToggle) return toggleCompanyModule(moduleToggle.dataset.moduleToggle);
  const moduleButton = event.target.closest('[data-module-open]'); if (moduleButton) return openModule(moduleButton.dataset.moduleOpen);
  if (event.target.closest('#newRestaurantTable')) return restaurantTableModal();
  const restaurantOrderButton = event.target.closest('[data-restaurant-order]'); if (restaurantOrderButton) return restaurantOrderModal(restaurantOrderButton.dataset.restaurantOrder);
  const restaurantTableStatus = event.target.closest('[data-table-status]'); if (restaurantTableStatus) return toggleRestaurantTableStatus(restaurantTableStatus.dataset.tableStatus);
  const orderStateButton = event.target.closest('[data-order-state]'); if (orderStateButton) return updateRestaurantOrder(orderStateButton.dataset.orderId, orderStateButton.dataset.orderState);
  const nav = event.target.closest('.nav-link'); if (nav) return showView(nav.dataset.view);
  const go = event.target.closest('[data-go]'); if (go) return showView(go.dataset.go);
  if (event.target.closest('#menuToggle')) return $('#sidebar').classList.toggle('open');
  if (event.target.closest('#quickSale')) return showView('pos');
  if (event.target.closest('#cloudStatus')) return cloudModal();
  if (event.target.closest('#accountButton')) return accountModal();
  if (event.target.closest('#lockSession')) return lockSession();
  if (event.target.closest('[data-close-modal]') || event.target === $('#modalBackdrop')) return closeModal();
  const add = event.target.closest('[data-add-product]'); if (add) return addToCart(add.dataset.addProduct);
  const cartChange = event.target.closest('[data-cart-change]'); if (cartChange) return changeCart(cartChange.dataset.cartChange, Number(cartChange.dataset.change));
  if (event.target.closest('#clearCart')) { if (cart.length) { cart = []; renderCart(); notify('Venda actual limpa.'); } return; }
  if (event.target.closest('#newProduct')) return productModal();
  const productAction = event.target.closest('[data-product-action]'); if (productAction) return productModal(productById(productAction.dataset.id));
  if (event.target.closest('#newAdjustment')) return adjustmentModal();
  if (event.target.closest('#newInventoryCount')) return inventoryCountModal();
  if (event.target.closest('#newTransfer')) return transferModal();
  if (event.target.closest('#newCustomer')) return contactModal('customer');
  if (event.target.closest('#quickNewCustomer')) return contactModal('customer', null, customer => { renderPos(); $('#saleCustomer').value = customer.id; renderSaleCustomerInfo(); });
  if (event.target.closest('#editSaleCustomer')) { const customer = customerById($('#saleCustomer').value); if (customer) return contactModal('customer', customer, saved => { renderPos(); $('#saleCustomer').value = saved.id; renderSaleCustomerInfo(); }); }
  const customerAction = event.target.closest('[data-customer-action]'); if (customerAction) { const customer = customerById(customerAction.dataset.id); return customerAction.dataset.customerAction === 'receive' ? receivePaymentModal(customer) : contactModal('customer', customer); }
  if (event.target.closest('#newSupplier')) return contactModal('supplier');
  const supplierAction = event.target.closest('[data-supplier-action]'); if (supplierAction) return contactModal('supplier', supplierById(supplierAction.dataset.id));
  if (event.target.closest('#newPurchase')) return purchaseModal();
  if (event.target.closest('#newPurchaseOrder')) return purchaseOrderModal();
  const receiveOrderButton=event.target.closest('[data-order-receive]'); if(receiveOrderButton)return receivePurchaseOrderModal((data.purchaseOrders||[]).find(order=>order.id===receiveOrderButton.dataset.orderReceive));
  if (event.target.closest('#suggestPurchase')) { const low = data.products.filter(product => stockAt(product) <= product.minStock); return low.length ? purchaseModal(low) : notify('Nenhum produto está abaixo do limite de reposição neste local.'); }
  const purchaseAction = event.target.closest('[data-purchase-action]'); if (purchaseAction) return supplierPaymentModal(data.purchases.find(purchase => purchase.id === purchaseAction.dataset.id));
  const debtAction = event.target.closest('[data-debt-action]'); if (debtAction) { const item = data[debtAction.dataset.debtAction === 'sale' ? 'sales' : debtAction.dataset.debtAction === 'purchase' ? 'purchases' : 'expenses']?.find(row => row.id === debtAction.dataset.id); if (debtAction.dataset.debtAction === 'sale') return receivePaymentModal(customerById(item?.customerId) || { id: item?.customerId, name: saleCustomerName(item) }); if (debtAction.dataset.debtAction === 'purchase') return supplierPaymentModal(item); return expensePaymentModal(item); }
  const expenseEdit = event.target.closest('[data-expense-edit]'); if (expenseEdit) return editExpenseClassificationModal(data.expenses.find(expense => expense.id === expenseEdit.dataset.id));
  const expenseAction = event.target.closest('[data-expense-action]'); if (expenseAction) return expensePaymentModal(data.expenses.find(expense => expense.id === expenseAction.dataset.id));
  if (event.target.closest('#cashPrimaryAction')) return currentCashSession() ? cashCloseModal() : cashOpenModal();
  if (event.target.closest('#cashMovement')) return cashMovementModal();
  if (event.target.closest('#treasuryOpening')) return treasuryOpeningModal();
  if (event.target.closest('#treasuryMovement')) return treasuryMovementModal();
  if (event.target.closest('#treasuryReconcile')) return treasuryReconciliationModal();
  if (event.target.closest('#treasuryTransfer')) return treasuryTransferModal();
  const cashRequestAction = event.target.closest('[data-cash-request]'); if (cashRequestAction) return decideCashMovementRequest(cashRequestAction.dataset.id, cashRequestAction.dataset.cashRequest);
  if (event.target.closest('#productsScrollUp')) return scrollProducts(-1);
  if (event.target.closest('#productsScrollDown')) return scrollProducts(1);
  const documentAction = event.target.closest('[data-document-action]'); if (documentAction) { const sale = data.sales.find(item => item.id === documentAction.dataset.id); if (!canAccessDocument(sale)) return notify('Não tem permissão para consultar este documento.'); if (documentAction.dataset.documentAction === 'return') return returnSaleModal(sale); if (documentAction.dataset.documentAction === 'fiscal-register') { if (!canManage()) return notify('Apenas Administrador/Gerente pode preparar este registo.'); if (!window.VendaMaisCloud?.connected?.()) return notify('A preparação fiscal exige ligação online activa e as migrações das Etapas 2 e 3 aplicadas.'); documentAction.disabled = true; window.VendaMaisCloud.createFiscalRecord(sale, { company: data.settings.company, nif: data.settings.nif, phone: data.settings.phone, email: data.settings.email, address: data.settings.address }, { id: sale.locationId || '', name: locationName(sale.locationId) }).then(record => notify(`${record.existing ? 'O registo interno já existia' : 'Registo interno criado'} para ${record.internal_reference}. Estado: preparação interna; sem validade fiscal AGT.`)).catch(error => notify(`Não foi possível criar o registo: ${error.message || 'erro de comunicação'}`)).finally(() => { documentAction.disabled = false; }); return; } return printReceipt(sale); }
  if (event.target.closest('#exportDocuments')) return exportDocuments();
  if (event.target.closest('#manageLocations')) return locationsModal();
  if (event.target.closest('#newLocation')) return locationModal();
  const editLocation = event.target.closest('[data-edit-location]'); if (editLocation) return locationModal(locationById(editLocation.dataset.editLocation));
  if (event.target.closest('#manageUsers')) return usersModal();
  if (event.target.closest('#viewAudit')) return auditModal();
  if (event.target.closest('#retryPendingSync')) {
    const button = event.target.closest('#retryPendingSync');
    button.disabled = true;
    window.VendaMaisCloud?.retryPendingOperations?.().then(result => {
      if (result?.ok) notify('Todas as operações pendentes foram sincronizadas.');
      else notify(result?.reason || 'Algumas operações continuam pendentes. Consulte os detalhes da sincronização.');
      updateCloudUi(window.VendaMaisCloud?.status?.());
    }).catch(error => notify(error.message || 'Não foi possível repetir a sincronização.')).finally(() => { button.disabled = false; });
    return;
  }
  if (event.target.closest('#viewCompanyDevices')) return companyDevicesModal();
  if (event.target.closest('#manageCloud')) return cloudModal();
  if (event.target.closest('#manageIntegrations')) return integrationsModal();
  if (event.target.closest('#newUser')) return userModal();
  if (event.target.closest('#changeOwnPin')) return changePinModal(currentUser);
  const editUser = event.target.closest('[data-edit-user]'); if (editUser) return userModal(userById(editUser.dataset.editUser));
  if (event.target.closest('#newLogisticsDelivery')) return logisticsDeliveryModal();
  if (event.target.closest('#newContract')) return contractModal();
  if (event.target.closest('#newAsset')) return assetModal();
  const assetMaintain = event.target.closest('[data-asset-maintain]'); if (assetMaintain) return assetMaintenanceModal(assetMaintain.dataset.assetMaintain);
  const assetStatus = event.target.closest('[data-asset-status]'); if (assetStatus) return assetStatusModal(assetStatus.dataset.assetStatus);
  const contractRenew = event.target.closest('[data-contract-renew]'); if (contractRenew) return renewContract(contractRenew.dataset.contractRenew);
  const contractClose = event.target.closest('[data-contract-close]'); if (contractClose) return closeContract(contractClose.dataset.contractClose);
  const deliveryNext = event.target.closest('[data-delivery-next]'); if (deliveryNext) { const row=(data.deliveries||[]).find(x=>x.id===deliveryNext.dataset.deliveryNext); const next=({'Planeada':'Em preparação','Em preparação':'Em trânsito','Em trânsito':'Entregue'})[row?.status]; if(next) updateDeliveryStatus(row.id,next); return; }
  const deliveryFail = event.target.closest('[data-delivery-fail]'); if (deliveryFail) return updateDeliveryStatus(deliveryFail.dataset.deliveryFail,'Não entregue');
  if (event.target.closest('#hrNewEmployee')) return hrEmployeeModal();
  const hrEdit=event.target.closest('[data-hr-edit]'); if(hrEdit) return hrEmployeeModal(data.employees.find(x=>x.id===hrEdit.dataset.hrEdit));
  const hrAttend=event.target.closest('[data-hr-attend]'); if(hrAttend) return hrRecordModal(data.employees.find(x=>x.id===hrAttend.dataset.hrAttend),'attendance');
  const hrPay=event.target.closest('[data-hr-pay]'); if(hrPay) return hrRecordModal(data.employees.find(x=>x.id===hrPay.dataset.hrPay),'payment');
  if (event.target.closest('#finishSale')) return saleModal();
  if (event.target.closest('#newExpense')) return expenseModal();
  if (event.target.closest('#applyReport')) return renderReports();
  if (event.target.closest('#applyAccounting')) return renderAccounting();
  if (event.target.closest('#saveOpeningBalances')) return saveOpeningBalances();
  if (event.target.closest('#clearOpeningBalances')) return clearOpeningBalances();
  if (event.target.closest('#prepareFiscalYearClose')) return prepareFiscalYearClose();
  if (event.target.closest('#exportReport')) return exportReportExcel();
  if (event.target.closest('#exportSaftDiagnostic')) return exportSaftDiagnostic();
  if (event.target.closest('#exportSaftXmlBlueprint')) return exportSaftXmlBlueprint();
  if (event.target.closest('#exportSaftAccountingJson')) return exportSaftAccounting('json');
  if (event.target.closest('#exportSaftAccountingCsv')) return exportSaftAccounting('csv');
  if (event.target.closest('#savePgcaMapping')) return savePgcaMapping();
  if (event.target.closest('#backupData')) return backup();
  if (event.target.closest('#automaticBackups')) return automaticBackupModal();
  if (event.target.closest('[data-backup-audit-history]')) return backupAuditHistoryModal();
  const cloudBackupPreview = event.target.closest('[data-preview-cloud-backup]'); if (cloudBackupPreview) return previewCloudBackup(cloudBackupPreview.dataset.previewCloudBackup, cloudBackupPreview);
  const cloudBackupDownload = event.target.closest('[data-download-cloud-backup]'); if (cloudBackupDownload) return downloadCloudBackup(cloudBackupDownload.dataset.downloadCloudBackup, cloudBackupDownload);
  const autoBackupPreview = event.target.closest('[data-preview-auto-backup]'); if (autoBackupPreview) return previewAutomaticBackup(autoBackupPreview.dataset.previewAutoBackup);
  const autoBackupRestore = event.target.closest('[data-restore-auto-backup-confirm]'); if (autoBackupRestore) return restoreAutomaticBackup(autoBackupRestore.dataset.restoreAutoBackupConfirm);
  const autoBackupDownload = event.target.closest('[data-download-auto-backup]'); if (autoBackupDownload) return downloadAutomaticBackup(autoBackupDownload.dataset.downloadAutoBackup);
  if (event.target.closest('#clearBusinessData')) return clearBusinessDataModal();
  if (event.target.closest('#resetDemo')) { if (!isAdministrator()) return notify('Apenas administradores podem repor dados de demonstração.'); if (confirm('Isto substitui todos os dados actuais pelos dados de demonstração. Continuar?')) { data = demoData(); currentUser = getSessionUser(); cart = []; sessionLocked = true; saveData(); $('#companyName').textContent = data.settings.company; renderAccountButton(); applyRoleInterface(); renderAll(); notify('Dados de demonstração repostos.'); accountModal(); } return; }
});
document.addEventListener('input', event => { if (event.target.id === 'productSearch') renderPosProducts(); if (event.target.id === 'saleDiscount') renderCart(); const table = event.target.dataset?.table; if (table === 'products') filterProducts(); if (table === 'customers') filterCustomers(); if (table === 'suppliers') filterSuppliers(); if (table === 'documents') filterDocuments(); });
document.addEventListener('change', event => { if (event.target.id === 'posCategory') renderPosProducts(); if (event.target.id === 'productCategoryFilter') filterProducts(); if (event.target.id === 'saleCustomer') renderSaleCustomerInfo(); if (event.target.id === 'documentStatusFilter') filterDocuments(); if (event.target.id === 'openingBalanceYear') renderAccounting(); if (event.target.id === 'accountingStart' || event.target.id === 'accountingEnd' || event.target.id === 'accountingLocation') renderAccounting(); if (event.target.id === 'activeLocationSelect') changeActiveLocation(event.target.value); if (event.target.id === 'reportLocationFilter' || event.target.id === 'sellerReportFilter') renderReports(); if (event.target.id === 'restoreData') restore(event.target.files[0]); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && $('#modalBackdrop').classList.contains('open')) closeModal(); });
window.addEventListener('resize', updateProductScrollControls);
$('#settingsForm').addEventListener('submit', event => { event.preventDefault(); if (!isAdministrator()) return notify('Apenas administradores podem alterar definições.'); const values = Object.fromEntries(new FormData(event.currentTarget).entries()); values.taxRate = Number(values.taxRate); values.stockLimit = Number(values.stockLimit); values.themeId = brandTheme(values.themeId).id; data.settings = { ...data.settings, ...values }; applyBrandTheme(); saveData(); $('#companyName').textContent = data.settings.company; notify('Definições e identidade visual guardadas.'); renderAll(); });

function initialize() {
  $('#topDate').textContent = new Intl.DateTimeFormat('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  applyBrandTheme(); $('#companyName').textContent = data.settings.company; renderAccountButton(); applyRoleInterface(); if (currentUser) showView(canAccessView('modules') ? 'modules' : (canAccessView('dashboard') ? 'dashboard' : 'pos')); updateCloudUi();
  if (window.VendaMaisCloud?.configured?.()) {
    window.VendaMaisCloud.prepare().then(result => { if (result?.needsBootstrap) return cloudNoProfileModal(); if (!result?.connected) cloudModal(); }).catch(() => cloudModal());
  } else accountModal();
}
initialize();
