# EVCharges

Aplicação web para registar os carregamentos de um veículo elétrico: data, kWh, custo, local,
rede de carregamento e, na rede Mobi.e, o cartão CEME. Tem um dashboard mensal e plafonds mensais
por cartão CEME, em que o valor por gastar, ou o excesso, transita para o mês seguinte.

React (frontend), Python com FastAPI (backend) e PostgreSQL, tudo em containers Docker.

## Correr a aplicação

É preciso ter o Docker com o Compose.

1. Copiar `.env.example` para `.env` e definir `POSTGRES_PASSWORD`.
2. Correr `docker compose up --build --detach`.
3. Abrir <http://localhost:8080>.

Para atualizar: `git pull` e repetir o passo 2. As migrações da base de dados correm sozinhas no
arranque.

A aplicação **não tem login**, por isso só fica acessível no próprio computador. Para a abrir
noutros dispositivos da rede local, por exemplo no telemóvel, definir `APP_BIND=0.0.0.0` no
`.env`. Não a expor à Internet sem acrescentar autenticação.

## Cópias de segurança

Os dados ficam no volume Docker `evcharges_db-data`. `docker compose down` mantém-nos;
`docker compose down --volumes` **apaga-os**.

```sh
docker compose exec -T db pg_dump -U evcharges --clean --if-exists evcharges > backup.sql  # guardar
docker compose exec -T db psql -U evcharges evcharges < backup.sql                         # repor
```

## Desenvolvimento

O [CLAUDE.md](CLAUDE.md) descreve a estrutura, os comandos e as convenções do projeto.
