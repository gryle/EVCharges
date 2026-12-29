# EVCharges

Aplicação web para registar os carregamentos de um veículo elétrico: data, kWh, custo, local,
rede de carregamento, comentários e, na rede Mobi.e, o cartão CEME. Tem um dashboard mensal e plafonds mensais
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

### Atrás do Traefik

Se já houver um Traefik no servidor, ligado a uma rede Docker externa chamada `proxy`:

1. Copiar `compose.override.example.yaml` para `compose.override.yaml` e ajustar os nomes do
   entrypoint e do certificate resolver aos da configuração do Traefik.
2. Definir `APP_HOST` no `.env` com o domínio da aplicação.
3. Correr `docker compose up --build --detach`.

O frontend deixa de publicar uma porta, por isso `APP_BIND` e `APP_PORT` deixam de ter efeito. É
preciso o Docker Compose 2.20.3 ou mais recente: versões antigas ignoram a remoção da porta sem dar
erro. Se o Traefik for acessível a partir da Internet, acrescentar um middleware de autenticação; o
ficheiro tem um exemplo comentado.

## Importar carregamentos de um CSV

Em **Importar de CSV**, escolher o ficheiro. A aplicação mostra quantos carregamentos são novos e
que linhas têm erros antes de gravar.

```csv
data;kwh;custo;local;rede;cartao_ceme;comentarios
2026-01-15;32,45;12,98;Lisboa;Mobi.e;Cartão A;Posto lento
16/01/2026;20,1;8,04;Porto;Tesla;;
```

- A primeira linha é o cabeçalho. A ordem das colunas é livre e só `cartao_ceme` e `comentarios` são
  opcionais.
- O separador é `;`, `,` ou tabulação. Num ficheiro separado por `,`, os números com vírgula
  decimal têm de estar entre aspas.
- As datas são `AAAA-MM-DD` ou `DD/MM/AAAA`; os decimais usam vírgula ou ponto, sem separador de
  milhares.
- O `cartao_ceme` só pode estar preenchido na rede Mobi.e.
- Se alguma linha tiver erros, nada é importado.
- Os carregamentos iguais a um já registado em todos os campos, exceto os comentários, são
  ignorados, por isso importar o mesmo ficheiro duas vezes não duplica nada. Os comentários já
  registados não são alterados.
- O ficheiro pode ter até 10 MB, mais de 100 mil carregamentos.

## Exportar carregamentos para CSV

Na lista de carregamentos, **Exportar para CSV** descarrega todos os que correspondem aos filtros
escolhidos, e não só os da página visível. Sem filtros, exporta tudo.

O ficheiro abre diretamente no Excel em português e tem as mesmas colunas da importação, por isso
pode ser importado de novo. Não inclui os plafonds: para uma cópia completa, ver a secção seguinte.

## Cópias de segurança

Os dados ficam no volume Docker `evcharges_db-data`. `docker compose down` mantém-nos;
`docker compose down --volumes` **apaga-os**.

```sh
docker compose exec -T db pg_dump -U evcharges --clean --if-exists evcharges > backup.sql  # guardar
docker compose exec -T db psql -U evcharges evcharges < backup.sql                         # repor
```

## Desenvolvimento

O [CLAUDE.md](CLAUDE.md) descreve a estrutura, os comandos e as convenções do projeto.
