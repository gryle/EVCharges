import { createCount } from '../format'
import type { Messages } from './pt'

const count = createCount('es-ES')

export const es: Messages = {
  language: 'Idioma',
  retry: 'Reintentar',
  choose: 'Elegir…',
  edit: 'Editar',
  remove: 'Eliminar',
  add: 'Añadir',
  saveChanges: 'Guardar cambios',
  cancel: 'Cancelar',
  cemeCard: 'Tarjeta CEME',
  amountHint: 'Importe en euros, con un máximo de 2 decimales',
  year: 'Año',

  pages: {
    charges: 'Recargas',
    dashboard: 'Panel',
    budgets: 'Presupuestos',
    vehicles: 'Vehículos',
  },

  paging: {
    label: 'Páginas',
    previous: 'Anterior',
    next: 'Siguiente',
    position: (page, total) => `Página ${page} de ${total}`,
  },

  auth: {
    login: 'Iniciar sesión',
    logout: 'Cerrar sesión',
    register: 'Crear cuenta',
    username: 'Usuario',
    password: 'Contraseña',
    repeatPassword: 'Repetir contraseña',
    passwordHint: 'La contraseña debe tener al menos 8 caracteres.',
    firstUserHint:
      'Todavía no hay usuarios. Crea el primero para empezar; las recargas y los presupuestos que ya existan quedarán en esta cuenta.',
    wantsLogin: 'Ya tengo cuenta',
    wantsAccount: 'Crear una cuenta nueva',
  },

  account: {
    title: 'Mi cuenta',
    changePassword: 'Cambiar contraseña',
    currentPassword: 'Contraseña actual',
    newPassword: 'Contraseña nueva',
    repeatNewPassword: 'Repetir contraseña nueva',
    sessionsHint: 'Al cambiarla, la sesión se cierra en los demás dispositivos.',
    changed: 'Contraseña cambiada.',
  },

  charges: {
    vehicleFirst: (link) => <>Para registrar recargas, {link('añade primero tu vehículo')}.</>,
    listLabel: 'Lista de recargas',
    count: (total) => count(total, 'recarga', 'recargas'),
    noMatches: 'Ninguna recarga coincide con los filtros.',
    empty: 'Todavía no hay recargas registradas.',
    export: 'Exportar a CSV',
    withoutVehicle: 'Sin vehículo',
    confirmRemove: (date) => `¿Eliminar la recarga del ${date}?`,
    newTitle: 'Nueva recarga',
    editTitle: 'Editar recarga',
    vehicle: 'Vehículo',
    date: 'Fecha',
    kwhHint: 'Número mayor que cero, con un máximo de 3 decimales',
    cost: 'Coste (€)',
    location: 'Lugar',
    network: 'Red',
    comments: 'Comentarios',
    submit: 'Registrar',
  },

  assign: {
    title: (total) => count(total, 'recarga sin vehículo', 'recargas sin vehículo'),
    vehicle: 'Vehículo que se asignará',
    submit: 'Asignar a todas',
    hint: 'Si son de vehículos diferentes, edita antes cada recarga.',
  },

  filters: {
    label: 'Filtros',
    month: 'Filtrar por mes',
    location: 'Filtrar por lugar',
    network: 'Filtrar por red',
    cemeCard: 'Filtrar por CEME',
    allMonths: 'Todos',
    allLocations: 'Todos',
    allNetworks: 'Todas',
    allCemeCards: 'Todas',
    onlyMobie: 'Solo Mobi.e',
    clear: 'Borrar filtros',
  },

  dashboard: {
    cost: 'Coste',
    costPerKwh: 'Coste/kWh',
    budgetRemaining: 'Presupuesto restante',
    monthCostPerKwh: 'Coste/kWh del mes',
    allTimeCostPerKwh: 'Coste/kWh histórico',
    budgetsIn: (month) => `Presupuestos en ${month}`,
    ofTheMonth: (amount) => `${amount} del mes`,
    carriedOver: (amount) => `${amount} acumulados`,
    earlierExcess: (amount) => `${amount} de exceso anterior`,
    spent: (amount) => `${amount} gastados`,
    deductedNextMonth: 'a descontar el mes siguiente',
    leftToSpend: 'por gastar',
    locationHint:
      'El presupuesto es de la tarjeta, por eso cuenta las recargas de todos los lugares.',
    monthsUntil: (month) => `12 meses hasta ${month}`,
    allMonths: 'Todos los meses',
    month: 'Mes',
    budgetLeft: 'Presupuesto por gastar',
  },

  budgets: {
    empty: 'Todavía no hay presupuestos configurados.',
    since: (month) => `Desde ${month}`,
    perMonth: 'al mes',
    confirmRemove: (card, month) => `¿Eliminar el presupuesto de ${card} desde ${month}?`,
    newTitle: 'Nuevo presupuesto',
    editTitle: 'Editar presupuesto',
    monthlyAmount: 'Importe mensual (€)',
    from: 'A partir de',
    hint: 'El importe se renueva cada mes. Lo que sobra pasa al mes siguiente y lo que se exceda se descuenta de él. Para cambiar el importe sin alterar los meses anteriores, crea un presupuesto nuevo para la misma tarjeta a partir del mes del cambio.',
  },

  vehicles: {
    empty: 'Todavía no hay vehículos registrados.',
    confirmRemove: (plate) => `¿Eliminar el vehículo ${plate}?`,
    newTitle: 'Nuevo vehículo',
    editTitle: 'Editar vehículo',
    brand: 'Marca',
    model: 'Modelo',
    plate: 'Matrícula',
  },

  import: {
    title: 'Importar desde CSV',
    help: (link) => (
      <>
        Usa la {link('plantilla')} o un archivo con estas columnas, cuyos nombres están en
        portugués: fecha, kWh, coste, lugar, red, tarjeta CEME, comentarios y matrícula. La tarjeta
        CEME es opcional y solo existe en la red Mobi.e; los comentarios también son opcionales. La
        matrícula es la de uno de tus vehículos; las filas sin matrícula se asignan al vehículo
        elegido abajo.
      </>
    ),
    vehicle: 'Vehículo de las filas sin matrícula',
    file: 'Archivo CSV',
    busy: 'Procesando…',
    done: (total) => `${count(total, 'recarga importada', 'recargas importadas')}.`,
    hasErrors: (total) =>
      ` tiene ${count(total, 'error', 'errores')}. Corrige el archivo y vuelve a elegirlo; no se ha importado nada.`,
    summary: (added, repeated) =>
      `: ${count(added, 'recarga nueva', 'recargas nuevas')}${
        repeated > 0
          ? ` y ${count(repeated, 'ya registrada, que se omitirá', 'ya registradas, que se omitirán')}`
          : ''
      }.`,
    line: (line, problems) => `Línea ${line}: ${problems}`,
    moreErrors: (total) => `Y ${total} más.`,
    submit: (total) => `Importar ${count(total, 'recarga', 'recargas')}`,
    problems: {
      vehicle_id: () => '«matricula» falta o no es la de uno de tus vehículos',
      date: () => '«data» no es una fecha válida (usa AAAA-MM-DD o DD/MM/AAAA)',
      kwh: () => '«kwh» debe ser un número mayor que cero, con un máximo de 3 decimales',
      cost: () => '«custo» debe ser un número igual o mayor que cero, con un máximo de 2 decimales',
      location: () => '«local» es obligatorio y tiene un máximo de 200 caracteres',
      network: () => '«rede» es obligatorio y tiene un máximo de 100 caracteres',
      ceme_card: () => '«cartao_ceme» tiene un máximo de 100 caracteres',
      comments: () => '«comentarios» tiene un máximo de 1000 caracteres',
      ceme_card_network: () => 'la tarjeta CEME solo se aplica a la red Mobi.e',
      extra_columns: () => 'la fila tiene más columnas que el encabezado',
      quotes: () => 'comillas sin cerrar o texto no válido',
      empty: () => 'el archivo está vacío',
      only_header: () => 'el archivo solo tiene el encabezado',
      not_text: () => 'el archivo no es un CSV de texto (guárdalo como CSV UTF-8)',
      unknown_column: (columns) => `columna desconocida: ${columns}`,
      repeated_column: (columns) => `columna repetida: ${columns}`,
      missing_columns: (columns) => `faltan columnas en el encabezado: ${columns}`,
    },
  },

  errors: {
    server: 'No se ha podido contactar con el servidor.',
    logout: 'No se ha podido cerrar la sesión.',
    login: 'No se ha podido iniciar sesión.',
    wrongCredentials: 'Usuario o contraseña incorrectos.',
    differentPasswords: 'Las contraseñas no coinciden.',
    register: 'No se ha podido crear la cuenta.',
    usernameTaken: 'Este usuario ya existe.',
    registrationClosed: 'La creación de nuevos usuarios está desactivada.',
    invalidUsername:
      'El usuario solo puede tener letras, números y los símbolos . _ - @ +, con al menos 3 caracteres.',
    differentNewPasswords: 'Las contraseñas nuevas no coinciden.',
    wrongCurrentPassword: 'La contraseña actual es incorrecta.',
    invalidNewPassword: 'La contraseña nueva debe tener entre 8 y 200 caracteres.',
    changePassword: 'No se ha podido cambiar la contraseña.',
    changeLanguage: 'No se ha podido cambiar el idioma.',
    loadCharges: 'No se han podido cargar las recargas.',
    saveCharge: 'No se ha podido guardar la recarga.',
    removeCharge: 'No se ha podido eliminar la recarga.',
    assignVehicle: 'No se ha podido asignar el vehículo.',
    loadVehicles: 'No se han podido cargar los vehículos.',
    saveVehicle: 'No se ha podido guardar el vehículo.',
    removeVehicle: 'No se ha podido eliminar el vehículo.',
    plateTaken: 'Ya existe un vehículo con esta matrícula.',
    vehicleInUse: 'Este vehículo tiene recargas registradas, por eso no se puede eliminar.',
    loadBudgets: 'No se han podido cargar los presupuestos.',
    saveBudget: 'No se ha podido guardar el presupuesto.',
    removeBudget: 'No se ha podido eliminar el presupuesto.',
    budgetExists: 'Esta tarjeta ya tiene un presupuesto a partir de ese mes. Edita el existente.',
    loadFilters: 'No se han podido cargar los filtros.',
    loadStats: 'No se han podido cargar las estadísticas.',
    readFile: 'No se ha podido leer el archivo. El tamaño máximo es de 10 MB.',
    importFile: 'No se ha podido importar. Si has cambiado el archivo, vuelve a elegirlo.',
  },
}
