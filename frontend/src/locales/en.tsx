import { createCount } from '../format'
import type { Messages } from './pt'

const count = createCount('en-GB')

export const en: Messages = {
  language: 'Language',
  retry: 'Try again',
  choose: 'Choose…',
  edit: 'Edit',
  remove: 'Delete',
  add: 'Add',
  saveChanges: 'Save changes',
  cancel: 'Cancel',
  cemeCard: 'CEME card',
  amountHint: 'Amount in euros, up to 2 decimal places',
  year: 'Year',

  pages: {
    charges: 'Charging sessions',
    dashboard: 'Dashboard',
    budgets: 'Budgets',
    vehicles: 'Vehicles',
  },

  paging: {
    label: 'Pages',
    previous: 'Previous',
    next: 'Next',
    position: (page, total) => `Page ${page} of ${total}`,
  },

  auth: {
    login: 'Log in',
    logout: 'Log out',
    register: 'Create account',
    username: 'Username',
    password: 'Password',
    repeatPassword: 'Repeat password',
    passwordHint: 'The password must have at least 8 characters.',
    firstUserHint:
      'There are no users yet. Create the first one to get started; any existing charging sessions and budgets will belong to this account.',
    wantsLogin: 'I already have an account',
    wantsAccount: 'Create a new account',
  },

  account: {
    title: 'My account',
    changePassword: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    repeatNewPassword: 'Repeat new password',
    sessionsHint: 'Changing it logs you out on your other devices.',
    changed: 'Password changed.',
  },

  charges: {
    vehicleFirst: (link) => <>To record charging sessions, {link('add your vehicle first')}.</>,
    listLabel: 'List of charging sessions',
    count: (total) => count(total, 'charging session', 'charging sessions'),
    noMatches: 'No charging sessions match the filters.',
    empty: 'There are no charging sessions yet.',
    export: 'Export to CSV',
    withoutVehicle: 'No vehicle',
    confirmRemove: (date) => `Delete the charging session of ${date}?`,
    newTitle: 'New charging session',
    editTitle: 'Edit charging session',
    vehicle: 'Vehicle',
    date: 'Date',
    kwhHint: 'Number greater than zero, up to 3 decimal places',
    cost: 'Cost (€)',
    location: 'Location',
    network: 'Network',
    comments: 'Comments',
    submit: 'Save',
  },

  assign: {
    title: (total) =>
      count(total, 'charging session without a vehicle', 'charging sessions without a vehicle'),
    vehicle: 'Vehicle to assign',
    submit: 'Assign to all',
    hint: 'If they were from different vehicles, edit each charging session first.',
  },

  filters: {
    label: 'Filters',
    month: 'Filter by month',
    location: 'Filter by location',
    network: 'Filter by network',
    cemeCard: 'Filter by CEME',
    allMonths: 'All',
    allLocations: 'All',
    allNetworks: 'All',
    allCemeCards: 'All',
    onlyMobie: 'Mobi.e only',
    clear: 'Clear filters',
  },

  dashboard: {
    cost: 'Cost',
    costPerKwh: 'Cost/kWh',
    budgetRemaining: 'Remaining budget',
    monthCostPerKwh: 'Cost/kWh in the month',
    allTimeCostPerKwh: 'All-time cost/kWh',
    budgetsIn: (month) => `Budgets in ${month}`,
    ofTheMonth: (amount) => `${amount} for the month`,
    carriedOver: (amount) => `${amount} carried over`,
    earlierExcess: (amount) => `${amount} overspent earlier`,
    spent: (amount) => `${amount} spent`,
    deductedNextMonth: 'to be deducted next month',
    leftToSpend: 'left to spend',
    locationHint:
      'The budget belongs to the card, so it counts the charging sessions at every location.',
    monthsUntil: (month) => `12 months to ${month}`,
    allMonths: 'All months',
    month: 'Month',
    budgetLeft: 'Budget left',
  },

  budgets: {
    empty: 'There are no budgets yet.',
    since: (month) => `Since ${month}`,
    perMonth: 'per month',
    confirmRemove: (card, month) => `Delete the budget of ${card} since ${month}?`,
    newTitle: 'New budget',
    editTitle: 'Edit budget',
    monthlyAmount: 'Monthly amount (€)',
    from: 'Starting in',
    hint: 'The amount renews every month. Whatever is left is carried over to the next month and any excess is deducted from it. To change the amount without affecting earlier months, create a new budget for the same card starting in the month of the change.',
  },

  vehicles: {
    empty: 'There are no vehicles yet.',
    confirmRemove: (plate) => `Delete the vehicle ${plate}?`,
    newTitle: 'New vehicle',
    editTitle: 'Edit vehicle',
    brand: 'Make',
    model: 'Model',
    plate: 'Number plate',
  },

  import: {
    title: 'Import from CSV',
    help: (link) => (
      <>
        Use the {link('template')} or a file with these columns, whose names are in Portuguese:
        date, kWh, cost, location, network, CEME card, comments and number plate. The CEME card is
        optional and only exists on the Mobi.e network; the comments are optional too. The number
        plate is that of one of your vehicles; rows without one go to the vehicle chosen below.
      </>
    ),
    vehicle: 'Vehicle for rows without a number plate',
    file: 'CSV file',
    busy: 'Processing…',
    done: (total) => `${count(total, 'charging session', 'charging sessions')} imported.`,
    hasErrors: (total) =>
      ` has ${count(total, 'error', 'errors')}. Correct the file and choose it again; nothing was imported.`,
    summary: (added, repeated) =>
      `: ${count(added, 'new charging session', 'new charging sessions')}${
        repeated > 0 ? ` and ${count(repeated, 'already recorded', 'already recorded')}, to be skipped` : ''
      }.`,
    line: (line, problems) => `Line ${line}: ${problems}`,
    moreErrors: (total) => `And ${total} more.`,
    submit: (total) => `Import ${count(total, 'charging session', 'charging sessions')}`,
    problems: {
      vehicle_id: () => '“matricula” is missing or is not the plate of one of your vehicles',
      date: () => '“data” is not a valid date (use YYYY-MM-DD or DD/MM/YYYY)',
      kwh: () => '“kwh” must be a number greater than zero, with up to 3 decimal places',
      cost: () => '“custo” must be a number of zero or more, with up to 2 decimal places',
      location: () => '“local” is required and has at most 200 characters',
      network: () => '“rede” is required and has at most 100 characters',
      ceme_card: () => '“cartao_ceme” has at most 100 characters',
      comments: () => '“comentarios” has at most 1000 characters',
      ceme_card_network: () => 'the CEME card only applies to the Mobi.e network',
      extra_columns: () => 'the row has more columns than the header',
      quotes: () => 'unclosed quotes or invalid text',
      empty: () => 'the file is empty',
      only_header: () => 'the file only has the header',
      not_text: () => 'the file is not a text CSV (save it as CSV UTF-8)',
      unknown_column: (columns) => `unknown column: ${columns}`,
      repeated_column: (columns) => `repeated column: ${columns}`,
      missing_columns: (columns) => `columns missing from the header: ${columns}`,
    },
  },

  errors: {
    server: 'Could not reach the server.',
    logout: 'Could not log out.',
    login: 'Could not log in.',
    wrongCredentials: 'Wrong username or password.',
    differentPasswords: 'The passwords do not match.',
    register: 'Could not create the account.',
    usernameTaken: 'This username is already taken.',
    registrationClosed: 'New accounts are disabled.',
    invalidUsername:
      'The username can only have letters, numbers and the symbols . _ - @ +, with at least 3 characters.',
    differentNewPasswords: 'The new passwords do not match.',
    wrongCurrentPassword: 'The current password is wrong.',
    invalidNewPassword: 'The new password must have between 8 and 200 characters.',
    changePassword: 'Could not change the password.',
    changeLanguage: 'Could not change the language.',
    loadCharges: 'Could not load the charging sessions.',
    saveCharge: 'Could not save the charging session.',
    removeCharge: 'Could not delete the charging session.',
    assignVehicle: 'Could not assign the vehicle.',
    loadVehicles: 'Could not load the vehicles.',
    saveVehicle: 'Could not save the vehicle.',
    removeVehicle: 'Could not delete the vehicle.',
    plateTaken: 'There is already a vehicle with this number plate.',
    vehicleInUse: 'This vehicle has charging sessions, so it cannot be deleted.',
    loadBudgets: 'Could not load the budgets.',
    saveBudget: 'Could not save the budget.',
    removeBudget: 'Could not delete the budget.',
    budgetExists: 'This card already has a budget starting in that month. Edit the existing one.',
    loadFilters: 'Could not load the filters.',
    loadStats: 'Could not load the statistics.',
    readFile: 'Could not read the file. The maximum size is 10 MB.',
    importFile: 'Could not import. If you changed the file, choose it again.',
  },
}
