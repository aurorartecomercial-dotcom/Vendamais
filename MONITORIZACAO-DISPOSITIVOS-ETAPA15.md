# VendaMais — Etapa 15 corrigida: monitorização global de dispositivos

## Compatibilidade com o Supabase VORA 313
A migração usa a tabela `public.profiles` e a função `public.is_admin()` confirmadas na base de dados real. Não utiliza `companies`, `company_id`, `current_company_id()`, `location_id`, `active` ou `full_name`.

## Funcionamento
- Cada navegador mantém um identificador aleatório persistente e envia uma etiqueta genérica do navegador/plataforma; não é criada uma impressão digital do equipamento.
- O heartbeat regista utilizador autenticado, dispositivo, operações pendentes, último contacto e última sincronização confirmada.
- A lista é global: um administrador activo pode consultar os dispositivos de todos os utilizadores.
- Os utilizadores só podem registar/actualizar os seus próprios dispositivos; não existe leitura directa da tabela pelo navegador.
- A consulta global é protegida por `public.is_admin()`.
- A falha do heartbeat é isolada e não bloqueia vendas nem sincronização operacional.

## Activação
Executar `supabase/2026-12-device-monitor-etapa15.sql` no SQL Editor do projecto VORA 313. A migração não é executada automaticamente. Depois, iniciar sessão em dois navegadores/dispositivos e confirmar que ambos aparecem na consulta administrativa.

## Limitações e privacidade
- Um dispositivo só aparece depois de iniciar sessão e conseguir contactar o Supabase.
- Apagar os dados do navegador pode criar um novo identificador.
- A quantidade de pendentes é reportada pelo navegador e não auditada independentemente pelo servidor.
- Não foi feita ligação à base de dados real nem teste físico em vários equipamentos.
- Não são guardados clientes, produtos, stock, vendas, compras, caixa ou saldos nesta tabela.
