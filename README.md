# EVCharges

Aplicação web para registar os carregamentos de veículos elétricos: veículo, data, kWh, custo,
local, rede de carregamento, comentários e, na rede Mobi.e, o cartão CEME. Tem um dashboard mensal e
plafonds mensais por cartão CEME, em que o valor por gastar, ou o excesso, transita para o mês
seguinte. Cada utilizador tem a sua conta e só vê os seus dados. A interface está em português,
inglês, espanhol, francês e alemão.

React (frontend), Python com FastAPI (backend) e PostgreSQL, tudo em containers Docker.

## Correr a aplicação

É preciso ter o Docker com o Compose.

1. Copiar `.env.example` para `.env` e definir `POSTGRES_PASSWORD`.
2. Correr `docker compose up --build --detach`.
3. Abrir <http://localhost:8080> e criar o primeiro utilizador.

Para atualizar: `git pull` e repetir o passo 2. As migrações da base de dados correm sozinhas no
arranque.

Por omissão, a aplicação só fica acessível no próprio computador. Para a abrir noutros dispositivos
da rede local, por exemplo no telemóvel, definir `APP_BIND=0.0.0.0` no `.env`. Não a expor à Internet
sem HTTPS, porque as passwords viajariam em claro.

### Utilizadores e veículos

- Enquanto não houver utilizadores, a aplicação obriga a criar o primeiro. Depois disso, qualquer
  pessoa com acesso à página pode criar uma conta. Para o impedir, definir `REGISTRATION_ENABLED=false`
  no `.env` e correr `docker compose up --detach`. O primeiro utilizador pode ser sempre criado.
- Cada utilizador regista os seus veículos, com marca, modelo e matrícula, em **Veículos**. Todos os
  carregamentos têm um veículo, e um veículo com carregamentos não pode ser apagado.
- A sessão dura 30 dias. Para mudar a password, carregar no nome do utilizador, no topo da página. A
  mudança termina as sessões abertas noutros dispositivos.
- Ainda não é possível recuperar uma password esquecida.

Ao atualizar uma instalação anterior aos utilizadores, os carregamentos e plafonds existentes ficam
para **o primeiro utilizador criado**, por isso convém criá-lo logo a seguir. Depois de registar um
veículo, a lista de carregamentos permite associá-lo de uma vez a todos os carregamentos antigos.
Convém fazer antes uma [cópia de segurança](#cópias-de-segurança).

### Língua

Cada utilizador escolhe a sua língua na página da conta, que se abre com o nome do utilizador no topo
da página. A escolha fica guardada na conta e vale em todos os dispositivos. No login, e enquanto o
utilizador não escolher, a aplicação usa a primeira língua do browser que suporta ou, se não suportar
nenhuma, português. Os ficheiros CSV são iguais em todas as línguas, com os nomes das colunas em
português.

### Atrás do Traefik

Se já houver um Traefik no servidor, ligado a uma rede Docker externa chamada `proxy`:

1. Copiar `compose.override.example.yaml` para `compose.override.yaml` e ajustar os nomes do
   entrypoint e do certificate resolver aos da configuração do Traefik.
2. Definir `APP_HOST` no `.env` com o domínio da aplicação.
3. Correr `docker compose up --build --detach`.

O frontend deixa de publicar uma porta, por isso `APP_BIND` e `APP_PORT` deixam de ter efeito. É
preciso o Docker Compose 2.20.3 ou mais recente: versões antigas ignoram a remoção da porta sem dar
erro. Se o Traefik for acessível a partir da Internet, criar logo o primeiro utilizador, definir
`REGISTRATION_ENABLED=false` e limitar as tentativas de login; o ficheiro tem um exemplo comentado.

## Importar carregamentos de um CSV

Em **Importar de CSV**, escolher o ficheiro. A aplicação mostra quantos carregamentos são novos e
que linhas têm erros antes de gravar.

```csv
data;kwh;custo;local;rede;cartao_ceme;comentarios;matricula
2026-01-15;32,45;12,98;Lisboa;Mobi.e;Cartão A;Posto lento;AA-00-BB
16/01/2026;20,1;8,04;Porto;Tesla;;;AA-00-BB
```

- A primeira linha é o cabeçalho. A ordem das colunas é livre e só `cartao_ceme`, `comentarios` e
  `matricula` são opcionais.
- A `matricula` tem de ser a de um veículo já registado. As linhas sem matrícula ficam no veículo
  escolhido no ecrã de importação.
- O separador é `;`, `,` ou tabulação. Num ficheiro separado por `,`, os números com vírgula
  decimal têm de estar entre aspas.
- As datas são `AAAA-MM-DD` ou `DD/MM/AAAA`; os decimais usam vírgula ou ponto, sem separador de
  milhares.
- O `cartao_ceme` só pode estar preenchido na rede Mobi.e.
- Se alguma linha tiver erros, nada é importado.
- Os carregamentos iguais a um já registado em todos os campos, exceto os comentários, são
  ignorados, por isso importar o mesmo ficheiro duas vezes não duplica nada. Os comentários já
  registados não são alterados. Se faltar a matrícula na linha ou no carregamento já registado, o
  veículo também não conta para esta comparação.
- O ficheiro pode ter até 10 MB, mais de 100 mil carregamentos.

## Exportar carregamentos para CSV

Na lista de carregamentos, **Exportar para CSV** descarrega todos os que correspondem aos filtros
escolhidos, e não só os da página visível. Sem filtros, exporta tudo.

O ficheiro abre diretamente no Excel em português e tem as mesmas colunas da importação, por isso
pode ser importado de novo. Se o importar noutra conta, registar lá
primeiro os veículos. Não inclui os plafonds: para uma cópia completa, ver a secção seguinte.

## Cópias de segurança

Os dados ficam no volume Docker `evcharges_db-data`. `docker compose down` mantém-nos;
`docker compose down --volumes` **apaga-os**.

```sh
docker compose exec -T db pg_dump -U evcharges --clean --if-exists evcharges > backup.sql  # guardar
docker compose exec -T db psql -U evcharges evcharges < backup.sql                         # repor
```

## Desenvolvimento

O [CLAUDE.md](CLAUDE.md) descreve a estrutura, os comandos e as convenções do projeto.
