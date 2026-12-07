# VendaMais — Etapa 14: painel de controlo da auditoria e sincronização

## O que mudou
- O painel de Definições apresenta métricas próprias para a fila de auditoria de cópias: eventos pendentes, envios confirmados neste navegador e data/hora do último envio central confirmado.
- O painel apresenta a última falha de envio da auditoria, quando existe.
- O contador de envios só aumenta depois de o RPC `record_vendamais_backup_audit` responder sem erro. A fila só é removida após esse sucesso; em caso de falha, mantém o evento, tentativas, erro e próxima tentativa.
- Os indicadores são actualizados quando a fila muda, sem exigir recarregar a página.
- O painel adapta-se a ecrãs pequenos.

## Limites importantes
- O contador de envios e a data de último envio são métricas locais deste navegador/dispositivo, não totais globais da empresa.
- A fila continua separada por empresa e utilizador autenticado.
- O envio central depende das migrações das Etapas 12 e 13 estarem aplicadas no Supabase e de existir sessão de administrador activa.
- Não foi feita ligação de teste à base Supabase real nem foram executadas migrações.
- Não foram alterados produtos, stock, vendas, compras, caixa ou saldos.
