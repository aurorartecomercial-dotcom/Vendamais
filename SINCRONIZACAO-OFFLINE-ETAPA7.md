# VendaMais — Etapa 7: recuperação segura de cópias automáticas

## Implementado
- A lista de cópias automáticas permite analisar/recuperar sem descarregar primeiro.
- A análise mostra data, empresa e resumo das secções principais.
- O payload passa pela mesma validação estrutural usada no restauro de ficheiros JSON.
- A análise compara a cópia com os dados actuais e mostra avisos.
- A recuperação só começa após confirmação explícita; se houver avisos, exige uma segunda confirmação.
- Antes de substituir os dados, prepara uma cópia do estado actual para descarregar.
- Se a gravação do estado recuperado falhar, repõe a referência e tenta guardar novamente o estado anterior.
- A interface adapta as acções a ecrãs pequenos.

## Limites e cuidados
- As cópias automáticas continuam locais ao navegador/dispositivo, no IndexedDB existente.
- A recuperação substitui o estado de negócio actual pelo estado da cópia seleccionada.
- Os PINs continuam excluídos; os utilizadores poderão ter de definir um novo PIN.
- Não foi executada qualquer operação no Supabase.
- Não foram alterados dados reais de stock, produtos, vendas, caixa ou tesouraria durante a implementação.
- Os testes automatizados não substituem um ensaio manual de recuperação numa cópia de teste.
