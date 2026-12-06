# VendaMais — Sincronização offline — Etapa 3

## Objectivo
Dar visibilidade às operações pendentes, guardar o motivo das falhas e permitir uma nova tentativa controlada sem duplicar ou misturar dados entre empresas.

## Implementado
- Cada operação pendente mantém contador de tentativas, data da última tentativa, último erro e próxima tentativa.
- As tentativas automáticas respeitam um intervalo progressivo (5 segundos, duplicando até ao limite de 15 minutos).
- A fila geral mantém a mesma identidade da operação enquanto é actualizada, preservando o histórico de falhas.
- `VendaMaisCloud.pendingOperations()` apresenta um resumo seguro das operações da sessão actual, sem expor os dados comerciais guardados na fila.
- `VendaMaisCloud.retryPendingOperations()` permite ao utilizador repetir manualmente as operações da empresa actualmente autenticada.
- A área de definições apresenta as operações pendentes, tipo, número de tentativas e último erro.
- Foi acrescentado o botão “Tentar sincronizar pendentes”.
- Operações de outras empresas/utilizadores continuam preservadas e nunca são enviadas pela sessão actual.

## Segurança
- A repetição manual só actua sobre operações da empresa e utilizador autenticados.
- A fila mantém os identificadores originais das vendas, respeitando a idempotência já existente no servidor.
- Conflitos de revisão continuam bloqueados; esta etapa não força a escolha de versão local/remota.
- Erros e detalhes são apresentados sem mostrar o conteúdo completo das operações comerciais.
- Não foi criada nem executada qualquer migração SQL.

## Ficheiros alterados
- `cloud.js`
- `app.js`
- `index.html`
- `tests/cloud-sync-queue.test.mjs`
- `SINCRONIZACAO-OFFLINE-ETAPA3.md`

## Validação
- `npm test`: 105 testes aprovados, 0 falhados.
- A validação usa ambiente de teste/simulação. É necessário testar em duas sessões reais ligadas ao Supabase antes de publicar em produção.

## Cuidados
Não limpar o armazenamento do navegador nem reinstalar o navegador enquanto existirem operações pendentes. Se houver conflito, não apagar nem escolher versões sem revisão.
