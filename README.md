# VendaMais

> Sistema de ponto de venda, inventário e gestão comercial para pequenos e médios negócios, com modo local e sincronização online multi-loja.

VendaMais reúne vendas, clientes, fornecedores, compras, inventário e balanço num único painel simples de usar. É uma aplicação web estática: funciona num navegador moderno sem servidor, instalação ou dependências externas.

## Funcionalidades

| Área | O que permite fazer |
| --- | --- |
| Ponto de venda | Procurar artigos, montar carrinho, aplicar desconto, escolher cliente e meio de pagamento. |
| Recibos | Gerar uma janela de impressão após a conclusão de cada venda. |
| Produtos e stock | Registar códigos, categorias, preço de custo, preço de venda e limite mínimo, com stock separado por local. |
| Lojas & armazéns | Criar locais de operação, consultar stock por loja/armazém e atribuir cada vendedor ao seu local. |
| Identidade visual | Escolher uma combinação de cores para a empresa e uma cor individual para identificar cada loja. |
| Inventário | Registar entradas, saídas, ajustes e transferências rastreáveis entre locais. |
| Compras | Registar compras por fornecedor e local de entrada, actualizando automaticamente custo e stock. |
| Clientes e fornecedores | Manter contactos, NIF, morada e histórico comercial. |
| Clientes empresariais e crédito | Distinguir particular/empresa, exigir NIF empresarial, definir crédito, emitir venda a crédito e registar recebimentos. |
| Caixa e turnos | Abrir e fechar caixa por operador, controlar fundo inicial, movimentos físicos, contagem e diferenças. |
| Documentos e devoluções | Consultar e imprimir documentos; processar devoluções com nota de crédito interna e reposição de stock. |
| Operação | Acesso por PIN com perfis distintos de Administrador, Gerente e Vendedor. A gestão cria as lojas e atribui cada vendedor a uma loja já existente. O vendedor tem um painel individual com as próprias vendas, faturação, ticket médio e estado do seu caixa. |
| Stock avançado | Código de barras, unidade, armazém, lote e aviso de validade próxima. |
| Balanço | Consultar faturação, IVA, custo dos produtos vendidos, margem, pagamentos e artigos mais vendidos. |
| Gestão financeira por loja | Comparar faturação com e sem IVA, custos fixos e variáveis, custo histórico dos produtos e resultado estimado de cada loja ou de todas em conjunto. |
| Dados online multi-loja | Liga a empresa a uma base Supabase segura: a venda é registada no livro central antes da confirmação e o administrador recebe o fecho diário de cada loja. |
| Despesas recorrentes | Registar despesas únicas ou mensais (renda, salários, internet, energia), classificadas por tipo de custo e loja. |
| Vendas semanais | Consultar a faturação por Semana 1 a Semana 5 de cada mês. |
| Relatório por vendedor | Consultar as vendas de cada vendedor por dia e por mês, com quantidade de vendas, faturação, média e valor por receber. |
| Segurança dos dados | Exportar/restaurar cópias completas em JSON e relatórios organizados em Excel. |

## Requisitos

