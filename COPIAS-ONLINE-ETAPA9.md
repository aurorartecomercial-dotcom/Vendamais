# VendaMais — Cópias de segurança online (Etapa 9)

## O que foi implementado
- Consulta das cópias diárias já guardadas em `public.business_backups` no Supabase.
- Descarregamento individual de uma cópia central pelo administrador/gerente.
- Reconstituição do campo `sales` através do `sales_ledger`, filtrando vendas com `occurred_at` até à data/hora da cópia e paginando em blocos de 1.000 registos.
- Exportação JSON com metadados de origem, identificação da cópia, política de PIN e checksum SHA-256 portátil (`payload-json`).
- A interface explica que o descarregamento não recupera nem substitui dados.

## Limitações importantes
- O estado central `business_backups.state` guarda o estado geral sem `sales`; as vendas são mantidas em `sales_ledger`.
- O livro central não mantém versões históricas de alterações posteriores feitas em vendas antigas. Por isso, o ficheiro exportado não deve ser tratado como uma imagem histórica perfeita ao segundo.
- Esta etapa não implementa restauro directo do Supabase. O ficheiro pode ser guardado externamente; a recuperação online será tratada numa etapa própria depois de validar estratégia de reconciliação e permissões.
- O projecto Supabase tem de ter as migrações/tabelas e políticas RLS existentes (`business_backups` e `sales_ledger`). Não foi executado SQL nem alterada a base online.

## Segurança e preservação
- Consulta protegida pelas políticas RLS existentes; interface limitada a administradores/gerentes.
- PINs não são exportados; os utilizadores são marcados para definir novo PIN.
- Não foram alterados produtos, stock, vendas, saldos, compras ou dados da empresa durante a implementação.
