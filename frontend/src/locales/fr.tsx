import { createCount } from '../format'
import type { Messages } from './pt'

const count = createCount('fr-FR')

export const fr: Messages = {
  language: 'Langue',
  retry: 'Réessayer',
  choose: 'Choisir…',
  edit: 'Modifier',
  remove: 'Supprimer',
  add: 'Ajouter',
  saveChanges: 'Enregistrer les modifications',
  cancel: 'Annuler',
  cemeCard: 'Carte CEME',
  amountHint: 'Montant en euros, avec 2 décimales au maximum',
  year: 'Année',

  pages: {
    charges: 'Recharges',
    dashboard: 'Tableau de bord',
    budgets: 'Budgets',
    vehicles: 'Véhicules',
  },

  paging: {
    label: 'Pages',
    previous: 'Précédent',
    next: 'Suivant',
    position: (page, total) => `Page ${page} sur ${total}`,
  },

  auth: {
    login: 'Se connecter',
    logout: 'Se déconnecter',
    register: 'Créer un compte',
    username: 'Nom d’utilisateur',
    password: 'Mot de passe',
    repeatPassword: 'Répéter le mot de passe',
    passwordHint: 'Le mot de passe doit comporter au moins 8 caractères.',
    firstUserHint:
      'Il n’y a pas encore d’utilisateur. Créez le premier pour commencer ; les recharges et les budgets déjà enregistrés seront associés à ce compte.',
    wantsLogin: 'J’ai déjà un compte',
    wantsAccount: 'Créer un nouveau compte',
  },

  account: {
    title: 'Mon compte',
    changePassword: 'Changer le mot de passe',
    currentPassword: 'Mot de passe actuel',
    newPassword: 'Nouveau mot de passe',
    repeatNewPassword: 'Répéter le nouveau mot de passe',
    sessionsHint: 'Le changer met fin à la session sur vos autres appareils.',
    changed: 'Mot de passe changé.',
  },

  charges: {
    vehicleFirst: (link) => (
      <>Pour enregistrer des recharges, {link('ajoutez d’abord votre véhicule')}.</>
    ),
    listLabel: 'Liste des recharges',
    count: (total) => count(total, 'recharge', 'recharges'),
    noMatches: 'Aucune recharge ne correspond aux filtres.',
    empty: 'Aucune recharge n’est encore enregistrée.',
    export: 'Exporter en CSV',
    withoutVehicle: 'Sans véhicule',
    confirmRemove: (date) => `Supprimer la recharge du ${date} ?`,
    newTitle: 'Nouvelle recharge',
    editTitle: 'Modifier la recharge',
    vehicle: 'Véhicule',
    date: 'Date',
    kwhHint: 'Nombre supérieur à zéro, avec 3 décimales au maximum',
    cost: 'Coût (€)',
    location: 'Lieu',
    network: 'Réseau',
    comments: 'Commentaires',
    submit: 'Enregistrer',
  },

  assign: {
    title: (total) => count(total, 'recharge sans véhicule', 'recharges sans véhicule'),
    vehicle: 'Véhicule à associer',
    submit: 'Associer à toutes',
    hint: 'Si elles concernent des véhicules différents, modifiez d’abord chaque recharge.',
  },

  filters: {
    label: 'Filtres',
    month: 'Filtrer par mois',
    location: 'Filtrer par lieu',
    network: 'Filtrer par réseau',
    cemeCard: 'Filtrer par CEME',
    allMonths: 'Tous',
    allLocations: 'Tous',
    allNetworks: 'Tous',
    allCemeCards: 'Toutes',
    onlyMobie: 'Mobi.e uniquement',
    clear: 'Effacer les filtres',
  },

  dashboard: {
    cost: 'Coût',
    costPerKwh: 'Coût/kWh',
    budgetRemaining: 'Budget restant',
    monthCostPerKwh: 'Coût/kWh du mois',
    allTimeCostPerKwh: 'Coût/kWh depuis le début',
    budgetsIn: (month) => `Budgets en ${month}`,
    ofTheMonth: (amount) => `${amount} du mois`,
    carriedOver: (amount) => `${amount} reportés`,
    earlierExcess: (amount) => `${amount} de dépassement antérieur`,
    spent: (amount) => `${amount} dépensés`,
    deductedNextMonth: 'à déduire le mois suivant',
    leftToSpend: 'à dépenser',
    locationHint:
      'Le budget est celui de la carte : il compte donc les recharges de tous les lieux.',
    monthsUntil: (month) => `12 mois jusqu’à ${month}`,
    allMonths: 'Tous les mois',
    month: 'Mois',
    budgetLeft: 'Budget à dépenser',
  },

  budgets: {
    empty: 'Aucun budget n’est encore configuré.',
    since: (month) => `Depuis ${month}`,
    perMonth: 'par mois',
    confirmRemove: (card, month) => `Supprimer le budget de ${card} depuis ${month} ?`,
    newTitle: 'Nouveau budget',
    editTitle: 'Modifier le budget',
    monthlyAmount: 'Montant mensuel (€)',
    from: 'À partir de',
    hint: 'Le montant est renouvelé chaque mois. Le reste est reporté sur le mois suivant et tout dépassement en est déduit. Pour changer le montant sans modifier les mois précédents, créez un nouveau budget pour la même carte à partir du mois du changement.',
  },

  vehicles: {
    empty: 'Aucun véhicule n’est encore enregistré.',
    confirmRemove: (plate) => `Supprimer le véhicule ${plate} ?`,
    newTitle: 'Nouveau véhicule',
    editTitle: 'Modifier le véhicule',
    brand: 'Marque',
    model: 'Modèle',
    plate: 'Immatriculation',
  },

  import: {
    title: 'Importer un CSV',
    help: (link) => (
      <>
        Utilisez le {link('modèle')} ou un fichier avec ces colonnes, dont les noms sont en
        portugais : date, kWh, coût, lieu, réseau, carte CEME, commentaires et immatriculation. La
        carte CEME est facultative et n’existe que sur le réseau Mobi.e ; les commentaires sont
        également facultatifs. L’immatriculation est celle d’un de vos véhicules ; les lignes sans
        immatriculation sont associées au véhicule choisi ci-dessous.
      </>
    ),
    vehicle: 'Véhicule des lignes sans immatriculation',
    file: 'Fichier CSV',
    busy: 'Traitement en cours…',
    done: (total) => `${count(total, 'recharge importée', 'recharges importées')}.`,
    hasErrors: (total) =>
      ` contient ${count(total, 'erreur', 'erreurs')}. Corrigez le fichier et choisissez-le à nouveau ; rien n’a été importé.`,
    summary: (added, repeated) =>
      ` : ${count(added, 'nouvelle recharge', 'nouvelles recharges')}${
        repeated > 0
          ? ` et ${count(repeated, 'déjà enregistrée, qui sera ignorée', 'déjà enregistrées, qui seront ignorées')}`
          : ''
      }.`,
    line: (line, problems) => `Ligne ${line} : ${problems}`,
    moreErrors: (total) => `Et ${total} de plus.`,
    submit: (total) => `Importer ${count(total, 'recharge', 'recharges')}`,
    problems: {
      vehicle_id: () => '« matricula » est absent ou ne correspond à aucun de vos véhicules',
      date: () => '« data » n’est pas une date valide (utilisez AAAA-MM-JJ ou JJ/MM/AAAA)',
      kwh: () => '« kwh » doit être un nombre supérieur à zéro, avec 3 décimales au maximum',
      cost: () => '« custo » doit être un nombre supérieur ou égal à zéro, avec 2 décimales au maximum',
      location: () => '« local » est obligatoire et comporte 200 caractères au maximum',
      network: () => '« rede » est obligatoire et comporte 100 caractères au maximum',
      ceme_card: () => '« cartao_ceme » comporte 100 caractères au maximum',
      comments: () => '« comentarios » comporte 1000 caractères au maximum',
      ceme_card_network: () => 'la carte CEME ne s’applique qu’au réseau Mobi.e',
      extra_columns: () => 'la ligne a plus de colonnes que l’en-tête',
      quotes: () => 'guillemets non fermés ou texte non valide',
      empty: () => 'le fichier est vide',
      only_header: () => 'le fichier ne contient que l’en-tête',
      not_text: () => 'le fichier n’est pas un CSV au format texte (enregistrez-le en CSV UTF-8)',
      unknown_column: (columns) => `colonne inconnue : ${columns}`,
      repeated_column: (columns) => `colonne en double : ${columns}`,
      missing_columns: (columns) => `colonnes absentes de l’en-tête : ${columns}`,
    },
  },

  errors: {
    server: 'Impossible de contacter le serveur.',
    logout: 'Impossible de se déconnecter.',
    login: 'Impossible de se connecter.',
    wrongCredentials: 'Nom d’utilisateur ou mot de passe incorrect.',
    differentPasswords: 'Les mots de passe ne sont pas identiques.',
    register: 'Impossible de créer le compte.',
    usernameTaken: 'Ce nom d’utilisateur existe déjà.',
    registrationClosed: 'La création de nouveaux comptes est désactivée.',
    invalidUsername:
      'Le nom d’utilisateur ne peut contenir que des lettres, des chiffres et les symboles . _ - @ +, avec au moins 3 caractères.',
    differentNewPasswords: 'Les nouveaux mots de passe ne sont pas identiques.',
    wrongCurrentPassword: 'Le mot de passe actuel est incorrect.',
    invalidNewPassword: 'Le nouveau mot de passe doit comporter entre 8 et 200 caractères.',
    changePassword: 'Impossible de changer le mot de passe.',
    changeLanguage: 'Impossible de changer la langue.',
    loadCharges: 'Impossible de charger les recharges.',
    saveCharge: 'Impossible d’enregistrer la recharge.',
    removeCharge: 'Impossible de supprimer la recharge.',
    assignVehicle: 'Impossible d’associer le véhicule.',
    loadVehicles: 'Impossible de charger les véhicules.',
    saveVehicle: 'Impossible d’enregistrer le véhicule.',
    removeVehicle: 'Impossible de supprimer le véhicule.',
    plateTaken: 'Il existe déjà un véhicule avec cette immatriculation.',
    vehicleInUse: 'Ce véhicule a des recharges enregistrées et ne peut donc pas être supprimé.',
    loadBudgets: 'Impossible de charger les budgets.',
    saveBudget: 'Impossible d’enregistrer le budget.',
    removeBudget: 'Impossible de supprimer le budget.',
    budgetExists: 'Cette carte a déjà un budget à partir de ce mois. Modifiez le budget existant.',
    loadFilters: 'Impossible de charger les filtres.',
    loadStats: 'Impossible de charger les statistiques.',
    readFile: 'Impossible de lire le fichier. La taille maximale est de 10 Mo.',
    importFile: 'Impossible d’importer. Si vous avez modifié le fichier, choisissez-le à nouveau.',
  },
}
