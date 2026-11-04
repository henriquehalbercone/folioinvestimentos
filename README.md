# Folio — carteiras de investimentos

Protótipo navegável em **Next.js App Router, React, TypeScript, Tailwind CSS, Lucide e Recharts**. Inclui três carteiras, sete abas, gráficos, filtros, detalhes de ativos e simulação de compra e venda.

## Executar

Requer Node.js 20.9 ou superior e npm.

```sh
npm install
npm run dev
```

Acesse `http://127.0.0.1:3000`.

```sh
npm run typecheck # valida TypeScript
npm test          # testa operações e persistência
npm run build    # gera a exportação estática em out/
```

## Organização

- `app/`: entrada do App Router, layout e estilos globais.
- `components/`: interface modular, tabelas, gráficos e modais.
- `data/types.ts`: contratos `Portfolio`, `Position`, `Dividend`, `Transaction` e `Goal`.
- `data/mockInvestments.ts`: catálogo, três carteiras e séries históricas tipadas.
- `lib/portfolio.ts`: métricas, alocação e validação/aplicação das operações.
- `lib/portfolioRepository.ts`: leitura e gravação das carteiras no navegador.
- `lib/format.ts`: valores, percentuais, quantidades e datas em português.
- `tests/portfolio.test.ts`: testes de cálculos, compra/venda e persistência.

## Dados e simulação

Todos os preços e retornos são fictícios, com data de referência **04/11/2026**. O histórico cobre novembro de 2025 a outubro de 2026; pagamentos futuros aparecem como previstos. A ação de atualização de cotações é simulada e não consulta o mercado.

Alterações ficam no `localStorage`, na chave `folio.portfolios.v1`, e permanecem após recarregar o navegador. Remova essa chave nas ferramentas do navegador para restaurar as carteiras iniciais. O adaptador também exporta `resetPortfolios()`; dados persistidos inválidos são substituídos pelos dados iniciais.

O patrimônio total inclui o caixa; a alocação percentual considera apenas os ativos investidos. Compra e venda atualizam posições, preço médio, caixa e extrato, incluindo taxas. Compras exigem caixa disponível e vendas exigem posição suficiente. A simulação aceita operações até a data fixa de referência.

As curvas comparativas de rentabilidade são séries demonstrativas fixas. Uma operação não recalcula retroativamente esses retornos: trocar caixa por ativos não representa um novo aporte externo. O gráfico patrimonial cria ou atualiza novembro de 2026 com o patrimônio resultante, preservando os meses anteriores. Operações retroativas também ajustam esse retrato atual; o extrato parcial não permite reconstruir carteiras históricas com precisão. O lucro das posições abertas é calculado a partir de seu custo médio e valor de mercado.

Proventos previstos do ativo negociado têm suas quantidades ajustadas quando a operação ocorre até a data com registrada, inclusive. Pagamentos recebidos e previsões cujo direito já estava definido permanecem inalterados; a simulação não cria novos anúncios de proventos.

## Conectar um backend

Substitua o adaptador de `lib/portfolioRepository.ts` por chamadas como `GET /api/portfolio`, `GET /api/portfolio/:id` e `POST /api/portfolio/:id/transactions`, preservando os tipos de domínio. Ajuste o carregamento da interface para operações assíncronas e estados de erro. Validação de saldo, posições e persistência deve passar a ocorrer no servidor.

Para criar handlers do Next.js em `app/api/portfolio/...` como proxy de um serviço Python/yfinance, remova `output: 'export'` de `next.config.ts` e hospede a aplicação com suporte ao runtime do Next.js. A exportação atual é estática. Alternativamente, um backend HTTP separado pode ser consumido pelo cliente, com autenticação e CORS apropriados. Nunca coloque credenciais privadas no código do navegador.

Este projeto não fornece cotações ao vivo nem recomendações de investimento.
