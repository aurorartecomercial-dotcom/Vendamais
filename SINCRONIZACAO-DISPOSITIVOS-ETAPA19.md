# Etapa 19 — Histórico de incidentes de sincronização

## Objectivo
Registar quando uma condição de alerta do monitor de dispositivos é detectada e quando deixa de ser identificada, para facilitar o diagnóstico operacional.

## O que foi acrescentado
- Histórico local de incidentes, separado dos dados comerciais.
- Registo de abertura de alerta quando uma condição aparece na consulta do monitor.
- Registo de resolução quando a condição deixa de aparecer numa consulta posterior.
- Data/hora, dispositivo, utilizador, tipo de condição, severidade e descrição resumida.
- Consulta do histórico através do botão «Histórico de incidentes» no painel de dispositivos.
- Limite de 300 eventos para controlar o espaço utilizado.
- Escape de conteúdo apresentado na interface e mensagem acessível quando ainda não existem eventos.

## Segurança e limites
- O histórico fica no armazenamento local do navegador onde o administrador consulta o monitor; não é sincronizado com o Supabase nem partilhado automaticamente entre computadores.
- A consulta do histórico exige a verificação de administrador já usada pelo painel.
- Um evento «Resolvido» significa apenas que a condição deixou de ser devolvida pela consulta seguinte; não é uma confirmação independente de recuperação ou ausência de perda de dados.
- Se o armazenamento local estiver indisponível, o monitor continua a funcionar, mas pode não guardar o histórico.
- Não foi criada migração SQL nem alterada a base de dados.
- Não são alterados produtos, stock, vendas, clientes, caixa ou saldos financeiros.
