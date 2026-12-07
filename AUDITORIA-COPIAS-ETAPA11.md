# Etapa 11 — Histórico de auditoria de cópias e recuperação

## Implementação
- Histórico separado em `localStorage` (`vendamais_backup_recovery_audit_v1`), sem misturar os eventos com o estado comercial restaurável.
- Limite de 200 eventos, com data/hora, empresa, operador, função, identificador do operador, acção, resultado, identificador da cópia e detalhe resumido.
- Regista análise e descarga de cópias automáticas locais e cópias online.
- Regista início, conclusão, falha e cancelamento de recuperação local; preserva a identidade do operador que iniciou a recuperação, mesmo quando o utilizador da sessão muda após o restauro.
- Consulta do histórico disponível apenas a administradores, a partir da janela de cópias automáticas.
- Não guarda conteúdo de cópias, PINs, palavras-passe ou dados de clientes no histórico.

## Limitações importantes
- O histórico é local ao navegador/dispositivo e pode ser apagado por quem controla esse navegador. Não é prova inviolável nem histórico central multi-dispositivo.
- Não foi feita escrita na tabela `audit_events` do Supabase: as permissões/RLS e o contrato de inserção não foram validados nesta etapa.
- Os registos antigos anteriores à Etapa 11 não são reconstruídos retroactivamente.
- Nenhum restauro é executado automaticamente por esta funcionalidade.

## Segurança e dados
- Não altera produtos, stock, vendas, compras, caixa ou saldos.
- Não executa SQL nem altera dados reais no Supabase.
