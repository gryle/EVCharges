import { createCount } from '../format'
import type { Messages } from './pt'

const count = createCount('de-DE')

export const de: Messages = {
  language: 'Sprache',
  retry: 'Erneut versuchen',
  choose: 'Auswählen…',
  edit: 'Bearbeiten',
  remove: 'Löschen',
  add: 'Hinzufügen',
  saveChanges: 'Änderungen speichern',
  cancel: 'Abbrechen',
  cemeCard: 'CEME-Karte',
  amountHint: 'Betrag in Euro, höchstens 2 Nachkommastellen',
  year: 'Jahr',

  pages: {
    charges: 'Ladevorgänge',
    dashboard: 'Übersicht',
    budgets: 'Budgets',
    vehicles: 'Fahrzeuge',
  },

  paging: {
    label: 'Seiten',
    previous: 'Zurück',
    next: 'Weiter',
    position: (page, total) => `Seite ${page} von ${total}`,
  },

  auth: {
    login: 'Anmelden',
    logout: 'Abmelden',
    register: 'Konto erstellen',
    username: 'Benutzername',
    password: 'Passwort',
    repeatPassword: 'Passwort wiederholen',
    passwordHint: 'Das Passwort muss mindestens 8 Zeichen lang sein.',
    firstUserHint:
      'Es gibt noch keine Benutzer. Erstelle den ersten, um loszulegen; bereits vorhandene Ladevorgänge und Budgets werden diesem Konto zugeordnet.',
    wantsLogin: 'Ich habe schon ein Konto',
    wantsAccount: 'Neues Konto erstellen',
  },

  account: {
    title: 'Mein Konto',
    changePassword: 'Passwort ändern',
    currentPassword: 'Aktuelles Passwort',
    newPassword: 'Neues Passwort',
    repeatNewPassword: 'Neues Passwort wiederholen',
    sessionsHint: 'Wenn du es änderst, wirst du auf deinen anderen Geräten abgemeldet.',
    changed: 'Passwort geändert.',
  },

  charges: {
    vehicleFirst: (link) => (
      <>Um Ladevorgänge zu erfassen, {link('füge zuerst dein Fahrzeug hinzu')}.</>
    ),
    listLabel: 'Liste der Ladevorgänge',
    count: (total) => count(total, 'Ladevorgang', 'Ladevorgänge'),
    noMatches: 'Kein Ladevorgang entspricht den Filtern.',
    empty: 'Es sind noch keine Ladevorgänge erfasst.',
    export: 'Als CSV exportieren',
    withoutVehicle: 'Ohne Fahrzeug',
    confirmRemove: (date) => `Ladevorgang vom ${date} löschen?`,
    newTitle: 'Neuer Ladevorgang',
    editTitle: 'Ladevorgang bearbeiten',
    vehicle: 'Fahrzeug',
    date: 'Datum',
    kwhHint: 'Zahl größer als null, höchstens 3 Nachkommastellen',
    cost: 'Kosten (€)',
    location: 'Ort',
    network: 'Ladenetz',
    comments: 'Kommentare',
    submit: 'Erfassen',
  },

  assign: {
    title: (total) => count(total, 'Ladevorgang ohne Fahrzeug', 'Ladevorgänge ohne Fahrzeug'),
    vehicle: 'Zuzuordnendes Fahrzeug',
    submit: 'Allen zuordnen',
    hint: 'Falls sie zu verschiedenen Fahrzeugen gehören, bearbeite vorher die einzelnen Ladevorgänge.',
  },

  filters: {
    label: 'Filter',
    month: 'Nach Monat filtern',
    location: 'Nach Ort filtern',
    network: 'Nach Ladenetz filtern',
    cemeCard: 'Nach CEME filtern',
    allMonths: 'Alle',
    allLocations: 'Alle',
    allNetworks: 'Alle',
    allCemeCards: 'Alle',
    onlyMobie: 'Nur Mobi.e',
    clear: 'Filter zurücksetzen',
  },

  dashboard: {
    cost: 'Kosten',
    costPerKwh: 'Kosten/kWh',
    budgetRemaining: 'Restbudget',
    monthCostPerKwh: 'Kosten/kWh im Monat',
    allTimeCostPerKwh: 'Kosten/kWh insgesamt',
    budgetsIn: (month) => `Budgets im ${month}`,
    ofTheMonth: (amount) => `${amount} für den Monat`,
    carriedOver: (amount) => `${amount} übertragen`,
    earlierExcess: (amount) => `${amount} frühere Überschreitung`,
    spent: (amount) => `${amount} ausgegeben`,
    deductedNextMonth: 'wird im Folgemonat abgezogen',
    leftToSpend: 'verfügbar',
    locationHint: 'Das Budget gehört zur Karte und zählt daher die Ladevorgänge an allen Orten.',
    monthsUntil: (month) => `12 Monate bis ${month}`,
    allMonths: 'Alle Monate',
    month: 'Monat',
    budgetLeft: 'Verfügbares Budget',
  },

  budgets: {
    empty: 'Es sind noch keine Budgets eingerichtet.',
    since: (month) => `Seit ${month}`,
    perMonth: 'pro Monat',
    confirmRemove: (card, month) => `Budget von ${card} seit ${month} löschen?`,
    newTitle: 'Neues Budget',
    editTitle: 'Budget bearbeiten',
    monthlyAmount: 'Monatlicher Betrag (€)',
    from: 'Ab',
    hint: 'Der Betrag erneuert sich jeden Monat. Was übrig bleibt, wird in den nächsten Monat übertragen, und was darüber hinausgeht, wird dort abgezogen. Um den Betrag zu ändern, ohne frühere Monate zu beeinflussen, erstelle für dieselbe Karte ein neues Budget ab dem Monat der Änderung.',
  },

  vehicles: {
    empty: 'Es sind noch keine Fahrzeuge erfasst.',
    confirmRemove: (plate) => `Fahrzeug ${plate} löschen?`,
    newTitle: 'Neues Fahrzeug',
    editTitle: 'Fahrzeug bearbeiten',
    brand: 'Marke',
    model: 'Modell',
    plate: 'Kennzeichen',
  },

  import: {
    title: 'Aus CSV importieren',
    help: (link) => (
      <>
        Verwende die {link('Vorlage')} oder eine Datei mit diesen Spalten, deren Namen
        portugiesisch sind: Datum, kWh, Kosten, Ort, Ladenetz, CEME-Karte, Kommentare und
        Kennzeichen. Die CEME-Karte ist optional und existiert nur im Ladenetz Mobi.e; auch die
        Kommentare sind optional. Das Kennzeichen gehört zu einem deiner Fahrzeuge; Zeilen ohne
        Kennzeichen werden dem unten gewählten Fahrzeug zugeordnet.
      </>
    ),
    vehicle: 'Fahrzeug für Zeilen ohne Kennzeichen',
    file: 'CSV-Datei',
    busy: 'Wird verarbeitet…',
    done: (total) => `${count(total, 'Ladevorgang', 'Ladevorgänge')} importiert.`,
    hasErrors: (total) =>
      ` hat ${count(total, 'Fehler', 'Fehler')}. Korrigiere die Datei und wähle sie erneut aus; es wurde nichts importiert.`,
    summary: (added, repeated) =>
      `: ${count(added, 'neuer Ladevorgang', 'neue Ladevorgänge')}${
        repeated > 0
          ? ` und ${count(repeated, 'bereits erfasster, der übersprungen wird', 'bereits erfasste, die übersprungen werden')}`
          : ''
      }.`,
    line: (line, problems) => `Zeile ${line}: ${problems}`,
    moreErrors: (total) => `Und ${total} weitere.`,
    submit: (total) => `${count(total, 'Ladevorgang', 'Ladevorgänge')} importieren`,
    problems: {
      vehicle_id: () => '„matricula“ fehlt oder gehört zu keinem deiner Fahrzeuge',
      date: () => '„data“ ist kein gültiges Datum (verwende JJJJ-MM-TT oder TT/MM/JJJJ)',
      kwh: () => '„kwh“ muss eine Zahl größer als null mit höchstens 3 Nachkommastellen sein',
      cost: () => '„custo“ muss eine Zahl ab null mit höchstens 2 Nachkommastellen sein',
      location: () => '„local“ ist erforderlich und hat höchstens 200 Zeichen',
      network: () => '„rede“ ist erforderlich und hat höchstens 100 Zeichen',
      ceme_card: () => '„cartao_ceme“ hat höchstens 100 Zeichen',
      comments: () => '„comentarios“ hat höchstens 1000 Zeichen',
      ceme_card_network: () => 'die CEME-Karte gilt nur für das Ladenetz Mobi.e',
      extra_columns: () => 'die Zeile hat mehr Spalten als die Kopfzeile',
      quotes: () => 'nicht geschlossene Anführungszeichen oder ungültiger Text',
      empty: () => 'die Datei ist leer',
      only_header: () => 'die Datei enthält nur die Kopfzeile',
      not_text: () => 'die Datei ist keine CSV-Textdatei (speichere sie als CSV UTF-8)',
      unknown_column: (columns) => `unbekannte Spalte: ${columns}`,
      repeated_column: (columns) => `doppelte Spalte: ${columns}`,
      missing_columns: (columns) => `in der Kopfzeile fehlen Spalten: ${columns}`,
    },
  },

  errors: {
    server: 'Der Server ist nicht erreichbar.',
    logout: 'Die Abmeldung ist fehlgeschlagen.',
    login: 'Die Anmeldung ist fehlgeschlagen.',
    wrongCredentials: 'Benutzername oder Passwort ist falsch.',
    differentPasswords: 'Die Passwörter stimmen nicht überein.',
    register: 'Das Konto konnte nicht erstellt werden.',
    usernameTaken: 'Diesen Benutzernamen gibt es bereits.',
    registrationClosed: 'Das Erstellen neuer Konten ist deaktiviert.',
    invalidUsername:
      'Der Benutzername darf nur Buchstaben, Ziffern und die Zeichen . _ - @ + enthalten und muss mindestens 3 Zeichen lang sein.',
    differentNewPasswords: 'Die neuen Passwörter stimmen nicht überein.',
    wrongCurrentPassword: 'Das aktuelle Passwort ist falsch.',
    invalidNewPassword: 'Das neue Passwort muss zwischen 8 und 200 Zeichen lang sein.',
    changePassword: 'Das Passwort konnte nicht geändert werden.',
    changeLanguage: 'Die Sprache konnte nicht geändert werden.',
    loadCharges: 'Die Ladevorgänge konnten nicht geladen werden.',
    saveCharge: 'Der Ladevorgang konnte nicht gespeichert werden.',
    removeCharge: 'Der Ladevorgang konnte nicht gelöscht werden.',
    assignVehicle: 'Das Fahrzeug konnte nicht zugeordnet werden.',
    loadVehicles: 'Die Fahrzeuge konnten nicht geladen werden.',
    saveVehicle: 'Das Fahrzeug konnte nicht gespeichert werden.',
    removeVehicle: 'Das Fahrzeug konnte nicht gelöscht werden.',
    plateTaken: 'Es gibt bereits ein Fahrzeug mit diesem Kennzeichen.',
    vehicleInUse: 'Zu diesem Fahrzeug sind Ladevorgänge erfasst, daher kann es nicht gelöscht werden.',
    loadBudgets: 'Die Budgets konnten nicht geladen werden.',
    saveBudget: 'Das Budget konnte nicht gespeichert werden.',
    removeBudget: 'Das Budget konnte nicht gelöscht werden.',
    budgetExists: 'Diese Karte hat ab diesem Monat bereits ein Budget. Bearbeite das vorhandene.',
    loadFilters: 'Die Filter konnten nicht geladen werden.',
    loadStats: 'Die Statistiken konnten nicht geladen werden.',
    readFile: 'Die Datei konnte nicht gelesen werden. Die maximale Größe beträgt 10 MB.',
    importFile: 'Der Import ist fehlgeschlagen. Falls du die Datei geändert hast, wähle sie erneut aus.',
  },
}
