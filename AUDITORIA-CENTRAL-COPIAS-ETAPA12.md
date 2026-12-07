# VendaMais — Etapa 12: auditoria central de cópias e recuperação

## O que foi implementado
- O histórico local da Etapa 11 continua a ser gravado primeiro, no navegador.
- Quando existe sessão online e o operador autenticado é administrador, o VendaMais tenta enviar o evento para a função RPC `record_vendamais_backup_audit`.
- A função SQL deriva empresa e operador da sessão Supabase; não aceita `company_id` nem `actor_id` fornecidos pelo navegador.
- A função só aceita administradores activos, seis tipos de operação definidos e quatro resultados (`success`, `failure`, `cancelled`, `started`).
- São enviados apenas acção, resultado, identificador da cópia e detalhe resumido. Não é enviado o conteúdo do backup, PIN, palavra-passe, produtos, vendas ou saldos.
- O histórico de cópias passa a combinar os eventos centrais da empresa com os eventos locais deste navegador.
- Se o envio central falhar, o registo local permanece e a aplicação continua a funcionar.

## Activação necessária no Supabase
1. Abrir o SQL Editor do projecto correcto.
2. Confirmar que já foram aplicados `schema.sql`, `2026-11-professional-upgrade.sql` e `2026-11-audit-trail-etapa18.sql`.
3. Executar `supabase/2026-12-backup-audit-etapa12.sql`.
4. Iniciar sessão no VendaMais como administrador e fazer uma operação de análise/descarga de cópia.
5. Confirmar os eventos com a consulta de verificação no fim do SQL.

**Esta entrega não executa o SQL no Supabase.** Até a migração ser aplicada, a auditoria central não fica activa; o histórico local continua a funcionar.

## Limitações importantes
- Eventos gerados sem ligação ficam apenas no histórico local; esta etapa ainda não implementa uma fila offline para os reenviar mais tarde.
- O registo central é append-only para utilizadores autenticados comuns, mas não é um arquivo inviolável contra um operador com privilégios de proprietário da base de dados.
- O histórico central está sujeito às políticas de leitura já existentes em `audit_events` (empresa actual e gestor/administrador).

## Segurança e preservação
Migração aditiva. Não altera produtos, stock, vendas, compras, tesouraria, caixa, movimentos nem saldos. Não altera permissões de leitura existentes nem concede escrita directa na tabela `audit_events`.
