import type { ReactNode } from 'react'
import type { ProblemCode } from '../api'
import { createCount } from '../format'

const count = createCount('pt-PT')

// The other languages must have exactly these messages; the compiler checks it.
export const pt = {
  language: 'Língua',
  retry: 'Tentar outra vez',
  choose: 'Escolher…',
  edit: 'Editar',
  remove: 'Apagar',
  add: 'Adicionar',
  saveChanges: 'Guardar alterações',
  cancel: 'Cancelar',
  cemeCard: 'Cartão CEME',
  amountHint: 'Valor em euros, até 2 casas decimais',
  year: 'Ano',

  pages: {
    charges: 'Carregamentos',
    dashboard: 'Dashboard',
    budgets: 'Plafonds',
    vehicles: 'Veículos',
  },

  paging: {
    label: 'Páginas',
    previous: 'Anterior',
    next: 'Seguinte',
    position: (page: number, total: number) => `Página ${page} de ${total}`,
  },

  auth: {
    login: 'Entrar',
    logout: 'Sair',
    register: 'Criar conta',
    username: 'Utilizador',
    password: 'Password',
    repeatPassword: 'Repetir password',
    passwordHint: 'A password tem de ter pelo menos 8 caracteres.',
    firstUserHint:
      'Ainda não há utilizadores. Cria o primeiro para começar; os carregamentos e plafonds que já existam ficam nesta conta.',
    wantsLogin: 'Já tenho conta',
    wantsAccount: 'Criar uma conta nova',
  },

  account: {
    title: 'A minha conta',
    changePassword: 'Alterar password',
    currentPassword: 'Password atual',
    newPassword: 'Password nova',
    repeatNewPassword: 'Repetir password nova',
    sessionsHint: 'Ao alterá-la, a sessão termina nos outros dispositivos.',
    changed: 'Password alterada.',
  },

  charges: {
    vehicleFirst: (link: (text: string) => ReactNode): ReactNode => (
      <>Para registar carregamentos, {link('regista primeiro o teu veículo')}.</>
    ),
    listLabel: 'Lista de carregamentos',
    count: (total: number) => count(total, 'carregamento', 'carregamentos'),
    noMatches: 'Nenhum carregamento corresponde aos filtros.',
    empty: 'Ainda não há carregamentos registados.',
    export: 'Exportar para CSV',
    withoutVehicle: 'Sem veículo',
    confirmRemove: (date: string) => `Apagar o carregamento de ${date}?`,
    newTitle: 'Novo carregamento',
    editTitle: 'Editar carregamento',
    vehicle: 'Veículo',
    date: 'Data',
    kwhHint: 'Número maior que zero, até 3 casas decimais',
    cost: 'Custo (€)',
    location: 'Local',
    network: 'Rede',
    comments: 'Comentários',
    submit: 'Registar',
  },

  assign: {
    title: (total: number) =>
      count(total, 'carregamento sem veículo', 'carregamentos sem veículo'),
    vehicle: 'Veículo a associar',
    submit: 'Associar a todos',
    hint: 'Se foram de veículos diferentes, edita antes cada carregamento.',
  },

  filters: {
    label: 'Filtros',
    month: 'Filtrar por mês',
    location: 'Filtrar por local',
    network: 'Filtrar por rede',
    cemeCard: 'Filtrar por CEME',
    allMonths: 'Todos',
    allLocations: 'Todos',
    allNetworks: 'Todos',
    allCemeCards: 'Todos',
    onlyMobie: 'Só Mobi.e',
    clear: 'Limpar filtros',
  },

  dashboard: {
    cost: 'Custo',
    costPerKwh: 'Custo/kWh',
    budgetRemaining: 'Plafond remanescente',
    monthCostPerKwh: 'Custo/kWh no mês',
    allTimeCostPerKwh: 'Custo/kWh desde sempre',
    budgetsIn: (month: string) => `Plafonds em ${month}`,
    ofTheMonth: (amount: string) => `${amount} do mês`,
    carriedOver: (amount: string) => `${amount} transitados`,
    earlierExcess: (amount: string) => `${amount} de excesso anterior`,
    spent: (amount: string) => `${amount} gastos`,
    deductedNextMonth: 'a descontar no mês seguinte',
    leftToSpend: 'por gastar',
    locationHint: 'O plafond é do cartão, por isso conta os carregamentos de todos os locais.',
    monthsUntil: (month: string) => `12 meses até ${month}`,
    allMonths: 'Todos os meses',
    month: 'Mês',
    budgetLeft: 'Plafond por gastar',
  },

  budgets: {
    empty: 'Ainda não há plafonds configurados.',
    since: (month: string) => `Desde ${month}`,
    perMonth: 'por mês',
    confirmRemove: (card: string, month: string) => `Apagar o plafond de ${card} desde ${month}?`,
    newTitle: 'Novo plafond',
    editTitle: 'Editar plafond',
    monthlyAmount: 'Valor mensal (€)',
    from: 'A partir de',
    hint: 'O valor renova todos os meses. O que sobra transita para o mês seguinte e o que exceder é descontado. Para mudar o valor sem alterar os meses anteriores, cria um novo plafond para o mesmo cartão a partir do mês da mudança.',
  },

  vehicles: {
    empty: 'Ainda não há veículos registados.',
    confirmRemove: (plate: string) => `Apagar o veículo ${plate}?`,
    newTitle: 'Novo veículo',
    editTitle: 'Editar veículo',
    brand: 'Marca',
    model: 'Modelo',
    plate: 'Matrícula',
  },

  import: {
    title: 'Importar de CSV',
    help: (link: (text: string) => ReactNode): ReactNode => (
      <>
        Use o {link('modelo')} ou um ficheiro com estas colunas. O cartão CEME é opcional e só
        existe na rede Mobi.e; os comentários também são opcionais. A matrícula é a de um dos teus
        veículos; as linhas sem matrícula ficam no veículo escolhido em baixo.
      </>
    ),
    vehicle: 'Veículo das linhas sem matrícula',
    file: 'Ficheiro CSV',
    busy: 'A processar…',
    done: (total: number) => `${count(total, 'carregamento importado', 'carregamentos importados')}.`,
    // These two follow the name of the file.
    hasErrors: (total: number) =>
      ` tem ${count(total, 'erro', 'erros')}. Corrija o ficheiro e escolha-o outra vez; nada foi importado.`,
    summary: (added: number, repeated: number) =>
      `: ${count(added, 'carregamento novo', 'carregamentos novos')}${
        repeated > 0
          ? ` e ${count(repeated, 'já registado, que será ignorado', 'já registados, que serão ignorados')}`
          : ''
      }.`,
    line: (line: number, problems: string) => `Linha ${line}: ${problems}`,
    moreErrors: (total: string) => `E mais ${total}.`,
    submit: (total: number) => `Importar ${count(total, 'carregamento', 'carregamentos')}`,
    problems: {
      vehicle_id: () => 'matrícula em falta ou de um veículo que não está registado',
      date: () => 'data inválida (use AAAA-MM-DD ou DD/MM/AAAA)',
      kwh: () => 'kWh tem de ser um número maior que zero, com até 3 casas decimais',
      cost: () => 'custo tem de ser um número igual ou maior que zero, com até 2 casas decimais',
      location: () => 'local é obrigatório e tem no máximo 200 caracteres',
      network: () => 'rede é obrigatória e tem no máximo 100 caracteres',
      ceme_card: () => 'cartão CEME tem no máximo 100 caracteres',
      comments: () => 'comentários têm no máximo 1000 caracteres',
      ceme_card_network: () => 'o cartão CEME só se aplica à rede Mobi.e',
      extra_columns: () => 'a linha tem mais colunas do que o cabeçalho',
      quotes: () => 'aspas mal fechadas ou texto inválido',
      empty: () => 'o ficheiro está vazio',
      only_header: () => 'o ficheiro só tem o cabeçalho',
      not_text: () => 'o ficheiro não é um CSV de texto (guarde-o como CSV UTF-8)',
      unknown_column: (columns) => `coluna desconhecida: ${columns}`,
      repeated_column: (columns) => `coluna repetida: ${columns}`,
      missing_columns: (columns) => `faltam colunas no cabeçalho: ${columns}`,
    } as Record<ProblemCode, (columns: string) => string>,
  },

  errors: {
    server: 'Não foi possível contactar o servidor.',
    logout: 'Não foi possível terminar a sessão.',
    login: 'Não foi possível entrar.',
    wrongCredentials: 'Utilizador ou password errados.',
    differentPasswords: 'As passwords não são iguais.',
    register: 'Não foi possível criar a conta.',
    usernameTaken: 'Este utilizador já existe.',
    registrationClosed: 'A criação de novos utilizadores está desligada.',
    invalidUsername:
      'O utilizador só pode ter letras, números e os símbolos . _ - @ +, com pelo menos 3 caracteres.',
    differentNewPasswords: 'As passwords novas não são iguais.',
    wrongCurrentPassword: 'A password atual está errada.',
    invalidNewPassword: 'A password nova tem de ter entre 8 e 200 caracteres.',
    changePassword: 'Não foi possível alterar a password.',
    changeLanguage: 'Não foi possível mudar a língua.',
    loadCharges: 'Não foi possível carregar os registos.',
    saveCharge: 'Não foi possível guardar o carregamento.',
    removeCharge: 'Não foi possível apagar o carregamento.',
    assignVehicle: 'Não foi possível associar o veículo.',
    loadVehicles: 'Não foi possível carregar os veículos.',
    saveVehicle: 'Não foi possível guardar o veículo.',
    removeVehicle: 'Não foi possível apagar o veículo.',
    plateTaken: 'Já existe um veículo com esta matrícula.',
    vehicleInUse: 'Este veículo tem carregamentos registados, por isso não pode ser apagado.',
    loadBudgets: 'Não foi possível carregar os plafonds.',
    saveBudget: 'Não foi possível guardar o plafond.',
    removeBudget: 'Não foi possível apagar o plafond.',
    budgetExists: 'Este cartão já tem um plafond a partir desse mês. Edita o que já existe.',
    loadFilters: 'Não foi possível carregar os filtros.',
    loadStats: 'Não foi possível carregar as estatísticas.',
    readFile: 'Não foi possível ler o ficheiro. O tamanho máximo é 10 MB.',
    importFile: 'Não foi possível importar. Se alterou o ficheiro, escolha-o outra vez.',
  },
}

export type Messages = typeof pt
