# Etapa 15 — Monitorização central de dispositivos (corrigida)

## Compatibilidade com o Supabase real

Esta versão foi ajustada ao esquema confirmado do projecto VORA 313:

- `public.profiles`: `id`, `nome`, `role`, `ativo`;
- `public.is_admin()`: valida `auth.uid()`, `role = 'admin'` e `ativo = true`.

A migração não utiliza `public.companies`, `current_company_id()`, `company_id`, `location_id`, `full_name` nem `active`.

## O que acrescenta

- Registo central dos dispositivos por utilizador autenticado.
- Identificador persistente do navegador, nome genérico do navegador/plataforma e sem recolha de fingerprint de hardware.
- Último contacto, operações pendentes e última sincronização confirmada.
- Actualização periódica enquanto a sessão está ligada.
- Consulta global reservada ao administrador activo através de RPC `SECURITY DEFINER`.
- Tabela com RLS e sem permissões directas para `anon` ou `authenticated`; escrita e leitura passam pelas funções RPC.
- O monitor não bloqueia vendas nem sincronização se a chamada de presença falhar.

## Instalação

1. Fazer uma cópia de segurança normal do projecto.
2. No Supabase SQL Editor do projecto VORA 313, executar uma única vez `supabase/2026-12-device-monitor-etapa15.sql`.
3. Publicar os ficheiros desta versão do VendaMais.
4. Iniciar sessão num utilizador activo. O dispositivo será registado quando a aplicação estabelecer ligação online.
5. Entrar com o administrador e abrir **Dispositivos do VendaMais** na área de dados online.

A migração apenas cria a tabela e as funções de monitorização. Não altera produtos, stock, vendas, clientes, caixa, tesouraria ou saldos.

## Limitações

- “Activo agora” significa que houve contacto nos últimos 3 minutos; “Visto recentemente”, até 30 minutos.
- Um dispositivo sem ligação mantém o último registo conhecido; não é uma localização em tempo real.
- O identificador é local ao navegador. Limpar os dados do navegador ou mudar de navegador pode criar um novo registo.
- Os registos permanecem para histórico; esta etapa não implementa remoção automática de dispositivos antigos.

## Verificações

Executar `npm test` localmente. A migração SQL deve ser aplicada no Supabase pelo proprietário do projecto; esta entrega não executa alterações na base de dados.
