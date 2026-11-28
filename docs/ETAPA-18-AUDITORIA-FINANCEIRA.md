# Etapa 18 — Auditoria financeira e histórico de alterações

## Objectivo
Melhorar o trilho de auditoria para que a gestão consiga pesquisar acções, identificar o utilizador e a loja, consultar alterações relevantes e exportar o histórico.

## O que foi acrescentado
- Cada evento local guarda data/hora, utilizador, função, loja, acção, detalhe e tipo de registo.
- A correcção de uma despesa guarda os valores anteriores e posteriores (valor, categoria, tipo de custo e montante já pago).
- Pesquisa por texto, filtro por tipo de registo e intervalo de datas.
- Exportação CSV do resultado filtrado, compatível com folhas de cálculo.
- A consulta online inclui os metadados estruturados do evento central.
- O histórico local mantém até 1.000 eventos no equipamento.
- A migração central acrescenta metadados à tabela `audit_events` e revoga UPDATE, DELETE e TRUNCATE para `anon` e `authenticated`; a gravação central continua a ser feita pela função `SECURITY DEFINER`.

## Aplicação da migração Supabase
1. Fazer cópia de segurança do projecto e da base de dados.
2. Abrir Supabase → SQL Editor.
3. Executar o ficheiro `supabase/2026-11-audit-trail-etapa18.sql`.
4. Confirmar que `audit_events` tem as colunas `entity_type`, `entity_id`, `location_id` e `severity`.
5. Iniciar sessão online no VendaMais, corrigir uma despesa de teste e confirmar que o evento central aparece na auditoria com os valores antes/depois.

## Como utilizar
1. Abrir Definições → Auditoria.
2. Pesquisar por descrição, acção ou utilizador.
3. Seleccionar o tipo e/ou o intervalo de datas.
4. Exportar CSV para guardar ou analisar o resultado filtrado.

## Limites e segurança
- O histórico local existe apenas no equipamento e pode desaparecer se os dados locais forem apagados ou substituídos por uma cópia antiga.
- O histórico central exige que a migração esteja aplicada e que o utilizador esteja autenticado online.
- As permissões impedem alterações directas por utilizadores normais, mas proprietários da base de dados e administradores com privilégios elevados continuam a ter controlo administrativo. Não se deve chamar a isto arquivo inviolável.
- A auditoria é um controlo interno; não equivale a auditoria independente, assinatura digital ou certificação AGT.
- A exportação CSV contém os registos que passam pelos filtros e estão disponíveis no momento da exportação.
