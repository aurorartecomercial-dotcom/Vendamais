# VendaMais — Etapa 15: monitorização central de dispositivos

## Implementação
- Cada navegador mantém um identificador aleatório persistente já usado no diagnóstico de sincronização. O servidor recebe apenas esse identificador e uma etiqueta genérica de navegador/plataforma; não é criada uma impressão digital do equipamento.
- O heartbeat central regista empresa, dispositivo, utilizador autenticado, loja associada ao perfil, quantidade de operações pendentes, último contacto e última sincronização confirmada.
- O heartbeat ocorre ao carregar os dados online, após uma gravação geral confirmada e a cada 60 segundos enquanto a aplicação permanece aberta e online.
- A consulta central é feita por RPC e apenas um administrador activo da empresa pode consultar a lista. A tabela não permite leitura/escrita directa pelo cliente; as funções derivam empresa e utilizador da sessão autenticada.
- O painel mostra rótulo do dispositivo, utilizador, função, loja, operações pendentes, último contacto e última sincronização confirmada. O estado “Activo agora” significa contacto nos últimos 3 minutos; “Visto recentemente” até 30 minutos; depois disso, “Sem contacto recente”.
- A falha do heartbeat é isolada e não bloqueia vendas nem sincronização operacional.

## Activação necessária
Executar `supabase/2026-12-device-monitor-etapa15.sql` no SQL Editor depois das migrações base, das Etapas 12 e 13. Não executar antes de validar as migrações existentes no projecto. Esta implementação não aplica SQL automaticamente.

## Limitações
- A lista é por empresa; cada dispositivo aparece quando abre o VendaMais e consegue contactar o Supabase.
- Um navegador apagado/reinstalado pode gerar um novo identificador e aparecer como novo dispositivo.
- O número de pendentes representa a fila geral reportada pelo navegador, não é uma medição independente do servidor.
- Não foi feita ligação à base de dados real nem validação em vários computadores físicos.
- Nenhum dado operacional de produtos, stock, vendas, compras, caixa ou saldos foi alterado.
