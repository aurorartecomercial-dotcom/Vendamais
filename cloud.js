/* VendaMais — sincronização online via Supabase.
 * O navegador mantém uma cópia de trabalho para uso rápido, mas as vendas
 * são registadas num livro central antes de serem dadas como concluídas.
 */
window.VendaMaisCloud = (() => {
  const CONFIG_KEY = 'vendamais_cloud_config_v1';
  const PENDING_SALES_KEY = 'vendamais_pending_sales_v1';
  const PENDING_SALE_UPDATES_KEY = 'vendamais_pending_sale_updates_v1';
  const PENDING_STATE_KEY = 'vendamais_pending_state_changes_v1';
  const PENDING_BACKUP_AUDIT_KEY = 'vendamais_pending_backup_audit_v1';
  const SYNC_CONFLICT_KEY = 'vendamais_sync_conflict_v1';
  const SYNC_HISTORY_KEY = 'vendamais_sync_history_v1';
  const SYNC_OPERATION_HISTORY_KEY = 'vendamais_sync_operation_history_v1';
  const DEVICE_KEY = 'vendamais_sync_device_v1';
  let config = readConfig();
  let client = null;
  let companyId = '';
  let authUserId = '';
  let revision = null;
  let channel = null;
  let saveTimer = null;
  let saving = false;
  let saveAgain = false;
  let flushing = false;
  let flushingState = false;
  let deviceHeartbeatBusy = false;
  let recoveryBusy = false;
  // Evita duas chamadas simultâneas para a mesma venda nesta sessão.
  const inFlightSales = new Map();
  let recoveryListenersBound = false;
  let deviceHeartbeatTimer = null;
  let hooks = {};
  let currentStatus = { kind: config ? 'configured' : 'offline', message: config ? 'Base online configurada — inicie sessão.' : 'Só neste dispositivo' };

  function readConfig() {
    try {
      const value = JSON.parse(localStorage.getItem(CONFIG_KEY));
      if (value?.url && value?.anonKey) return value;
    } catch { /* tenta a configuração publicada abaixo */ }
    const published = window.VENDAMAIS_SUPABASE_CONFIG;
    return published?.url && published?.anonKey ? { url: String(published.url).trim().replace(/\/$/, ''), anonKey: String(published.anonKey).trim() } : null;
  }
  function persistConfig() {
    if (config) localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    else localStorage.removeItem(CONFIG_KEY);
  }
  function readHistory() { try { const value = JSON.parse(localStorage.getItem(SYNC_HISTORY_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function readOperationHistory() { try { const value = JSON.parse(localStorage.getItem(SYNC_OPERATION_HISTORY_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function recordOperationEvent(type, id, status, details = {}) {
    try {
      const history = readOperationHistory();
      history.unshift({ id: String(id || '').slice(0, 120), type: String(type || 'Operação').slice(0, 40), status, at: new Date().toISOString(), attempts: Number(details.attempts || 0), category: details.category || null, error: String(details.error || '').slice(0, 240) || null, companyId: companyId || null, userId: authUserId || null });
      localStorage.setItem(SYNC_OPERATION_HISTORY_KEY, JSON.stringify(history.slice(0, 300)));
    } catch { /* o histórico nunca pode bloquear a sincronização */ }
  }
  function scopedKey(suffix) { return `${suffix}:${companyId || 'local'}:${authUserId || 'anonymous'}`; }
  function deviceId() {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) { id = `vm-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-5)}`; localStorage.setItem(DEVICE_KEY, id); }
    return id;
  }
  function emitStatus(kind, message) {
    currentStatus = { kind, message, at: new Date().toISOString() };
    try {
      const history = readHistory();
      history.unshift({ kind, message: String(message || '').slice(0, 240), at: currentStatus.at, companyId: companyId || null, userId: authUserId || null });
      localStorage.setItem(SYNC_HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
      if (kind === 'online') localStorage.setItem(scopedKey('vendamais_sync_last_success_v1'), currentStatus.at);
    } catch { /* o diagnóstico nunca pode bloquear a operação principal */ }
    hooks.onStatus?.(currentStatus);
  }
  function syncOverview() {
    const history = readHistory().filter(item => item.companyId === (companyId || null) && item.userId === (authUserId || null)).slice(0, 8).map(({ kind, message, at }) => ({ kind, message, at }));
    const conflict = activeSyncConflict();
    const auditPending = pendingBackupAudit().filter(ownsQueueItem);
    const readMetric = key => { try { return localStorage.getItem(scopedKey(key)) || null; } catch { return null; } };
    return {
      connected: connected(), status: currentStatus.kind, statusMessage: currentStatus.message,
      lastSuccessfulSync: readMetric('vendamais_sync_last_success_v1'),
      audit: { pending: auditPending.length, sentCount: Number(readMetric('vendamais_backup_audit_sent_count_v1') || 0), lastSentAt: readMetric('vendamais_backup_audit_last_sent_v1'), lastAttemptAt: readMetric('vendamais_backup_audit_last_attempt_v1'), lastError: readMetric('vendamais_backup_audit_last_error_v1') },
      deviceId: deviceId(), pending: queueDiagnostics(), conflict: conflict ? { detectedAt: conflict.detectedAt, baseRevision: conflict.baseRevision, remoteRevision: conflict.remoteRevision, resolutionRequired: true } : null,
      history, operationHistory: readOperationHistory().filter(item => item.companyId === (companyId || null) && item.userId === (authUserId || null)).slice(0, 40)
    };
  }
  function diagnosticReport(now = Date.now()) {
    const operations = queueDiagnostics();
    const blocked = operations.filter(item => item.retryable === false);
    const integrityIssues = operations.filter(item => item.integrityStatus === 'corrompida' || item.failureCategory === 'integridade');
    const waiting = operations.filter(item => item.retryable !== false && item.nextRetryAt && Number.isFinite(Date.parse(item.nextRetryAt)) && Date.parse(item.nextRetryAt) > now);
    const due = operations.filter(item => item.retryable !== false && !waiting.includes(item));
    const categories = operations.reduce((result, item) => { const key = item.failureCategory || (item.lastError ? 'desconhecida' : 'sem_erro'); result[key] = (result[key] || 0) + 1; return result; }, {});
    const actions = [];
    if (!connected()) actions.push({ level: 'warning', code: 'sem_ligacao', title: 'Ligação online indisponível', guidance: 'Confirme a internet e a configuração do Supabase. As operações locais continuam guardadas.' });
    if (activeSyncConflict()) actions.push({ level: 'critical', code: 'conflito', title: 'Conflito de sincronização por rever', guidance: 'Compare as versões antes de continuar. Não apague nem substitua dados sem revisão.' });
    if (integrityIssues.length) actions.push({ level: 'critical', code: 'integridade', title: `${integrityIssues.length} venda(s) com integridade por rever`, guidance: 'O checksum não corresponde. A venda foi preservada e bloqueada para evitar enviar dados alterados. Faça uma revisão antes de qualquer recuperação.' });
    if (blocked.length) actions.push({ level: 'critical', code: 'bloqueadas', title: `${blocked.length} operação(ões) bloqueada(s)`, guidance: 'Corrija primeiro permissões, configuração ou dados; não force a repetição automática.' });
    if (waiting.length) actions.push({ level: 'warning', code: 'em_espera', title: `${waiting.length} operação(ões) a aguardar intervalo`, guidance: 'Aguarde o fim do intervalo de segurança antes de tentar novamente.' });
    if (due.length && connected()) actions.push({ level: 'warning', code: 'prontas', title: `${due.length} operação(ões) prontas para recuperação`, guidance: 'Use a acção de sincronização pendente quando a sessão estiver estável.' });
    if (!operations.length && !activeSyncConflict() && connected()) actions.push({ level: 'ok', code: 'normal', title: 'Nenhuma pendência detectada', guidance: 'A consulta actual não encontrou operações pendentes nem conflitos.' });
    return { total: operations.length, blocked: blocked.length, waiting: waiting.length, due: due.length, integrityIssues: integrityIssues.length, categories, actions };
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  const SALE_QUEUE_META_FIELDS = new Set(['companyId','userId','syncStatus','queuedAt','attempts','lastError','nextRetryAt','failureCategory','retryable','failureGuidance','lastAttemptAt','integrity']);
  function saleIntegrityPayload(record) {
    const payload = clone(record || {});
    for (const key of SALE_QUEUE_META_FIELDS) delete payload[key];
    return payload;
  }
  async function saleChecksum(record) {
    if (!window.crypto?.subtle || typeof TextEncoder === 'undefined') return null;
    const bytes = new TextEncoder().encode(JSON.stringify(saleIntegrityPayload(record)));
    const digest = await window.crypto.subtle.digest('SHA-256', bytes);
    return `sha256:${Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')}`;
  }
  async function verifyQueuedSaleIntegrity(record) {
    const expected = record?.integrity?.checksum;
    if (!expected) return { status: 'legacy', verified: false };
    if (record.integrity.algorithm !== 'SHA-256' || !/^sha256:[a-f0-9]{64}$/i.test(expected)) return { status: 'invalid', verified: false };
    const actual = await saleChecksum(record);
    if (!actual) return { status: 'unavailable', verified: false };
    return actual === expected.toLowerCase() ? { status: 'valid', verified: true } : { status: 'corrupt', verified: false };
  }
  function blockCorruptQueuedSale(id) {
    const items = pendingSales().map(item => item.id === id && ownsQueueItem(item) ? { ...item, retryable: false, failureCategory: 'integridade', failureGuidance: 'A verificação SHA-256 detectou alteração nos dados desta venda. Preserve a operação e solicite revisão antes de qualquer reenvio.', lastError: 'Checksum da venda não corresponde.' } : item);
    savePendingSales(items);
    recordOperationEvent('Venda', id, 'bloqueada', { category: 'integridade', error: 'Checksum da venda não corresponde.' });
  }
  function pendingSales() { try { const value = JSON.parse(localStorage.getItem(PENDING_SALES_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function savePendingSales(sales) { localStorage.setItem(PENDING_SALES_KEY, JSON.stringify(sales)); hooks.onPending?.(pendingCount()); }
  function pendingSaleUpdates() { try { const value = JSON.parse(localStorage.getItem(PENDING_SALE_UPDATES_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function savePendingSaleUpdates(sales) { localStorage.setItem(PENDING_SALE_UPDATES_KEY, JSON.stringify(sales)); hooks.onPending?.(pendingCount()); }
  function pendingStateChanges() { try { const value = JSON.parse(localStorage.getItem(PENDING_STATE_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function savePendingStateChanges(items) { localStorage.setItem(PENDING_STATE_KEY, JSON.stringify(items)); hooks.onPending?.(pendingCount()); }
  function pendingBackupAudit() { try { const value = JSON.parse(localStorage.getItem(PENDING_BACKUP_AUDIT_KEY)); return Array.isArray(value) ? value : []; } catch { return []; } }
  function savePendingBackupAudit(items) { localStorage.setItem(PENDING_BACKUP_AUDIT_KEY, JSON.stringify(items.slice(-500))); hooks.onPending?.(pendingCount()); }
  function safeError(error) { return String(getErrorMessage(error, 'Falha desconhecida')).slice(0, 500); }
  function classifySyncFailure(error) {
    const message = safeError(error).toLowerCase();
    const code = String(error?.code || '').toUpperCase();
    if (/\b(401|403)\b|jwt|permission denied|not authorized|unauthori[sz]ed|row-level security|rls/.test(message) || ['42501','PGRST301'].includes(code))
      return { category: 'permissao', retryable: false, guidance: 'Verifique a sessão, o perfil e as permissões da conta.' };
    if (/\b(404)\b|could not find the function|function .* does not exist|relation .* does not exist|column .* does not exist|schema cache|pgrst202/.test(message) || ['42P01','42703','42883','PGRST202'].includes(code))
      return { category: 'configuracao', retryable: false, guidance: 'A estrutura do Supabase pode estar desactualizada; confirme as migrações e os nomes das funções.' };
    if (/invalid input|violates .* constraint|check constraint|duplicate key|\b(22|23)[0-9a-z]{3}\b/.test(message) || code.startsWith('22') || code.startsWith('23'))
      return { category: 'dados', retryable: false, guidance: 'Revise os dados da operação antes de voltar a tentar.' };
    if (/network|fetch|internet|timeout|timed out|temporar|connection|\b(429|500|502|503|504)\b/.test(message) || code.startsWith('08') || code === '57014')
      return { category: 'ligacao', retryable: true, guidance: 'O sistema tentará novamente quando o intervalo de segurança terminar.' };
    return { category: 'desconhecida', retryable: true, guidance: 'A operação será tentada novamente com intervalo progressivo.' };
  }
  function queueItemRetryable(item) { return item?.retryable !== false; }
  function saveAuditMetric(key, value) { try { localStorage.setItem(scopedKey(key), String(value)); } catch { /* métricas nunca podem bloquear a entrega da auditoria */ } }
  function clearAuditMetric(key) { try { localStorage.removeItem(scopedKey(key)); } catch { /* métricas são auxiliares */ } }
  function queueDiagnostics() {
    const owner = item => item.companyId === companyId && item.userId === authUserId;
    const groups = [
      ...pendingStateChanges().filter(owner).map(item => ({ id: item.id, type: 'Dados gerais', queuedAt: item.queuedAt, attempts: Number(item.attempts || 0), lastError: item.lastError || '', nextRetryAt: item.nextRetryAt || null, failureCategory: item.failureCategory || null, retryable: queueItemRetryable(item), guidance: item.failureGuidance || null })),
      ...pendingSales().filter(owner).map(item => ({ id: item.id, type: 'Venda', queuedAt: item.queuedAt, attempts: Number(item.attempts || 0), lastError: item.lastError || '', nextRetryAt: item.nextRetryAt || null, failureCategory: item.failureCategory || null, retryable: queueItemRetryable(item), guidance: item.failureGuidance || null, integrityStatus: item.integrity?.status || (item.integrity?.checksum ? 'pendente_verificacao' : 'legada') })),
      ...pendingSaleUpdates().filter(owner).map(item => ({ id: item.sale?.id || item.id, type: 'Actualização de venda', queuedAt: item.queuedAt || null, attempts: Number(item.attempts || 0), lastError: item.lastError || '', nextRetryAt: item.nextRetryAt || null, failureCategory: item.failureCategory || null, retryable: queueItemRetryable(item), guidance: item.failureGuidance || null })),
      ...pendingBackupAudit().filter(owner).map(item => ({ id: item.id, type: 'Auditoria de cópia', queuedAt: item.queuedAt || null, attempts: Number(item.attempts || 0), lastError: item.lastError || '', nextRetryAt: item.nextRetryAt || null, failureCategory: item.failureCategory || null, retryable: queueItemRetryable(item), guidance: item.failureGuidance || null }))
    ];
    return groups.sort((a,b) => String(a.queuedAt || '').localeCompare(String(b.queuedAt || '')));
  }
  function retryDelay(attempts) { return Math.min(15 * 60 * 1000, 5000 * (2 ** Math.min(Math.max(0, attempts - 1), 8))); }
  function annotateQueueFailure(kind, id, error) {
    const key = kind === 'state' ? PENDING_STATE_KEY : kind === 'sale' ? PENDING_SALES_KEY : PENDING_SALE_UPDATES_KEY;
    let items = kind === 'state' ? pendingStateChanges() : kind === 'sale' ? pendingSales() : pendingSaleUpdates();
    const now = Date.now();
    items = items.map(item => {
      const itemId = kind === 'saleUpdate' ? (item.sale?.id || item.id) : item.id;
      if (itemId !== id || !ownsQueueItem(item)) return item;
      const attempts = Number(item.attempts || 0) + 1;
      const failure = classifySyncFailure(error);
      recordOperationEvent(kind === 'state' ? 'Dados gerais' : kind === 'sale' ? 'Venda' : 'Actualização de venda', id, 'falhou', { attempts, category: failure.category, error: safeError(error) });
      return { ...item, attempts, lastError: safeError(error), failureCategory: failure.category, retryable: failure.retryable, failureGuidance: failure.guidance, lastAttemptAt: new Date(now).toISOString(), nextRetryAt: failure.retryable ? new Date(now + retryDelay(attempts)).toISOString() : null };
    });
    if (kind === 'state') savePendingStateChanges(items);
    else if (kind === 'sale') savePendingSales(items);
    else savePendingSaleUpdates(items);
  }
  function readSyncConflict() { try { return JSON.parse(localStorage.getItem(SYNC_CONFLICT_KEY)); } catch { return null; } }
  function activeSyncConflict() {
    const conflict = readSyncConflict();
    return conflict && conflict.companyId === companyId && conflict.userId === authUserId ? conflict : null;
  }
  function saveSyncConflict(conflict) { localStorage.setItem(SYNC_CONFLICT_KEY, JSON.stringify(conflict)); }
  async function recordSyncConflict(queuedRecord) {
    let remoteSnapshot = null;
    try { remoteSnapshot = await fetchSnapshot(); } catch { /* conservar pelo menos a cópia local */ }
    const conflict = {
      id: `conflict_${queuedRecord.id}`,
      companyId: queuedRecord.companyId,
      userId: queuedRecord.userId,
      detectedAt: new Date().toISOString(),
      baseRevision: queuedRecord.baseRevision,
      remoteRevision: remoteSnapshot?.revision ?? null,
      localState: clone(queuedRecord.state),
      remoteState: remoteSnapshot?.state ? clone(remoteSnapshot.state) : null,
      resolutionRequired: true
    };
    try { saveSyncConflict(conflict); } catch (error) {
      emitStatus('error', `Conflito detectado. A fila local foi preservada, mas não foi possível guardar o relatório do conflito: ${getErrorMessage(error)}`);
      return false;
    }
    emitStatus('conflict', 'Conflito entre lojas/dispositivos: as duas versões foram preservadas. A sincronização geral está bloqueada até revisão.');
    return true;
  }
  function pendingCount() { return pendingSales().length + pendingSaleUpdates().length + pendingStateChanges().length + pendingBackupAudit().filter(item => ownsQueueItem(item)).length; }
  function currentQueueOwner() { return { companyId, userId: authUserId }; }
  function ownsQueueItem(item) { return Boolean(item && item.companyId === companyId && item.userId === authUserId); }
  function rebaseNewerQueuedState(savedRecord, nextRevision) {
    const items = pendingStateChanges();
    let changed = false;
    const next = items.map(item => {
      if (item.companyId === savedRecord.companyId && item.userId === savedRecord.userId && item.id !== savedRecord.id && item.baseRevision === savedRecord.baseRevision) { changed = true; return { ...item, baseRevision: Number(nextRevision) }; }
      return item;
    });
    if (changed) savePendingStateChanges(next);
  }
  function queueState(data) {
    if (!connected() || !authUserId || !data) return null;
    const items = pendingStateChanges();
    const existing = items.find(item => ownsQueueItem(item));
    const record = { id: existing?.id || `state_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`, ...currentQueueOwner(), baseRevision: existing?.baseRevision ?? revision, queuedAt: existing?.queuedAt || new Date().toISOString(), updatedAt: new Date().toISOString(), attempts: existing?.attempts || 0, lastError: existing?.lastError || '', lastAttemptAt: existing?.lastAttemptAt || null, nextRetryAt: existing?.nextRetryAt || null, state: serialisableState(data) };
    const next = items.filter(item => !ownsQueueItem(item)); next.push(record);
    try { savePendingStateChanges(next); if (!existing) recordOperationEvent('Dados gerais', record.id, 'guardada'); return record; } catch (error) { emitStatus('error', `Não foi possível guardar a fila de sincronização neste dispositivo: ${getErrorMessage(error)}`); return null; }
  }
  async function queueSale(sale) {
    const queued = pendingSales();
    const alreadyQueued = queued.some(item => item.id === sale.id && item.companyId === companyId && item.userId === authUserId);
    if (!alreadyQueued) {
      const integrityChecksum = await saleChecksum(sale);
      queued.push({ ...clone(sale), companyId, userId: authUserId, syncStatus: 'Pendente de sincronização', queuedAt: new Date().toISOString(), attempts: 0, lastError: '', nextRetryAt: null, ...(integrityChecksum ? { integrity: { algorithm: 'SHA-256', checksum: integrityChecksum, status: 'verificar' } } : { integrity: { algorithm: 'SHA-256', status: 'indisponivel' } }) });
    }
    savePendingSales(queued);
    if (!alreadyQueued) recordOperationEvent('Venda', sale.id, 'guardada');
    emitStatus('pending', `${queued.length} venda${queued.length === 1 ? '' : 's'} pendente${queued.length === 1 ? '' : 's'} de sincronização`);
    return queued.find(item => item.id === sale.id && item.companyId === companyId && item.userId === authUserId) || sale;
  }
  function serialisableState(data) {
    const state = clone(data);
    // As vendas têm livro próprio para evitar que duas lojas percam uma venda
    // ao gravar ao mesmo tempo. PINs nunca são enviados para a nuvem.
    state.sales = [];
    // O local seleccionado é uma preferência deste navegador, não uma
    // configuração global que outro gerente deve ver alterada.
    if (state.settings) delete state.settings.activeLocationId;
    state.users = (state.users || []).map(({ pin, ...user }) => user);
    return state;
  }
  function initialSales(data) { return clone(data?.sales || []); }
  function blankCompanyState(source = {}) {
    const state = clone(source || {});
    const zeroCosts = { Renda: 0, Energia: 0, Água: 0, Internet: 0, Salários: 0, Segurança: 0, Outros: 0 };
    for (const key of ['products','customers','suppliers','sales','purchases','movements','receipts','supplierPayments','transfers','cashSessions','cashMovements','cashMovementRequests','treasuryMovements','treasuryReconciliations','treasuryStatementLines','expenses','returns','auditLog','journalEntries']) state[key] = [];
    state.locations = (state.locations || []).map(location => ({ ...location, fixedCosts: { ...zeroCosts } }));
    state.treasuryOpeningBalances = {};
    state.treasuryReconciliations = [];
    state.treasuryStatementLines = [];
    if (!state.locations.length) state.locations = [{ id: 'loc_main', name: 'Loja principal', type: 'Loja', active: true, fixedCosts: { ...zeroCosts } }];
    state.settings = { ...(state.settings || {}), activeLocationId: state.locations[0].id };
    return state;
  }
  function library() {
    if (!window.supabase?.createClient) throw new Error('Não foi possível carregar a biblioteca de dados online. Verifique a ligação à internet.');
    return window.supabase;
  }
  function createClient() {
    if (!config?.url || !config?.anonKey) throw new Error('Indique o endereço e a chave pública do projecto Supabase.');
    client = library().createClient(config.url, config.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    return client;
  }
  function connected() { return Boolean(client && companyId && revision !== null); }
  function configured() { return Boolean(config?.url && config?.anonKey); }
  function getErrorMessage(error, fallback = 'Não foi possível comunicar com a base online.') {
    return error?.message || fallback;
  }
  async function configure(url, anonKey) {
    const cleanUrl = String(url || '').trim().replace(/\/$/, '');
    const cleanKey = String(anonKey || '').trim();
    if (!/^https:\/\/.+\.supabase\.co$/i.test(cleanUrl)) throw new Error('O endereço deve terminar em .supabase.co e começar por https://.');
    if (!cleanKey) throw new Error('Cole a chave pública (anon) do projecto.');
    config = { url: cleanUrl, anonKey: cleanKey };
    persistConfig();
    createClient();
    emitStatus('configured', 'Base online configurada — inicie sessão.');
    return true;
  }
  async function prepare() {
    if (!configured()) return { configured: false };
    if (!client) createClient();
    const { data: { session }, error } = await client.auth.getSession();
    if (error) throw error;
    if (!session) return { configured: true, signedIn: false };
    return loadForSession(session);
  }
  async function signIn(email, password, createAccount = false) {
    if (!client) createClient();
    const credentials = { email: String(email || '').trim(), password: String(password || '') };
    if (!credentials.email || !credentials.password) throw new Error('Introduza o e-mail e a palavra-passe.');
    emitStatus('syncing', createAccount ? 'A criar conta segura…' : 'A iniciar sessão…');
    const response = createAccount
      ? await client.auth.signUp(credentials)
      : await client.auth.signInWithPassword(credentials);
    if (response.error) { emitStatus('error', getErrorMessage(response.error)); throw response.error; }
    if (!response.data.session) {
      emitStatus('configured', 'Confirme o e-mail recebido e depois inicie sessão.');
      return { emailConfirmationRequired: true };
    }
    return loadForSession(response.data.session);
  }
  async function loadForSession(session) {
    const { data: profile, error } = await client.from('profiles').select('id, company_id, full_name, role, location_id, active').eq('id', session.user.id).maybeSingle();
    if (error) { emitStatus('error', getErrorMessage(error)); throw error; }
    if (!profile) {
      const invitedProfile = await claimInvitation();
      if (invitedProfile?.company_id) {
        companyId = invitedProfile.company_id;
        authUserId = session.user.id;
        await refresh(invitedProfile, session.user);
        return { connected: true, profile: invitedProfile, session, invitationAccepted: true };
      }
      emitStatus('configured', 'Conta autenticada. Aguarde um convite do administrador ou registe a sua própria empresa.');
      return { needsBootstrap: true, session };
    }
    if (!profile.active) throw new Error('A sua conta foi desactivada pelo administrador.');
    companyId = profile.company_id;
    authUserId = session.user.id;
    await refresh(profile, session.user);
    return { connected: true, profile, session };
  }
  async function claimInvitation() {
    if (!client) createClient();
    const { data, error } = await client.rpc('claim_vendamais_invitation');
    if (error) {
      // Em instalações ainda sem a actualização v1.9, a conta continua a
      // poder usar o fluxo antigo; a mensagem de interface explica a acção.
      if (/claim_vendamais_invitation|function.*does not exist/i.test(getErrorMessage(error))) return null;
      throw error;
    }
    return Array.isArray(data) ? data[0] : data;
  }
  async function bootstrap(companyName, nif) {
    if (!client) createClient();
    const { data: { session } } = await client.auth.getSession();
    if (!session) throw new Error('Inicie sessão antes de criar a empresa.');
    const source = hooks.getData?.();
    if (!source) throw new Error('Os dados locais ainda não estão disponíveis.');
    emitStatus('syncing', 'A criar empresa e a enviar os dados…');
    const { data: result, error } = await client.rpc('bootstrap_vendamais_company', {
      p_company_name: String(companyName || '').trim(),
      p_nif: String(nif || '').trim(),
      p_initial_state: serialisableState(blankCompanyState(source)),
      p_initial_sales: []
    });
    if (error) { emitStatus('error', getErrorMessage(error)); throw error; }
    const profile = Array.isArray(result) ? result[0] : result;
    if (!profile?.company_id) throw new Error('A base de dados não devolveu a empresa criada.');
    companyId = profile.company_id;
    authUserId = session.user.id;
    await refresh(profile, session.user);
    return { connected: true, profile };
  }
  async function fetchSnapshot() {
    const { data, error } = await client.from('business_snapshots').select('state, revision').eq('company_id', companyId).single();
    if (error) throw error;
    return data;
  }
  async function fetchSales() {
    const { data, error } = await client.from('sales_ledger').select('sale_id, sale_data').eq('company_id', companyId).order('occurred_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(row => row.sale_data).filter(Boolean);
  }
  function deviceLabel() {
    const ua = String(navigator.userAgent || 'Navegador').replace(/\s+/g, ' ').trim();
    const browser = /Edg\//.test(ua) ? 'Microsoft Edge' : /Chrome\//.test(ua) ? 'Google Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
    const platform = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Dispositivo';
    return `${browser} · ${platform}`;
  }
  async function registerDeviceHeartbeat(syncConfirmed = false) {
    if (!connected() || navigator.onLine === false || deviceHeartbeatBusy) return false;
    deviceHeartbeatBusy = true;
    try {
      const { error } = await client.rpc('register_vendamais_device_heartbeat', {
        p_device_id: deviceId(), p_device_label: deviceLabel(),
        p_pending_count: queueDiagnostics().length, p_sync_confirmed: Boolean(syncConfirmed && queueDiagnostics().length === 0)
      });
      if (error) throw error;
      return true;
    } catch (error) {
      // A monitorização nunca deve interromper vendas nem sincronização operacional.
      console.warn('VendaMais: não foi possível actualizar a presença do dispositivo.', getErrorMessage(error));
      return false;
    } finally { deviceHeartbeatBusy = false; }
  }
  async function companyDevices() {
    if (!connected()) throw new Error('Inicie sessão online para consultar os dispositivos.');
    const { data, error } = await client.rpc('list_vendamais_devices');
    if (error) throw error;
    return Array.isArray(data) ? data : (Array.isArray(data?.devices) ? data.devices : []);
  }
  async function refresh(profile, authUser) {
    emitStatus('syncing', 'A actualizar os dados da empresa…');
    const [snapshot, sales] = await Promise.all([fetchSnapshot(), fetchSales()]);
    const remote = snapshot.state || {};
    remote.sales = sales;
    const localPending = pendingStateChanges().find(item => ownsQueueItem(item));
    const savedConflict = activeSyncConflict();
    if (localPending) {
      // Não substituir o estado local enquanto houver alterações ainda não confirmadas.
      // A revisão de origem fica na fila para que conflitos sejam detectados pelo servidor.
      revision = Number(snapshot.revision);
      if (savedConflict) emitStatus('conflict', 'Existe um conflito por resolver. As versões local e remota foram preservadas; não haverá substituição automática.');
      else emitStatus('pending', 'Existem alterações locais por sincronizar. Os dados locais foram preservados.');
    } else {
      revision = Number(snapshot.revision);
      hooks.replaceData?.(remote, profile, authUser);
      if (pendingCount()) emitStatus('pending', 'Há operações pendentes de outra conta ou sessão neste navegador. Foram preservadas e não serão enviadas nesta sessão.');
      else emitStatus('online', 'Dados online sincronizados');
    }
    subscribe();
    bindRecoveryListeners();
    registerDeviceHeartbeat(!pendingCount()).catch(() => {});
    if (deviceHeartbeatTimer && typeof clearInterval === 'function') clearInterval(deviceHeartbeatTimer);
    deviceHeartbeatTimer = typeof setInterval === 'function' ? setInterval(() => { if (connected() && navigator.onLine !== false) registerDeviceHeartbeat(!pendingCount()).catch(() => {}); }, 60000) : null;
    if (!flushingState) flushPendingState().then(ok => { if (ok && !flushing) return flushPendingSales(); }).catch(error => emitStatus('pending', `Sincronização pendente: ${getErrorMessage(error)}`));
    flushPendingBackupAudit().catch(error => emitStatus('pending', `Auditoria de cópias aguarda envio: ${getErrorMessage(error)}`));
    return remote;
  }
  function subscribe() {
    if (!client || !companyId) return;
    if (channel) client.removeChannel(channel);
    channel = client.channel(`vendamais:${companyId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sales_ledger', filter: `company_id=eq.${companyId}` }, message => hooks.mergeSale?.(message.new?.sale_data))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sales_ledger', filter: `company_id=eq.${companyId}` }, message => hooks.mergeSale?.(message.new?.sale_data))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'discount_requests', filter: `company_id=eq.${companyId}` }, message => hooks.onDiscountRequest?.(message.new || message.old))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'business_snapshots', filter: `company_id=eq.${companyId}` }, message => {
        const remoteRevision = Number(message.new?.revision);
        if (!saving && Number.isFinite(remoteRevision) && remoteRevision > Number(revision)) refresh().catch(error => emitStatus('error', getErrorMessage(error)));
      })
      .subscribe();
  }
  async function saveNow() {
    if (!connected()) return false;
    const source = hooks.getData?.();
    if (!source) return false;
    const queuedRecord = queueState(source);
    if (!queuedRecord) return false;
    if (activeSyncConflict()) { emitStatus('conflict', 'Sincronização bloqueada: existe um conflito por rever. As alterações continuam guardadas neste dispositivo.'); return false; }
    if (navigator.onLine === false) { emitStatus('pending', 'Sem internet: alterações do sistema guardadas para sincronização'); return false; }
    if (saving || flushingState) { saveAgain = true; return false; }
    saving = true;
    emitStatus('syncing', 'A guardar alterações do sistema online…');
    try {
      const { data: result, error } = await client.rpc('save_vendamais_state', { p_state: queuedRecord.state, p_expected_revision: queuedRecord.baseRevision });
      if (error) throw error;
      const nextRevision = Array.isArray(result) ? result[0]?.revision : result?.revision;
      if (nextRevision === undefined || nextRevision === null) {
        await recordSyncConflict(queuedRecord);
        return false;
      }
      revision = Number(nextRevision);
      rebaseNewerQueuedState(queuedRecord, revision);
      const remaining = pendingStateChanges().filter(item => item.id !== queuedRecord.id);
      savePendingStateChanges(remaining);
      emitStatus(pendingCount() ? 'pending' : 'online', pendingCount() ? `${pendingCount()} operação(ões) aguardam sincronização` : 'Dados online sincronizados');
      registerDeviceHeartbeat(!pendingCount()).catch(() => {});
      return true;
    } catch (error) {
      annotateQueueFailure('state', queuedRecord.id, error);
      emitStatus('pending', `Alterações guardadas neste dispositivo; sincronização pendente: ${getErrorMessage(error)}`);
      return false;
    } finally {
      saving = false;
      if (saveAgain) { saveAgain = false; if (navigator.onLine !== false) setTimeout(() => flushPendingState(), 0); }
    }
  }
  function scheduleSave(data) {
    if (!connected()) return;
    const queued = queueState(data || hooks.getData?.());
    if (!queued) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveNow(), 700);
  }
  async function flushPendingState() {
    if (!connected() || navigator.onLine === false || flushingState || saving) return false;
    if (activeSyncConflict()) { emitStatus('conflict', 'Sincronização geral bloqueada até revisão do conflito entre dispositivos.'); return false; }
    const queued = pendingStateChanges().find(item => ownsQueueItem(item));
    if (!queued) return true;
    if (!queueItemRetryable(queued)) { emitStatus('error', `Sincronização bloqueada por falha ${queued.failureCategory || 'não recuperável'}: ${queued.failureGuidance || 'corrija o problema antes de tentar novamente.'}`); return false; }
    if (queued.nextRetryAt && Date.parse(queued.nextRetryAt) > Date.now()) { emitStatus('pending', `Sincronização geral aguarda nova tentativa automática em ${new Date(queued.nextRetryAt).toLocaleTimeString()}.`); return false; }
    flushingState = true;
    try {
      const { data: result, error } = await client.rpc('save_vendamais_state', { p_state: queued.state, p_expected_revision: queued.baseRevision });
      if (error) throw error;
      const nextRevision = Array.isArray(result) ? result[0]?.revision : result?.revision;
      if (nextRevision === undefined || nextRevision === null) {
        await recordSyncConflict(queued);
        return false;
      }
      revision = Number(nextRevision);
      rebaseNewerQueuedState(queued, revision);
      savePendingStateChanges(pendingStateChanges().filter(item => item.id !== queued.id));
      recordOperationEvent('Dados gerais', queued.id, 'sincronizada', { attempts: queued.attempts || 0 });
      emitStatus(pendingCount() ? 'pending' : 'online', pendingCount() ? `${pendingCount()} operação(ões) aguardam sincronização` : 'Dados online sincronizados');
      registerDeviceHeartbeat(!pendingCount()).catch(() => {});
      return true;
    } catch (error) {
      annotateQueueFailure('state', queued.id, error);
      emitStatus('pending', `Sincronização geral pendente: ${getErrorMessage(error)}`);
      return false;
    } finally { flushingState = false; if (saveAgain) { saveAgain = false; if (navigator.onLine !== false) setTimeout(() => flushPendingState(), 0); } }
  }
  async function sendSale(sale) {
    const { data, error } = await client.rpc('record_vendamais_sale', { p_sale: clone(sale), p_expected_revision: revision });
    if (error) throw error;
    if (!data?.sale || data?.revision === undefined) throw new Error('A base central não confirmou a venda. Execute a actualização profissional do Supabase.');
    revision = Number(data.revision);
    return { ok: true, sale: data.sale, duplicate: Boolean(data.duplicate) };
  }
  async function recordSale(sale) {
    if (!connected()) return { ok: false, requiresLogin: true };
    if (!sale?.id) return { ok: false, error: 'A venda não contém um identificador único.' };
    const requestKey = `${companyId}:${authUserId}:${String(sale.id)}`;
    // Dois cliques ou dois eventos concorrentes partilham a mesma promessa.
    // O servidor continua a ser a protecção final após reinício/perda de resposta.
    if (inFlightSales.has(requestKey)) return inFlightSales.get(requestKey);
    const request = (async () => {
      if (navigator.onLine === false) return { ok: true, queued: true, sale: await queueSale(sale) };
      try { return await sendSale(sale); }
      catch (error) {
        const message = getErrorMessage(error);
        if (/network|fetch|internet|failed to fetch|connection|timeout/i.test(message)) return { ok: true, queued: true, sale: await queueSale(sale) };
        emitStatus('error', message);
        return { ok: false, error: message };
      }
    })();
    inFlightSales.set(requestKey, request);
    try { return await request; }
    finally { if (inFlightSales.get(requestKey) === request) inFlightSales.delete(requestKey); }
  }
  async function flushPendingSaleUpdates() {
    if (!connected() || navigator.onLine === false) return false;
    const queued = pendingSaleUpdates();
    const mine = queued.filter(item => item.companyId === companyId && item.userId === authUserId);
    if (!mine.length) { if (queued.length) emitStatus('pending', 'Há actualizações de vendas antigas ou de outra sessão. Foram preservadas e não serão enviadas automaticamente.'); return queued.length === 0; }
    const due = mine.filter(item => queueItemRetryable(item) && (!item.nextRetryAt || Date.parse(item.nextRetryAt) <= Date.now()));
    if (!due.length) return false;
    const remaining = queued.filter(item => !ownsQueueItem(item) || !due.includes(item));
    for (let index = 0; index < due.length; index += 1) {
      const sale = due[index].sale;
      try {
        const { error } = await client.from('sales_ledger').update({ sale_data: clone(sale), status: sale.status || 'Concluída', total: Number(sale.total || 0) }).eq('company_id', companyId).eq('sale_id', sale.id);
        if (error) throw error;
        recordOperationEvent('Actualização de venda', sale.id, 'sincronizada', { attempts: due[index].attempts || 0 });
      } catch (error) {
        annotateQueueFailure('saleUpdate', sale.id, error);
        const updated = pendingSaleUpdates().find(item => item.sale?.id === sale.id && ownsQueueItem(item));
        if (updated) remaining.push(updated);
        remaining.push(...due.slice(index + 1));
        emitStatus('pending', `Actualização financeira pendente: ${getErrorMessage(error)}`);
        break;
      }
    }
    savePendingSaleUpdates(remaining);
    return remaining.length === 0;
  }
  async function flushPendingSales() {
    if (!connected() || navigator.onLine === false || flushing) return false;
    if (pendingStateChanges().some(item => ownsQueueItem(item))) { const synced = await flushPendingState(); if (!synced) return false; }
    const queued = pendingSales();
    const mine = queued.filter(item => ownsQueueItem(item));
    const dueMine = mine.filter(item => queueItemRetryable(item) && (!item.nextRetryAt || Date.parse(item.nextRetryAt) <= Date.now()));
    const foreignOrLegacy = queued.filter(item => !ownsQueueItem(item));
    if (!mine.length) {
      const updatesSynced = await flushPendingSaleUpdates();
      if (foreignOrLegacy.length) emitStatus('pending', 'Há vendas pendentes antigas ou de outra conta. Foram preservadas e não serão enviadas nesta sessão.');
      return updatesSynced && foreignOrLegacy.length === 0;
    }
    if (!dueMine.length) { emitStatus('pending', 'As vendas pendentes aguardam o intervalo de segurança antes da próxima tentativa.'); return false; }
    flushing = true;
    const remaining = [...foreignOrLegacy, ...mine.filter(item => !dueMine.includes(item))];
    try {
      for (let index = 0; index < dueMine.length; index += 1) {
        const pending = dueMine[index];
        try {
          const integrity = await verifyQueuedSaleIntegrity(pending);
          if (integrity.status === 'corrupt' || integrity.status === 'invalid') { blockCorruptQueuedSale(pending.id); const preserved = pendingSales().find(item => item.id === pending.id && ownsQueueItem(item)); if (preserved) remaining.push(preserved); remaining.push(...dueMine.slice(index + 1)); break; }
          await sendSale({ ...pending, syncStatus: 'Sincronizada' });
          recordOperationEvent('Venda', pending.id, 'sincronizada', { attempts: pending.attempts || 0, category: integrity.status === 'legacy' ? 'legada_sem_checksum' : null });
        }
        catch (error) {
          annotateQueueFailure('sale', pending.id, error);
          const failedRecord = pendingSales().find(item => item.id === pending.id && ownsQueueItem(item));
          if (failedRecord) remaining.push(failedRecord);
          remaining.push(...dueMine.slice(index + 1));
          break;
        }
      }
      savePendingSales(remaining);
      if (!remaining.length) { await flushPendingSaleUpdates(); }
      emitStatus(pendingCount() ? 'pending' : 'online', pendingCount() ? `${pendingCount()} operação(ões) aguardam sincronização` : 'Dados online sincronizados');
      return remaining.length === 0;
    } finally { flushing = false; }
  }
  function pendingRecoveryPlan(now = Date.now()) {
    const operations = queueDiagnostics();
    const blocked = operations.filter(item => item.retryable === false);
    const integrityIssues = operations.filter(item => item.integrityStatus === 'corrompida' || item.failureCategory === 'integridade');
    const waiting = operations.filter(item => item.retryable !== false && item.nextRetryAt && Number.isFinite(Date.parse(item.nextRetryAt)) && Date.parse(item.nextRetryAt) > now);
    const due = operations.filter(item => item.retryable !== false && (!item.nextRetryAt || !Number.isFinite(Date.parse(item.nextRetryAt)) || Date.parse(item.nextRetryAt) <= now));
    return { total: operations.length, due: due.length, waiting: waiting.length, blocked: blocked.length, nextRetryAt: waiting.map(item => item.nextRetryAt).sort()[0] || null };
  }
  async function recoverPendingOperations() {
    if (!connected()) return { ok: false, reason: 'Inicie sessão na empresa correspondente.', plan: pendingRecoveryPlan() };
    if (navigator.onLine === false) return { ok: false, reason: 'O dispositivo continua sem internet. As operações permanecem guardadas.', plan: pendingRecoveryPlan() };
    if (activeSyncConflict()) return { ok: false, reason: 'Resolva primeiro o conflito entre versões.', plan: pendingRecoveryPlan() };
    if (recoveryBusy) return { ok: false, reason: 'A recuperação já está em execução.', plan: pendingRecoveryPlan() };
    const before = pendingRecoveryPlan();
    if (!before.due) return { ok: before.total === 0, reason: before.blocked ? 'Existem operações bloqueadas que precisam de correcção.' : before.waiting ? 'As operações aguardam o intervalo de segurança.' : 'Não existem operações prontas para recuperar.', plan: before, pending: before.total, operations: queueDiagnostics() };
    recoveryBusy = true;
    try {
      // Não limpa nextRetryAt: apenas envia itens cujo intervalo já terminou.
      const stateOk = await flushPendingState();
      if (stateOk) await flushPendingSales();
      await flushPendingSaleUpdates();
      await flushPendingBackupAudit();
      const operations = queueDiagnostics();
      const plan = pendingRecoveryPlan();
      return { ok: operations.length === 0, pending: operations.length, operations, plan, reason: operations.length ? 'A recuperação terminou; algumas operações continuam pendentes ou bloqueadas.' : 'Operações pendentes recuperadas com sucesso.' };
    } finally { recoveryBusy = false; }
  }
  function bindRecoveryListeners() {
    if (recoveryListenersBound || typeof window.addEventListener !== 'function') return;
    recoveryListenersBound = true;
    window.addEventListener('online', () => { if (connected()) recoverPendingOperations().catch(error => emitStatus('pending', `Recuperação automática pendente: ${getErrorMessage(error)}`)); });
  }
  async function retryPendingOperations() {
    if (!connected()) return { ok: false, reason: 'Inicie sessão na empresa correspondente.' };
    if (navigator.onLine === false) return { ok: false, reason: 'O dispositivo continua sem internet.' };
    if (activeSyncConflict()) return { ok: false, reason: 'Resolva primeiro o conflito entre versões.' };
    const blocked = queueDiagnostics().filter(item => item.retryable === false);
    savePendingStateChanges(pendingStateChanges().map(item => ownsQueueItem(item) && queueItemRetryable(item) ? { ...item, nextRetryAt: null } : item));
    savePendingSales(pendingSales().map(item => ownsQueueItem(item) && queueItemRetryable(item) ? { ...item, nextRetryAt: null } : item));
    savePendingSaleUpdates(pendingSaleUpdates().map(item => ownsQueueItem(item) && queueItemRetryable(item) ? { ...item, nextRetryAt: null } : item));
    if (blocked.length) return { ok: false, reason: `${blocked.length} operação(ões) bloqueada(s) por erro não recuperável. ${blocked[0].guidance || 'Corrija a causa indicada antes de tentar novamente.'}`, pending: queueDiagnostics().length, operations: queueDiagnostics() };
    const stateOk = await flushPendingState();
    const auditOk = await flushPendingBackupAudit();
    if (!stateOk) {
      const diagnostics = queueDiagnostics();
      return { ok: false, reason: 'Não foi possível sincronizar os dados gerais. Consulte os detalhes.', pending: diagnostics.length, operations: diagnostics };
    }
    const salesOk = await flushPendingSales();
    const diagnostics = queueDiagnostics();
    return { ok: salesOk && auditOk && diagnostics.length === 0, pending: diagnostics.length, operations: diagnostics };
  }
  async function createFiscalRecord(sale, issuer, operationLocation) {
    if (!connected()) throw new Error('Inicie sessão online para criar o registo interno do documento.');
    if (!sale?.id || !sale?.reference) throw new Error('A venda não contém uma referência válida.');
    const preflight = window.VendaMaisFiscalValidation?.validate(sale, issuer || {});
    if (!preflight) throw new Error('O módulo de validação interna não foi carregado. Actualize os ficheiros do VendaMais.');
    if (!preflight.valid) throw new Error(`Validação interna: ${preflight.errors.join(' ')}`);
    // Idempotência: uma venda só pode ter um registo fiscal interno.
    const existing = await client.from('fiscal_document_records')
      .select('id, internal_reference, lifecycle_status, integrity_hash, sealed_at')
      .eq('company_id', companyId).eq('sale_id', String(sale.id)).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) {
      if (!existing.data.integrity_hash || !existing.data.sealed_at) throw new Error('O registo existe, mas não tem hash/selo da Etapa 3. Confirme se a migração de integridade foi aplicada correctamente.');
      return { ...existing.data, existing: true };
    }
    const customer = sale.customer || {};
    const items = Array.isArray(sale.items) ? sale.items : [];
    const tax = Number(sale.tax || 0);
    const total = Number(sale.total || 0);
    const record = {
      company_id: companyId,
      sale_id: String(sale.id),
      internal_reference: String(sale.reference),
      document_type: String(sale.documentType || 'Documento comercial'),
      lifecycle_status: 'internal_preview',
      issue_datetime: sale.date || new Date().toISOString(),
      currency_code: 'AOA',
      issuer_snapshot: clone(issuer || {}),
      customer_snapshot: clone(customer),
      lines_snapshot: items.map(item => ({
        product_id: String(item.productId || ''), name: String(item.name || ''),
        quantity: Number(item.quantity || 0), unit_price: Number(item.price || 0),
        discount_percent: Number(item.discountPct || 0), discount_value: Number(item.discountValue || 0),
        fiscal_classification_internal: String(item.fiscalTreatment || 'UNCLASSIFIED_INTERNAL'),
        fiscal_rate_internal: item.fiscalRate === '' || item.fiscalRate === undefined ? null : Number(item.fiscalRate),
        fiscal_reason_internal: String(item.fiscalReason || ''),
        line_total: Number(item.total ?? (Number(item.price || 0) * Number(item.quantity || 0) - Number(item.discountValue || 0)))
      })),
      tax_summary: [{ code: 'UNCLASSIFIED_INTERNAL', rate: Number(sale.taxRate || 0), taxable_base: Number((total - tax).toFixed(2)), tax_amount: tax, note: 'Classificação provisória; confirmar enquadramento fiscal oficial.' }],
      totals_snapshot: { subtotal: Number(sale.subtotal || 0), discount: Number(sale.discountValue || 0), tax, total, amount_paid: Number(sale.amountPaid || 0), balance_due: Number(sale.balanceDue || 0) },
      operation_location_snapshot: clone(operationLocation || { name: 'Local não definido' }),
      payment_snapshot: { method: String(sale.payment || ''), status: String(sale.paymentStatus || ''), amount_received: Number(sale.amountReceived || 0), change: Number(sale.change || 0) },
      source_snapshot: { application: 'VendaMais', sale_reference: String(sale.reference), source_sale_id: String(sale.id), schema_version: 'vendamais-fiscal-data-1.0', purpose: 'internal_preparation_only', preflight: clone(preflight), fiscal_catalog_ruleset: 'vendamais-internal-fiscal-catalog-1.0' }
    };
    const created = await client.from('fiscal_document_records').insert(record)
      .select('id, internal_reference, lifecycle_status, integrity_hash, sealed_at').single();
    if (created.error) throw created.error;
    if (!created.data?.integrity_hash || !created.data?.sealed_at) throw new Error('O registo foi criado, mas o servidor não devolveu hash/selo. Verifique os triggers da Etapa 3 antes de continuar.');
    return { ...created.data, existing: false, warnings: preflight.warnings };
  }
  async function updateSale(sale) {
    if (!connected()) return { ok: true, localOnly: true };
    if (navigator.onLine === false) {
      const queued = pendingSaleUpdates().filter(item => item.companyId !== companyId || item.sale?.id !== sale.id || (item.userId && item.userId !== authUserId));
      queued.push({ id: `sale_update_${sale.id}`, companyId, userId: authUserId, sale: clone(sale), queuedAt: new Date().toISOString(), attempts: 0, lastError: '', nextRetryAt: null }); savePendingSaleUpdates(queued); recordOperationEvent('Actualização de venda', sale.id, 'guardada');
      emitStatus('pending', 'Actualização financeira guardada para sincronização.');
      return { ok: true, queued: true };
    }
    try {
      const { error } = await client.from('sales_ledger').update({ sale_data: clone(sale), status: sale.status || 'Concluída', total: Number(sale.total || 0) }).eq('company_id', companyId).eq('sale_id', sale.id);
      if (error) throw error;
      savePendingSaleUpdates(pendingSaleUpdates().filter(item => item.companyId !== companyId || item.sale?.id !== sale.id || (item.userId && item.userId !== authUserId)));
      return { ok: true, queued: false };
    } catch (error) {
      const queued = pendingSaleUpdates().filter(item => item.companyId !== companyId || item.sale?.id !== sale.id || (item.userId && item.userId !== authUserId));
      const failure = classifySyncFailure(error);
      queued.push({ id: `sale_update_${sale.id}`, companyId, userId: authUserId, sale: clone(sale), queuedAt: new Date().toISOString(), attempts: 1, lastError: safeError(error), failureCategory: failure.category, retryable: failure.retryable, failureGuidance: failure.guidance, lastAttemptAt: new Date().toISOString(), nextRetryAt: failure.retryable ? new Date(Date.now() + retryDelay(1)).toISOString() : null }); savePendingSaleUpdates(queued);
      emitStatus('pending', `Actualização financeira guardada para sincronização: ${getErrorMessage(error)}`);
      return { ok: true, queued: true };
    }
  }
  async function clearBusinessData() {
    if (!connected()) throw new Error('Inicie a sessão online como administrador para limpar os dados centrais.');
    if (saving) throw new Error('Aguarde a sincronização em curso antes de limpar os dados.');
    clearTimeout(saveTimer); saveTimer = null;
    emitStatus('syncing', 'A eliminar os dados comerciais da empresa…');
    const { data, error } = await client.rpc('reset_vendamais_business_data');
    if (error) { emitStatus('error', getErrorMessage(error)); throw error; }
    if (!data?.ok) throw new Error('O servidor não confirmou a limpeza dos dados.');
    savePendingSales([]);
    savePendingSaleUpdates([]);
    await refresh();
    emitStatus('online', 'Dados comerciais eliminados e sincronizados');
    return true;
  }
  async function resetPassword(email) {
    if (!client) createClient();
    const { error } = await client.auth.resetPasswordForEmail(String(email || '').trim(), { redirectTo: window.location.href });
    if (error) throw error;
    return true;
  }
  async function requestAccess(companyNif, fullName) {
    if (!client) createClient();
    const { data, error } = await client.rpc('request_vendamais_access', { p_company_nif: String(companyNif || '').trim(), p_full_name: String(fullName || '').trim() });
    if (error) throw error;
    return data;
  }
  async function inviteStaff(email, fullName, role, locationId) {
    if (!connected()) throw new Error('Inicie a sessão online como administrador.');
    const { data, error } = await client.rpc('invite_vendamais_staff', {
      p_email: String(email || '').trim(),
      p_full_name: String(fullName || '').trim(),
      p_role: String(role || 'Vendedor'),
      p_location_id: String(locationId || '')
    });
    if (error) throw error;
    return data;
  }
  async function invitations() {
    if (!connected()) return [];
    const { data, error } = await client.from('staff_invitations').select('id, email, full_name, role, location_id, status, created_at, expires_at, accepted_at').order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return data || [];
  }
  async function accessRequests() {
    if (!connected()) return [];
    const { data, error } = await client.from('access_requests').select('id, full_name, status, requested_at, user_id').eq('status', 'Pendente').order('requested_at', { ascending: true });
    if (error) throw error;
    return data || [];
  }
  async function reviewAccess(requestId, role, locationId, approve) {
    if (!connected()) throw new Error('Inicie a sessão online.');
    const { data, error } = await client.rpc('review_vendamais_access', { p_request_id: requestId, p_role: role, p_location_id: locationId || '', p_approve: Boolean(approve) });
    if (error) throw error;
    return data;
  }
  async function requestDiscount(payload) {
    if (!connected()) throw new Error('A aprovação remota de descontos exige sessão online activa.');
    const { data, error } = await client.rpc('request_vendamais_discount', { p_request: clone(payload) });
    if (error) throw error;
    return Array.isArray(data) ? data[0] : data;
  }
  async function discountRequests() {
    if (!connected()) throw new Error('Inicie sessão online para consultar os pedidos.');
    const { data, error } = await client.from('discount_requests').select('id, requester_id, requester_name, product_id, product_name, quantity, unit_price, discount_percent, discount_value, reason, location_id, cash_session_id, status, created_at, decision_note').eq('status', 'Pendente').order('created_at', { ascending: true });
    if (error) throw error;
    return data || [];
  }
  async function reviewDiscountRequest(requestId, approve, note = '') {
    if (!connected()) throw new Error('Inicie sessão online para aprovar descontos.');
    const { data, error } = await client.rpc('review_vendamais_discount', { p_request_id: requestId, p_approve: Boolean(approve), p_note: String(note || '').trim() });
    if (error) throw error;
    return Array.isArray(data) ? data[0] : data;
  }
  async function auditEvents() {
    if (!connected()) return [];
    const { data, error } = await client.from('audit_events').select('action, detail, event_data, entity_type, entity_id, location_id, severity, created_at, actor_id').order('created_at', { ascending: false }).limit(500);
    if (error) throw error;
    return data || [];
  }
  async function recordBackupAuditEvent(event) {
    if (!companyId || !authUserId) return { recorded: false, reason: 'session-context-unavailable' };
    const payload = {
      action: String(event?.action || '').trim().slice(0, 60),
      outcome: ['success', 'failure', 'cancelled', 'started'].includes(event?.outcome) ? event.outcome : 'success',
      backup_id: String(event?.backupId || '').trim().slice(0, 100),
      detail: String(event?.detail || '').trim().slice(0, 500),
      event_id: String(event?.eventId || `backup_audit_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`).slice(0, 120),
      occurred_at: String(event?.occurredAt || new Date().toISOString()).slice(0, 40)
    };
    if (!payload.action) throw new Error('Acção de auditoria inválida.');
    const queued = pendingBackupAudit();
    if (!queued.some(item => item.id === payload.event_id && item.companyId === companyId && item.userId === authUserId)) {
      queued.push({ id: payload.event_id, ...currentQueueOwner(), queuedAt: payload.occurred_at, attempts: 0, lastError: '', nextRetryAt: null, payload });
      savePendingBackupAudit(queued);
    }
    if (!connected() || navigator.onLine === false) return { recorded: false, queued: true, reason: 'offline' };
    await flushPendingBackupAudit();
    const stillPending = pendingBackupAudit().some(item => item.id === payload.event_id && ownsQueueItem(item));
    return stillPending ? { recorded: false, queued: true } : { recorded: true, queued: false };
  }
  async function flushPendingBackupAudit() {
    if (!connected() || navigator.onLine === false) return false;
    const all = pendingBackupAudit();
    const mine = all.filter(item => ownsQueueItem(item));
    if (!mine.length) return true;
    let remaining = all.filter(item => !ownsQueueItem(item));
    for (let index = 0; index < mine.length; index++) {
      const item = mine[index];
      if (!queueItemRetryable(item) || (item.nextRetryAt && Date.parse(item.nextRetryAt) > Date.now())) { remaining.push(...mine.slice(index)); break; }
      try {
        const attemptedAt = new Date().toISOString();
        saveAuditMetric('vendamais_backup_audit_last_attempt_v1', attemptedAt);
        const payload = { ...item.payload, delivery_mode: 'offline_queue' };
        const { error } = await client.rpc('record_vendamais_backup_audit', { p_event: payload });
        if (error) throw error;
        const sentAt = new Date().toISOString();
        const sentCount = Number(localStorage.getItem(scopedKey('vendamais_backup_audit_sent_count_v1')) || 0) + 1;
        saveAuditMetric('vendamais_backup_audit_sent_count_v1', sentCount);
        saveAuditMetric('vendamais_backup_audit_last_sent_v1', sentAt);
        clearAuditMetric('vendamais_backup_audit_last_error_v1');
      } catch (error) {
        const attempts = Number(item.attempts || 0) + 1;
        const message = safeError(error);
        const failure = classifySyncFailure(error);
        saveAuditMetric('vendamais_backup_audit_last_attempt_v1', new Date().toISOString());
        saveAuditMetric('vendamais_backup_audit_last_error_v1', message);
        remaining.push({ ...item, attempts, lastError: message, failureCategory: failure.category, retryable: failure.retryable, failureGuidance: failure.guidance, lastAttemptAt: new Date().toISOString(), nextRetryAt: failure.retryable ? new Date(Date.now() + retryDelay(attempts)).toISOString() : null }, ...mine.slice(index + 1));
        break;
      }
    }
    savePendingBackupAudit(remaining);
    if (remaining.some(item => ownsQueueItem(item))) emitStatus('pending', `${remaining.filter(item => ownsQueueItem(item)).length} evento(s) de auditoria aguardam envio.`);
    return !remaining.some(item => ownsQueueItem(item));
  }
  async function backups() {
    if (!connected()) throw new Error('Inicie sessão online para consultar as cópias centrais.');
    const { data, error } = await client.from('business_backups').select('id, created_at').order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    return data || [];
  }
  async function backupDetails(backupId) {
    if (!connected()) throw new Error('Inicie sessão online para descarregar uma cópia central.');
    const id = String(backupId || '').trim();
    if (!id) throw new Error('Identificador da cópia inválido.');
    const { data: backup, error } = await client.from('business_backups').select('id, created_at, state').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!backup?.state) throw new Error('A cópia central não foi encontrada ou não está acessível à sua conta.');
    // O estado geral guarda as vendas fora do JSON para evitar conflitos entre lojas.
    // Reconstituímos o livro até à data da cópia; não afirmamos que alterações
    // posteriores feitas em vendas antigas tenham histórico de versões.
    const sales = [];
    const pageSize = 1000;
    for (let from = 0; ; from += pageSize) {
      const to = from + pageSize - 1;
      const { data: rows, error: salesError } = await client.from('sales_ledger')
        .select('sale_data, occurred_at').lte('occurred_at', backup.created_at)
        .order('occurred_at', { ascending: true }).range(from, to);
      if (salesError) throw salesError;
      for (const row of rows || []) if (row.sale_data) sales.push(clone(row.sale_data));
      if (!rows || rows.length < pageSize) break;
    }
    const state = clone(backup.state);
    state.sales = sales;
    state.users = (state.users || []).map(user => ({ ...user, pinMustChange: true }));
    return { id: backup.id, createdAt: backup.created_at, state, salesCount: sales.length };
  }
  async function resetFinancialDiary() {
    if (!connected()) throw new Error('Inicie sessão online como administrador.');
    const { data, error } = await client.rpc('reset_vendamais_financial_diary');
    if (error) throw error;
    await refresh();
    return Array.isArray(data) ? data[0] : data;
  }
  async function signOut() {
    if (client) await client.auth.signOut();
    if (channel && client) client.removeChannel(channel);
    if (deviceHeartbeatTimer && typeof clearInterval === 'function') clearInterval(deviceHeartbeatTimer);
    deviceHeartbeatTimer = null;
    channel = null; companyId = ''; authUserId = ''; revision = null;
    emitStatus(config ? 'configured' : 'offline', config ? 'Base online configurada — inicie sessão.' : 'Só neste dispositivo');
  }
  function clearConfig() {
    signOut();
    config = null; client = null; persistConfig();
    emitStatus('offline', 'Só neste dispositivo');
  }
  return {
    setHooks(nextHooks) { hooks = { ...hooks, ...nextHooks }; hooks.onStatus?.(currentStatus); hooks.onPending?.(pendingCount()); },
    configure, prepare, signIn, bootstrap, signOut, clearConfig, scheduleSave, saveNow, recordSale, updateSale, createFiscalRecord, flushPendingSales, flushPendingState,
    resetPassword, clearBusinessData, resetFinancialDiary, requestAccess, inviteStaff, invitations, accessRequests, reviewAccess, requestDiscount, discountRequests, reviewDiscountRequest, auditEvents, recordBackupAuditEvent, flushPendingBackupAudit, backups, backupDetails, companyDevices, registerDeviceHeartbeat,
    configured, connected, pendingCount, pendingOperations: queueDiagnostics, syncOverview, diagnosticReport, retryPendingOperations, recoverPendingOperations, pendingRecoveryPlan, syncConflict: () => { const conflict = activeSyncConflict(); return conflict ? clone(conflict) : null; }, status: () => currentStatus, config: () => config
  };
})();
