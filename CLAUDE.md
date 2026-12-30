# EVCharges

Aplicação web para registar carregamentos de veículos elétricos, com contas de utilizador. O Nuno
define o que quer; o Claude desenvolve.

## Estrutura

- `backend/`: Python 3.13, FastAPI, SQLAlchemy 2, Alembic, psycopg 3; dependências com `uv`.
  `app/models.py` tem as tabelas, `app/schemas.py` a validação, `app/main.py` os endpoints dos
  carregamentos, `app/csv_import.py` e `app/csv_export.py` a importação e a exportação de CSV,
  `app/auth.py` as contas e as sessões, `app/vehicles.py` os endpoints dos veículos,
  `app/budgets.py` os dos plafonds e `app/stats.py` as estatísticas e os saldos.
- `frontend/`: React, TypeScript e Vite. `src/api.ts` concentra as chamadas à API,
  `src/Auth.tsx` o registo e o login, `src/Account.tsx` a língua e a password do
  utilizador e `src/Shell.tsx` a navegação entre páginas. `src/i18n.tsx` escolhe a língua,
  `src/locales/` tem os textos e `src/format.ts` os formatos de números e datas.
- `compose.yaml`: `db` (PostgreSQL), `backend` e `frontend` (nginx, que serve o React e encaminha
  `/api`). Só o `frontend` publica uma porta. `compose.override.example.yaml` é o exemplo para o
  expor através do Traefik.

## Comandos

Backend, em `backend/`. Precisa de PostgreSQL em `localhost:5432` com utilizador e password
`evcharges`. Os testes recriam a sua própria base de dados, `evcharges_test`.

```sh
uv sync
uv run pytest
uv run ruff check . && uv run ruff format .
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
uv run alembic revision --autogenerate -m "descrição"   # rever sempre o ficheiro gerado
```

Frontend, em `frontend/`. O `npm run dev` encaminha `/api` para `localhost:8000`.

```sh
npm ci
npm run dev
npm run lint && npm test && npm run build
```

Nas sessões cloud do Claude Code, `.claude/hooks/session-start.sh` arranca o PostgreSQL e instala
as dependências.

## Regras do domínio

- Cada utilizador só vê e altera os seus dados. Todos os endpoints, exceto `/api/auth` e
  `/api/health`, dependem de `CurrentUser` e filtram as consultas por `user_id`.
- Mudar a password exige a atual e termina todas as outras sessões do utilizador.
- A língua é uma propriedade do utilizador. Vazia, e no login, vale a do browser.
- Sem utilizadores, a aplicação obriga a criar o primeiro, mesmo com `REGISTRATION_ENABLED=false`.
  Esse utilizador fica com os dados anteriores às contas, que têm `user_id` vazio.
- Cada carregamento tem um veículo do mesmo utilizador, garantido pela API e por uma chave
  estrangeira composta. Só os carregamentos anteriores aos veículos podem não o ter.
- As matrículas são guardadas na forma de `canonical_plate`, única por utilizador.
- O cartão CEME só existe em carregamentos na rede Mobi.e, onde é opcional. A regra é garantida
  pela API e por um CHECK na base de dados.
- A rede é texto livre com sugestões. Todas as grafias de Mobi.e são guardadas como `Mobi.e`; a
  comparação está em `canonical_network` (backend) e `isMobie` (frontend) e tem de ser igual.
- O plafond é do cartão CEME: cada registo vale desde o seu mês até ao registo seguinte do mesmo
  cartão. O que sobra num mês transita para o seguinte; o que excede é descontado nele.
- Os saldos calculam-se sempre a partir dos carregamentos, nunca se guardam. Contam todos os
  carregamentos do cartão, mesmo com o dashboard filtrado por local.
- Sem mês escolhido, o dashboard mostra os totais e a tabela de todos os meses, e os plafonds do
  mês atual.
- Os filtros são os mesmos na lista e no dashboard (`ChargeFilterBar`) e não deixam combinar um
  cartão CEME com uma rede que não seja Mobi.e.
- Os comentários são opcionais e não contam para decidir se um carregamento importado é repetido.
  O veículo só conta quando a linha e o carregamento registado o indicam.
- Um CSV exportado tem de poder ser importado de novo sem perder nem alterar dados.
- kWh e custo são `Decimal`/`NUMERIC`, nunca `float`, e viajam em JSON como texto.

## Convenções

- Documentação em português de Portugal; código, comentários e commits em inglês.
- Interface em português de Portugal, inglês, espanhol, francês e alemão. Nenhum texto fica nos
  componentes: vai para `src/locales/pt.tsx` e para as outras quatro línguas, o que o `tsc` verifica.
- Os erros guardam-se no estado como `ErrorKey`, para mudarem com a língua. A API devolve os erros da
  importação como códigos (`Problem` no backend, `ProblemCode` no frontend), que o frontend traduz.
- O CSV não depende da língua: os nomes das colunas são sempre em português.
- Mudanças ao esquema fazem-se sempre com uma migração nova, sem editar as que já estão em `main`.
- Cada mudança traz testes e entra por pull request para `main`, com a CI verde.
- O repositório é público: nunca incluir passwords nem dados reais de carregamentos.
