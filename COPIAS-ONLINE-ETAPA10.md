# VendaMais — Preparação segura da recuperação online (Etapa 10)

## O que foi implementado
- A lista de cópias centrais passou a disponibilizar a acção **Analisar** antes de descarregar.
- A análise carrega os detalhes da cópia, valida a estrutura com `validateBackupPayload` e compara os volumes com os dados actualmente abertos através de `assessBackupRestore`.
- A pré-visualização mostra empresa, data, identificador, contagens de produtos/vendas/compras e outras secções disponíveis.
- A análise identifica diferenças de volume e apresenta a limitação histórica do `sales_ledger`.
- A partir da análise, o utilizador pode descarregar o JSON com checksum SHA-256, usando o fluxo já existente.
- O ficheiro descarregado pode depois ser aplicado por **Definições → Cópia de segurança → Restaurar cópia**. Esse fluxo existente valida o checksum, pede confirmação, prepara uma cópia local anterior e só então substitui os dados locais.

## Limites de segurança
- Esta etapa **não faz restauro directo no Supabase** e não altera o `business_snapshots` nem o `sales_ledger`.
- A recuperação preparada por este fluxo é local, através do importador já existente.
- O livro de vendas é reconstituído por `occurred_at` até à data da cópia; alterações posteriores feitas em vendas antigas não têm histórico de versões. A pré-visualização avisa desta limitação.
- Não foi executado SQL, não foram alteradas políticas RLS e não foram feitas chamadas de escrita à base de dados.
- Não foram alterados produtos, stock, vendas, compras, caixa, tesouraria ou saldos reais durante a implementação.

## Testes
- Testes automatizados verificam que a análise usa a validação estrutural e a comparação de volumes antes de oferecer o descarregamento.
- Verificam também que a interface explica explicitamente que a recuperação não escreve automaticamente no Supabase.
