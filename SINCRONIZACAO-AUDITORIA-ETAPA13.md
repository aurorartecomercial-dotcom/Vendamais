# VendaMais — Etapa 13: sincronização da auditoria offline

## O que muda
- Eventos de auditoria de cópias passam a entrar numa fila local separada da fila de vendas e do estado geral.
- A fila guarda apenas metadados: identificador do evento, empresa/utilizador proprietários no dispositivo, data original, acção, resultado, identificador da cópia e detalhe resumido.
- Quando a sessão da mesma conta/empresa volta a estar online, o VendaMais tenta entregar os eventos ao RPC `record_vendamais_backup_audit`.
- Falhas ficam na fila com número de tentativas, último erro e próxima tentativa, usando o mesmo atraso progressivo de sincronização.
- O reenvio manual de operações pendentes também tenta enviar auditoria.
- Cada evento tem um identificador estável; a migração SQL impede duplicação em reenvios.
- A função central continua a derivar empresa e operador da sessão autenticada e a exigir administrador activo.

## Activação no Supabase
1. Confirme que a Etapa 12 (`2026-12-backup-audit-etapa12.sql`) já foi executada.
2. Execute `supabase/2026-12-backup-audit-etapa13.sql` no SQL Editor do projecto.
3. Teste com uma conta Administrador: registe uma operação de cópia online, consulte o histórico central e confirme `event_data.delivery_mode = 'online'`.
4. Para testar offline, desligue temporariamente a internet, faça uma análise/descarga de cópia, volte a ligar e use “Tentar novamente” na sincronização. Confirme `event_data.delivery_mode = 'offline_queue'` e `offline_occurred_at`.

## Segurança e limites
- A fila é local ao navegador; limpar os dados do navegador antes da entrega elimina eventos ainda pendentes. Faça a reconexão antes de limpar/trocar de dispositivo.
- O utilizador e a empresa são verificados pelo servidor no momento da entrega. Eventos de outra conta/empresa não são enviados pela sessão actual.
- A data original do dispositivo é guardada como metadado informativo; `created_at` central continua a ser a hora em que o Supabase recebeu o evento.
- O SQL desta etapa não foi executado no Supabase real. Até aplicar a migração, eventos offline permanecem na fila local e o RPC pode rejeitar o novo formato.
- Não altera produtos, stock, vendas, compras, tesouraria, caixa ou saldos.
