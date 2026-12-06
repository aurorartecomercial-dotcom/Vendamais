# VendaMais — Protecção e recuperação de cópias (Etapa 5)

## Alterações
- A restauração exige as secções essenciais da cópia, incluindo produtos, utilizadores, lojas, vendas, compras, clientes, fornecedores e movimentos.
- Verifica administrador activo, formato/versão reconhecidos, versão de esquema não superior à aplicação e identificadores duplicados em colecções críticas.
- Compara quantidades da cópia com os dados actuais e avisa sobre secções vazias, reduções grandes ou nome de empresa diferente.
- Exige uma segunda confirmação quando identifica risco de perda/substituição de registos.
- Mantém o limite de 25 MB e rejeita ficheiros vazios.
- Descarrega uma cópia dos dados actuais antes de restaurar.
- Só avança com a sessão e a interface depois de `saveData()` confirmar que a gravação local foi concluída; se falhar, repõe o estado anterior em memória.

## Limites
- A cópia anterior é descarregada pelo navegador; o utilizador deve confirmar que o ficheiro foi guardado num local seguro.
- Não foi feita restauração de teste com dados reais, nem alteração do Supabase.
- A protecção não substitui cópias externas regulares nem valida a integridade semântica de cada movimento contabilístico.
- Nenhum produto, stock, venda ou saldo foi alterado durante esta implementação.
