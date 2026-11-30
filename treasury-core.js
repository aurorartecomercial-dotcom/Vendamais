/* Cálculos puros de tesouraria e reconciliação bancária. */
(function attachVendaMaisTreasury(root) {
  'use strict';
  const roundMoney = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
  function calculateBankReconciliation(expectedValue, statementValue) {
    const expected = Number(expectedValue), statement = Number(statementValue);
    if (!Number.isFinite(expected) || expected < 0 || !Number.isFinite(statement) || statement < 0) throw new RangeError('Os saldos bancários devem ser números válidos e não negativos.');
    const difference = roundMoney(statement - expected);
    return { expected: roundMoney(expected), statement: roundMoney(statement), difference, status: difference === 0 ? 'Conferido' : difference > 0 ? 'Banco acima do sistema' : 'Banco abaixo do sistema' };
  }
  function splitCsvLine(line, delimiter) {
    const cells = []; let value = ''; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"' && quoted) { value += '"'; i++; }
      else if (ch === '"') quoted = !quoted;
      else if (ch === delimiter && !quoted) { cells.push(value.trim()); value = ''; }
      else value += ch;
    }
    cells.push(value.trim()); return cells;
  }
  function parseBankStatementCsv(input) {
    const source = String(input || '').replace(/^\uFEFF/, '').trim();
    if (!source) throw new Error('O extrato está vazio.');
    const lines = source.split(/\r?\n/).filter(line => line.trim());
    const first = lines[0]; const delimiters = [';', ',', '\t'];
    const delimiter = delimiters.sort((a,b) => splitCsvLine(first,b).length - splitCsvLine(first,a).length)[0];
    const headers = splitCsvLine(first, delimiter).map(h => h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,''));
    const find = (...names) => headers.findIndex(h => names.includes(h));
    const dateIndex = find('data','date','datamovimento','movementdate');
    const descriptionIndex = find('descricao','description','historico','memo','detalhe');
    const debitIndex = find('debito','debit','saida','outflow');
    const creditIndex = find('credito','credit','entrada','inflow');
    const amountIndex = find('valor','amount','montante');
    const typeIndex = find('tipo','type','natureza');
    if (dateIndex < 0 || descriptionIndex < 0 || (debitIndex < 0 && creditIndex < 0 && amountIndex < 0)) throw new Error('Cabeçalhos não reconhecidos. Use: data;descricao;debito;credito (ou data;descricao;valor;tipo).');
    const parseAmount = raw => { let s = String(raw || '').replace(/[\sKz]/gi,'').replace(/[^0-9,.-]/g,''); if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g,'').replace(',','.') : s.replace(/,/g,''); else s = s.replace(',','.'); return s ? Number(s) : 0; };
    const rows = lines.slice(1).map((line, index) => {
      const cells = splitCsvLine(line, delimiter); const dateRaw = cells[dateIndex] || '';
      let date = dateRaw; const m = dateRaw.match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/); if (m) date = `${m[3]}-${m[2]}-${m[1]}`;
      const description = cells[descriptionIndex] || '';
      let amount;
      if (debitIndex >= 0 || creditIndex >= 0) amount = roundMoney(parseAmount(cells[creditIndex] || 0) - parseAmount(cells[debitIndex] || 0));
      else { amount = parseAmount(cells[amountIndex]); const type = String(cells[typeIndex] || '').toLowerCase(); if (/debito|debit|saida|out/.test(type)) amount = -Math.abs(amount); else amount = Math.abs(amount); }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !description || !Number.isFinite(amount)) throw new Error(`Linha ${index + 2}: data, descrição ou valor inválido.`);
      return { date, description, amount, sourceLine: index + 2 };
    });
    if (!rows.length) throw new Error('O extrato não contém movimentos.');
    return rows;
  }
  function matchBankStatementLines(lines, journalEntries, options = {}) {
    const toleranceDays = Number.isInteger(options.toleranceDays) ? options.toleranceDays : 3;
    const used = new Set();
    return lines.map(line => {
      const candidates = (journalEntries || []).filter(entry => !used.has(entry.id)).map(entry => {
        const impact = roundMoney(Number(entry.bankAccountImpact ?? 0));
        const entryDate = String(entry.date || entry.createdAt || '').slice(0,10);
        const dayDiff = Math.abs((Date.parse(`${line.date}T00:00:00Z`) - Date.parse(`${entryDate}T00:00:00Z`)) / 86400000);
        const descriptionMatch = String(entry.description || '').toLowerCase().includes(String(line.description || '').toLowerCase()) || String(line.description || '').toLowerCase().includes(String(entry.description || '').toLowerCase());
        return { entry, impact, dayDiff, descriptionMatch };
      }).filter(x => Math.abs(x.impact - line.amount) < 0.01 && x.dayDiff <= toleranceDays).sort((a,b) => Number(b.descriptionMatch) - Number(a.descriptionMatch) || a.dayDiff - b.dayDiff);
      const best = candidates[0]; if (best) used.add(best.entry.id);
      return { ...line, matchedEntryId: best?.entry.id || '', matchStatus: best ? 'Correspondência sugerida' : 'Por conferir' };
    });
  }
  root.VendaMaisTreasury = Object.freeze({ roundMoney, calculateBankReconciliation, parseBankStatementCsv, matchBankStatementLines });
})(typeof window !== 'undefined' ? window : globalThis);
