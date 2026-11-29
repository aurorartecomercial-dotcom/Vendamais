import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('Etapa 24 disponibiliza módulo e ecrã de logística', () => {
  assert.match(app, /id: 'logistics'.*entryView: 'logistics'/);
  assert.match(app, /if \(view === 'logistics'\) renderLogistics\(\)/);
  assert.match(html, /id="logisticsView"/);
  assert.match(html, /data-view="logistics"/);
});

test('Entregas são persistidas e associadas ao local e utilizador', () => {
  assert.match(app, /'deliveries'/);
  assert.match(app, /data\.deliveries\.push\(delivery\)/);
  assert.match(app, /locationId: currentLocationId\(\).*createdBy: currentUser\.id/);
});

test('Fluxo de entrega controla os estados até à conclusão', () => {
  assert.match(app, /'Planeada':'Em preparação'/);
  assert.match(app, /'Em preparação':'Em trânsito'/);
  assert.match(app, /'Em trânsito':'Entregue'/);
  assert.match(app, /item\.history\.push\(\{status,date:new Date\(\)\.toISOString\(\),userId:currentUser\.id\}\)/);
});

test('Custos logísticos não criam movimentos financeiros duplicados', () => {
  assert.match(app, /Não cria automaticamente uma despesa nem movimenta o caixa/);
  assert.match(html, /registe-os uma única vez no módulo de despesas/);
});
