const de = {
  app: {
    title: 'Ricochet App',
    bootstrapReady: 'Die Initialisierung des Workspaces ist bereit.',
    languageLabel: 'Sprache',
  },
  nav: {
    home: 'Ricochet',
    players: 'Spieler',
    tournaments: 'Turniere',
    openMenu: 'Menü öffnen',
    closeMenu: 'Menü schließen',
    menuTitle: 'Menü',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Filter',
    close: 'Schließen',
    description:
      'Wählen Sie bei jedem Filter eine Option und wenden Sie sie dann an.',
    apply: 'Anwenden',
    appliedFilters: 'Angewendete Filter',
    removeFilter: 'Filter entfernen: {{name}}',
    clearAll: 'Alle Filter zurücksetzen',
  },
  players: {
    heading: 'Spieler',
    caption: 'Liste der Spieler',
    loading: 'Spieler werden geladen',
    error: {
      message: 'Die Spieler konnten nicht geladen werden.',
      retry: 'Erneut versuchen',
    },
    empty: 'Noch keine Spieler',
    filters: {
      all: 'Alle',
      nationality: 'Nationalität',
      sex: 'Geschlecht',
    },
    sex: {
      male: 'Männlich',
      female: 'Weiblich',
    },
    noMatch: {
      message: 'Keine Spieler entsprechen den gewählten Filtern',
    },
    pagination: {
      label: 'Seitennavigation',
      previous: 'Zurück',
      next: 'Weiter',
      summary: '{{from}}–{{to}} von {{total}}',
      pageOf: 'Seite {{page}} von {{count}}',
    },
    columns: {
      surname: 'Nachname',
      firstName: 'Vorname',
      nationality: 'Nationalität',
    },
  },
  nationalities: {
    CZ: 'Tschechien',
    DE: 'Deutschland',
    HU: 'Ungarn',
    PL: 'Polen',
    NL: 'Niederlande',
    GB: 'Vereinigtes Königreich',
  },
  cookies: {
    label: 'Personalisierung',
    title: 'Cookie-Richtlinie',
    prompt:
      'Sprache auf diesem Gerät speichern? Sie können Ihre Wahl in der Fußzeile ändern.',
    accept: 'Akzeptieren',
    decline: 'Ablehnen',
    technicalTitle: 'Technische Funktionen sind immer aktiv',
    technical:
      'Ihre Wahl (personalization) bleibt im lokalen Speicher, bis Sie sie ändern oder die Websitedaten löschen.',
    sentry:
      'Wenn Sentry eingerichtet ist, erhält es ab dem Start Fehlerberichte, Leistungsdaten, Protokolle und einen Eintrag zu jedem Besuch, auch bei Ablehnung. Sie enthalten Ihre IP-Adresse, Browserangaben, aufgerufene Seiten samt Filtern und die Seite, von der Sie kamen. Sie können auch Zeitzone, Klicks, Tastendrücke (nicht den eingegebenen Text) und Netzwerkanfragen enthalten. Wir nutzen sie, um Probleme zu finden und zu beheben. Sentry speichert sie bis zu 90 Tage, außer Besuchseinträge, für die es keine Frist nennt.',
    reload:
      'Wenn ein Teil der App nicht lädt, sorgt eine Markierung (tanstack_router_reload) im Sitzungsspeicher dafür, dass die Seite nur einmal neu lädt. Sie bleibt, bis Sie den Tab schließen.',
    unavailable:
      'Bei Speicherproblemen gilt die neue Wahl oder Sprache nur auf dieser Seite. Beim Neuladen können frühere Einstellungen wieder gelten. Löschen Sie die Websitedaten im Browser, um sie zu entfernen.',
    preferenceTitle: 'Optionale Spracheinstellung',
    preference:
      'Bei Zustimmung speichern wir Ihre Sprache (i18nextLng) lokal, bis Sie die Zustimmung widerrufen oder die Websitedaten löschen. Bei Ablehnung löschen wir die gespeicherte Sprache. Sie können die Sprache jederzeit wechseln.',
    accepted: 'Sie haben die Personalisierung akzeptiert.',
    declined: 'Sie haben die Personalisierung abgelehnt.',
    close: 'Schließen',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'Root-Container wurde nicht gefunden',
    unexpectedTitle: 'Etwas ist schiefgelaufen',
    unexpectedDescription:
      'Ein unerwarteter Fehler ist aufgetreten. Ein Neuladen der Seite behebt das meistens.',
    reload: 'Seite neu laden',
  },
} as const;

export default de;
