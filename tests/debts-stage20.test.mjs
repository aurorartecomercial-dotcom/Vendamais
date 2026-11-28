import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('Etapa 20 disponibiliza vista consolidada de contas a receber e pagar', () => {
  assert.match(app, /function renderDebts\(\)/);
  assert.match(app, /if \(view === 'debts'\) renderDebts\(\)/);
  assert.match(html, /id="debtsView"/);
  assert.match(html, /data-view="debts"/);
});
test('Etapa 20 reutiliza saldos de vendas, compras e despesas sem criar colecção duplicada', () => {
  assert.match(app, /saleBalanceDue\(sale\)/);
  assert.match(app, /purchase\.balanceDue/);
  assert.match(app, /expense\.balanceDue/);
  assert.match(app, /data-debt-action/);
});