- Navegador actual: Edge, Chrome ou Firefox.
- Opcional para desenvolvimento: [Node.js](https://nodejs.org/) 20 ou superior.

## Começar rapidamente

### Utilização directa

Abra o ficheiro `index.html` no navegador. A aplicação inicia com dados de demonstração e guarda as alterações apenas no navegador desse computador.

No primeiro acesso, seleccione o utilizador e use o PIN temporário `0000`. O sistema obriga a criar um PIN pessoal antes de continuar. Crie os restantes utilizadores em **Definições → Gestão de lojas e vendedores → Utilizadores**.

### Desenvolvimento local

```bash
git clone https://github.com/SEU-UTILIZADOR/vendamais.git
cd vendamais
npm run serve
```

Depois abra `http://localhost:4173`.

Não há dependências para instalar. O comando usa apenas o Node.js para disponibilizar os ficheiros localmente.

## Comandos

```bash
npm run serve   # inicia servidor local em http://localhost:4173
npm run check   # valida sintaxe e estrutura essencial do projecto
npm test        # executa a mesma validação
```

Para usar outra porta:

```bash
PORT=8080 npm run serve
```

No Windows PowerShell:

```powershell
$env:PORT=8080; npm run serve
```

## Evolução para ERP modular

O plano técnico de reorganização da interface, separação por perfil e evolução modular está em [docs/ROADMAP-ERP-MODULAR.md](docs/ROADMAP-ERP-MODULAR.md). O plano preserva o núcleo comercial e financeiro existente e define critérios de segurança e aceitação por fase.

## Estrutura do projecto

```text
vendamais/
├── index.html              # estrutura e ecrãs da aplicação
├── styles.css              # design responsivo
├── app.js                  # lógica de vendas, stock, relatórios e backups
├── cloud.js                # login e sincronização com a base online
├── supabase-config.js       # URL/chave pública opcional para todos os dispositivos
├── package.json            # comandos de desenvolvimento e validação
├── scripts/
│   ├── serve.mjs           # servidor local sem dependências
│   └── verify.mjs          # verificações automatizadas
├── docs/ARQUITETURA.md     # modelo de dados e fluxos principais
├── supabase/schema.sql     # estrutura segura da base central
└── .github/workflows/ci.yml # validação automática no GitHub Actions
```

## Dados, cópias e privacidade

- Sem ligação online, os dados são guardados em `localStorage` do navegador.
- Com **Definições → Ligar dados online**, a empresa passa a usar Supabase: as vendas são gravadas num livro central e catálogo/stock/configurações são sincronizados entre lojas. A cópia local passa a ser apenas uma cópia de trabalho.
- Crie uma cópia periódica em **Definições → Guardar cópia**.
- Para mudar de computador, use **Restaurar cópia** no novo navegador.
- Limpar os dados do navegador sem criar uma cópia apaga os registos locais.
- Em cada venda, a aplicação guarda uma cópia do nome, NIF e morada de facturação do cliente para preservar o documento mesmo depois de a ficha ser alterada.
- Em **Balanço & relatórios**, use **Exportar relatório Excel**. O ficheiro contém resumo, vendas, artigos vendidos, stock, clientes, fornecedores, despesas, lojas, custos fixos e três folhas de desempenho dos vendedores, com colunas já preparadas para filtrar no Excel.
- Para começar a trabalhar apenas com os seus dados, guarde primeiro uma cópia e use **Definições → Limpar dados comerciais**. Esta operação mantém a empresa e os utilizadores, mas remove produtos, clientes, fornecedores, documentos, compras, stock e movimentos.
- As cópias de segurança não incluem PINs. Após restaurar uma cópia, cada utilizador entra com o PIN temporário `0000` e cria um PIN novo.

## Áreas e permissões

| Perfil | Acesso permitido |
| --- | --- |
| Administrador | Todas as áreas. Gere utilizadores, PINs, definições, cópias, integrações e limpeza de dados. |
| Gerente | Vendas, produtos, stock, inventário, clientes, fornecedores, compras, caixa, documentos, devoluções e relatórios. Não altera utilizadores nem definições gerais. |
| Vendedor | Apenas nova venda, abertura/fecho do próprio caixa e consulta/impressão dos documentos que emitiu. Pode cadastrar um cliente durante a venda, mas não muda preços, stock, compras, fornecedores ou relatórios. |

O administrador define o local atribuído ao criar cada utilizador. O vendedor fica automaticamente limitado a esse local; administradores e gerentes podem seleccionar o local de operação no topo da aplicação. Para mover mercadoria, use **Inventário → Transferir stock**, nunca ajuste manualmente ambos os lados.

> No modo local, esta separação protege apenas a operação no navegador. Para segurança real entre computadores, ligue a base online e use uma conta individual para cada operador.

## Preparação para produção

Esta edição inclui a ligação opcional a Supabase para operação com lojas e computadores diferentes. Consulte o guia completo de [dados online, utilizadores e publicação no GitHub Pages](docs/ONLINE.md) antes de a activar.

Para uma operação multi-loja em produção, execute também a [actualização profissional da base](docs/PROFESSIONAL.md). Ela torna o registo de venda/stock atómico, activa cópias e auditoria centrais, permite pedidos de acesso por vendedor e adiciona sincronização automática de vendas pendentes.

Para uma operação comercial com vários utilizadores, caixas ou filiais:

1. Crie o projecto Supabase e execute `supabase/schema.sql`.
2. Crie contas individuais e atribua-as à loja certa.
3. Publique o código no GitHub Pages ou noutra hospedagem HTTPS.
4. Lembre-se de ligar facturação à solução certificada/regras fiscais aplicáveis em Angola.

> O projecto não substitui software de facturação certificado nem valida obrigações fiscais. Confirme as regras aplicáveis antes de o usar para emissão oficial de documentos.

Consulte também [Produção e segurança](docs/PRODUCAO.md): as credenciais bancárias e a certificação devem ser configuradas pela empresa antes da operação comercial.

## Contribuir

Contribuições são bem-vindas. Consulte [CONTRIBUTING.md](CONTRIBUTING.md), crie uma branch descritiva e execute `npm run check` antes de abrir um pull request.

## Licença

Distribuído sob a licença [MIT](LICENSE).


### Aprovação remota de descontos

Na versão 2.0.2, o vendedor pode solicitar um desconto para um único produto directamente no carrinho. O administrador aprova ou rejeita no seu próprio computador, sem abrir caixa nem criar uma segunda venda. Para instalações online, execute a migração `supabase/2026-11-discount-approval.sql` depois das migrações base e financeiras. Ambos os utilizadores devem estar ligados à mesma empresa Supabase.


## Pedidos de movimentos de caixa (2.2.0)

O vendedor pode solicitar uma entrada ou saída no seu turno aberto, indicando valor e motivo. O Administrador aprova ou rejeita na área **Caixa & turnos**. Quando aprovado, o movimento é lançado no turno original. O vendedor acompanha o estado dos próprios pedidos. O catálogo da Nova venda inclui setas para percorrer a lista de produtos.

**Importante:** antes de usar este fluxo em produção online com vários utilizadores, implemente a validação transaccional no servidor Supabase. A validação actual da interface e do estado sincronizado não impede adulteração directa do pedido por um utilizador tecnicamente experiente.

## Segurança de movimentos de caixa (actualização 2026-11)

Para activar a aprovação segura de movimentos de caixa no ambiente online, execute no SQL Editor do Supabase o ficheiro `supabase/2026-11-cash-approval-security.sql`, depois de aplicar `schema.sql` e os upgrades SQL anteriores do projecto. Esta migração substitui a função `save_vendamais_state` por uma versão que valida as alterações no servidor: o vendedor só consegue acrescentar pedidos pendentes associados ao seu próprio turno aberto; não consegue lançar movimentos directamente, editar/apagar pedidos ou decidir pedidos; e apenas o perfil `Administrador` pode aprovar/rejeitar pedidos. O `Gerente` mantém os movimentos manuais que já lhe são permitidos, mas não decide pedidos de vendedores.

A migração deve ser aplicada antes de disponibilizar a versão online. Faça primeiro uma cópia de segurança do projecto Supabase. A interface local/offline não substitui esta validação no servidor.


## Diário financeiro

A versão actual inclui um diário financeiro idempotente em **Balanço & relatórios → Diário financeiro**. Consulte `docs/DIARIO-FINANCEIRO.md` para as regras de caixa, lucro, estoque, contas a receber e contas a pagar, bem como a migração compatível com os dados locais anteriores.


### Áreas de trabalho

- **Administrador:** entrada própria no Painel administrativo, com atalhos para definições, relatórios e módulos.
- **Gerente e Vendedor:** entrada na Área operacional, com menus limitados às permissões do respectivo perfil.
- A separação da interface não substitui políticas de autorização no servidor.


### Versão 2.4.0 — ERP modular consolidado

Esta versão inclui activação de módulos por empresa, permissões individuais restritivas por ecrã, correcção de selecção automática de utilizador em sessão inválida e o fluxo inicial de mesas/comandas/cozinha. Consulte `docs/ROADMAP-ERP-MODULAR.md` e `supabase/2026-11-erp-modular-access-restaurant.sql`. A migração SQL não é executada automaticamente.

### Etapa 12 — Exportação contabilística auxiliar

Na área **Balanço & relatórios → SAF-T (AO)** pode exportar o diário contabilístico derivado para JSON ou CSV, com mapeamento PGCA introduzido e avisos de revisão. Estes ficheiros são auxiliares para o contabilista; não são SAF-T (AO), não incluem saldos de abertura/fecho e não devem ser submetidos à AGT. Consulte `docs/ETAPA-12-EXPORTACAO-DIARIO-CONTABILISTICO.md`.


### Etapa 13 — Saldos de abertura
O módulo de contabilidade permite registar saldos de abertura por exercício e calcular um balancete acumulado. Nesta versão os saldos ficam guardados localmente no navegador; não são sincronizados com Supabase. Consulte `docs/ETAPA-13-SALDOS-ABERTURA-BALANCETE.md`.

### Etapa 14 — Encerramento do exercício
O módulo Contabilidade inclui uma preparação assistida do encerramento anual: calcula rendimentos, gastos e resultado, e prepara saldos de abertura do exercício seguinte após confirmação. A ferramenta exige saldos iniciais equilibrados e valida os lançamentos. Os dados ficam no navegador; não é um fecho oficial, não bloqueia períodos e requer revisão por contabilista certificado. Consulte `docs/ETAPA-14-ENCERRAMENTO-EXERCICIO.md`.


### Etapa 15 — Demonstrações financeiras
A versão inclui demonstrações preliminares ligadas ao balancete acumulado. Consulte `docs/ETAPA-15-DEMONSTRACOES-FINANCEIRAS.md` para limites e procedimento de instalação. Os relatórios não são demonstrações oficiais certificadas.


## Tesouraria — caixa físico e banco/TPA
A área **Caixa & turnos** apresenta agora os saldos separados de caixa físico e banco/TPA. Antes de confiar nos saldos, o Administrador deve definir uma vez os saldos iniciais reais da loja (contagem da gaveta e saldo consultado no banco). As vendas em dinheiro aumentam o caixa; vendas por Multicaixa/TPA aumentam o banco; transferências entre contas não alteram o total nem o lucro. Consultar `docs/ETAPA-16-TESOURARIA-CAIXA-BANCO.md` para o procedimento e cuidados.


### Etapa 17 — Fecho de caixa e reconciliação bancária
A área **Caixa & turnos** mantém a contagem física no fecho de cada turno e apresenta o histórico dos últimos fechos. A tesouraria permite comparar o saldo bancário calculado pelo VendaMais com o saldo consultado no banco, guardando a diferença e o responsável sem criar movimentos financeiros automáticos. Uma diferença deve ser investigada (por exemplo, TPA ainda não liquidado, comissão ou movimento não registado); não deve ser corrigida com uma entrada/saída fictícia. A reconciliação é manual e não consulta o banco/TPA automaticamente. Consulte `docs/ETAPA-17-FECHO-CAIXA-RECONCILIACAO.md`.


## Etapa 18 — Auditoria
Consulte `docs/ETAPA-18-AUDITORIA-FINANCEIRA.md` e execute `supabase/2026-11-audit-trail-etapa18.sql` no SQL Editor para activar os metadados de auditoria central.


## Etapa 19 — Recursos humanos

Inclui módulo local de RH com cadastro de funcionários por loja, departamento/cargo, salário base, estado, registo diário de presença e histórico de pagamentos (salário, adiantamento, prémio e outros). O acesso ao módulo depende de o Administrador activar “Recursos humanos” em Módulos ERP. O cadastro/edição de funcionários é exclusivo do Administrador; Gerente pode consultar e registar presenças/pagamentos.

Os pagamentos de RH são registos operacionais e **não criam automaticamente despesas contabilísticas**. Para reconhecer o custo salarial nos relatórios, deve ser feito o lançamento contabilístico/despesa correspondente uma única vez, evitando duplicação. Nesta etapa, os dados seguem o mecanismo de armazenamento/sincronização já existente do VendaMais; não há migração SQL nova.


## Etapa 20 — Contas a receber e a pagar

Foi adicionada uma área consolidada para acompanhar saldos em aberto de vendas a crédito, compras a crédito e despesas parcialmente pagas. A lista mostra entidade, vencimento, saldo e sinalização de atraso, considerando a loja seleccionada. As acções encaminham para os fluxos existentes de recebimento de cliente, pagamento a fornecedor e liquidação de despesa. Não foi criada uma segunda tabela de dívidas nem um novo lançamento financeiro: os documentos e pagamentos originais continuam a ser a fonte dos saldos, evitando duplicação no caixa, banco e contabilidade.

## Etapa 21 — Gestão avançada de stock

- O inventário apresenta alertas de stock esgotado, stock abaixo do mínimo e validade expirada ou nos próximos 30 dias.
- A contagem física permite informar a quantidade encontrada por produto e local. Apenas as diferenças são registadas como entradas/saídas de inventário, com data, utilizador, local e referência da contagem.
- A contagem física não cria compras, vendas, despesas nem movimentos de caixa; não duplica os movimentos comerciais já registados.
- O desempenho apresenta as quantidades vendidas por produto nos últimos 30 dias, filtradas pelo local seleccionado.
- A validade e o lote continuam a ser campos ao nível do produto nesta versão. Para controlar várias datas/lotes diferentes do mesmo produto será necessária uma futura gestão de lotes.
- Não é necessária migração SQL nesta etapa; os registos são guardados na estrutura de dados existente e sincronizados pelo mecanismo de persistência da aplicação.


## Etapa 22 — Segurança e recuperação de dados

- A exportação de cópia completa é exclusiva do Administrador e exclui os PINs dos utilizadores.
- O ficheiro de cópia inclui identificação do formato, versão e data de criação.
- A restauração limita ficheiros a 25 MB, valida as secções principais e exige que exista um Administrador activo.
- Antes de substituir os dados, o sistema descarrega automaticamente uma cópia do estado actual.
- Depois de restaurar uma cópia sem PINs, o utilizador restaurado deve definir um novo PIN.
- As cópias online diárias já existentes continuam dependentes da ligação Supabase e das migrações de segurança/backups previamente aplicadas. A cópia local deve também ser guardada num local externo seguro.
- Nunca colocar a chave `service_role` do Supabase no navegador nem partilhar ficheiros de cópia sem protecção.

## Etapa 23 — Gestão avançada de compras e fornecedores

- Criar encomendas a fornecedores com data, data prevista, local de entrega, produtos, quantidades e custo unitário.
- As encomendas não alteram o stock nem criam dívidas antes da recepção.
- Registar recepções totais ou parciais; cada recepção cria um documento de compra, actualiza o stock e o custo médio ponderado, e regista os movimentos.
- O sistema impede receber mais do que a quantidade ainda em falta e evita repetir o mesmo produto na mesma encomenda.
- Pagamentos na recepção podem ser a crédito, transferência, Multicaixa ou dinheiro (este último exige caixa aberto). Os pagamentos e lançamentos financeiros são registados uma única vez por recepção.
- As encomendas ficam guardadas na colecção `purchaseOrders` da estrutura de dados existente; não é necessária migração SQL nesta etapa.

**Nota:** o módulo de encomendas é operacionalmente distinto do registo de compra já existente. Compras antigas continuam inalteradas; para mercadoria encomendada, use primeiro a encomenda e depois a acção “Receber mercadoria”.

## Etapa 24 — Transportes e logística

- Módulo opcional `logistics`, activável pelo administrador em **Módulos ERP**.
- Registo de entregas por local, com referência automática, data prevista, destinatário, telefone, endereço, motorista, viatura, venda relacionada, custo e observações.
- Acompanhamento de estados: Planeada → Em preparação → Em trânsito → Entregue; também permite marcar como Não entregue.
- Histórico de estados com data e utilizador, além de eventos na auditoria.
- Os custos de transporte são informativos e não lançam automaticamente despesas nem movimentos de caixa; para contabilizar o custo, registe-o uma única vez no módulo de despesas.
- Não exige migração SQL: os registos usam a persistência de dados existente e a nova colecção `deliveries` é inicializada durante a normalização.


## Etapa 25 — Gestão de contratos e serviços

- Módulo opcional `contracts`, activável pelo Administrador em **Módulos ERP**.
- Registo de contratos por tipo, cliente/fornecedor, serviço ou objecto, datas de início e fim, valor, periodicidade e observações.
- Referência automática, associação ao local de operação e registo do utilizador que criou o contrato.
- Indicadores de contratos activos, contratos a vencer em 30 dias, contratos expirados e valor contratado.
- Alertas visuais de vencimento, renovação com histórico de datas e utilizador, e encerramento de contratos.
- Os registos ficam na colecção `contracts` da persistência existente; não exige migração SQL.
- O módulo é administrativo: não cria automaticamente facturas, pagamentos, despesas, notificações externas ou documentos legais assinados.


## Etapa 26 — Activos e manutenção

- Cadastro de activos por loja/local, com código automático, categoria, marca/modelo, série/matrícula, data e valor de aquisição e fim de garantia.
- Estados: Activo, Em manutenção, Inactivo e Alienado.
- Registo de manutenção preventiva/correctiva, inspecções, revisões e reparações, com técnico, custo, estado e histórico.
- Indicadores de património, activos em manutenção, valor de aquisição e manutenções registadas; alertas de garantias a terminar em 30 dias.
- Os custos e valores patrimoniais são informativos e não criam automaticamente despesas, pagamentos ou lançamentos contabilísticos.
