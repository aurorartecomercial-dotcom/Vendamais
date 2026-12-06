# VendaMais — Sincronização offline (Etapa 1)

## Alterações

- Criada uma fila local de alterações gerais (`vendamais_pending_state_changes_v1`).
- Cada registo da fila contém empresa, utilizador autenticado, revisão de origem, datas e cópia serializada do estado.
- A cópia geral exclui vendas (mantidas no `sales_ledger`) e PINs locais.
- A fila mantém apenas a versão mais recente do estado por empresa/utilizador, preservando a revisão original até confirmação.
- A sincronização geral é tentada antes da fila de vendas.
- Ao regressar a ligação, a aplicação tenta retomar as operações gerais e as vendas pendentes.
- As filas de vendas e actualizações passam a exigir correspondência com a empresa e o utilizador activos. Registos antigos sem identificação suficiente ou pertencentes a outra sessão são preservados e não são enviados automaticamente.
- Conflitos de revisão mantêm a cópia local pendente e apresentam aviso; não é feito refresh destrutivo nem substituição automática dos dados remotos.
- A interface identifica operações pendentes em vez de indicar apenas vendas pendentes.

## Testes

Foram acrescentados testes de comportamento para:

1. Persistência de alterações gerais offline, com separação por empresa/utilizador e exclusão de PINs/vendas.
2. Isolamento da fila quando outra empresa inicia sessão no mesmo navegador.
3. Preservação da fila quando o servidor indica conflito de revisão.

Resultado da bateria completa: **101 testes aprovados, 0 falhados**; verificação de sintaxe e estrutura aprovada.

## Limites e cuidados

- Os testes usam um cliente Supabase simulado. Não comprovam o comportamento do projecto Supabase de produção nem as políticas RLS activas.
- Não foi executada nenhuma migração SQL nem alterada qualquer tabela remota.
- As filas antigas sem identificação de empresa/utilizador são mantidas localmente por segurança; não são reencaminhadas automaticamente. Devem ser revistas antes de limpar os dados do navegador.
- Um conflito de revisão exige revisão controlada. Esta etapa evita sobrescrever dados, mas ainda não implementa fusão automática campo a campo entre duas versões concorrentes.
- A fila usa armazenamento local do navegador. Não limpar os dados do site nem desinstalar o navegador enquanto houver operações pendentes.
