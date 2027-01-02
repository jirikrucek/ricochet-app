const de = {
  app: {
    title: 'Ricochet App',
    bootstrapReady: 'Die Initialisierung des Workspaces ist bereit.',
    languageLabel: 'Sprache',
  },
  languageLoadError: {
    message:
      '{{language}} konnte nicht geladen werden. Laden Sie die Seite neu und wählen Sie die Sprache dann erneut.',
    close: 'Schließen',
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
    all: 'Alle',
  },
  listPagination: {
    label: 'Seitennavigation',
    previous: 'Zurück',
    next: 'Weiter',
    summary: '{{from}}–{{to}} von {{total}}',
    pageOf: 'Seite {{page}} von {{count}}',
  },
  listLoadError: {
    retry: 'Erneut versuchen',
  },
  players: {
    heading: 'Spieler',
    caption: 'Liste der Spieler',
    loading: 'Spieler werden geladen',
    error: {
      message: 'Die Spieler konnten nicht geladen werden.',
    },
    empty: 'Noch keine Spieler',
    filters: {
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
    columns: {
      rank: 'Rang',
      surname: 'Nachname',
      firstName: 'Vorname',
      nationality: 'Nationalität',
      points: 'Punkte',
    },
    noRank: 'Kein Rang',
  },
  tournaments: {
    heading: 'Turniere',
    caption: 'Liste der Turniere',
    loading: 'Turniere werden geladen',
    error: {
      message: 'Die Turniere konnten nicht geladen werden.',
    },
    empty: 'Noch keine Turniere',
    filters: {
      country: 'Land',
    },
    noMatch: {
      message: 'Keine Turniere entsprechen den gewählten Filtern',
    },
    columns: {
      name: 'Name',
      date: 'Datum',
      country: 'Land',
    },
  },
  tournamentDetail: {
    back: 'Zurück zu den Turnieren',
    loading: 'Turnier wird geladen',
    error: {
      message: 'Das Turnier konnte nicht geladen werden.',
    },
    missing: 'Dieses Turnier existiert nicht',
    date: 'Datum',
    venue: 'Austragungsort',
    opensMap: 'öffnet Google Maps in einem neuen Tab',
    country: 'Land',
    results: {
      heading: 'Ergebnisse',
      loading: 'Ergebnisse werden geladen',
      error: {
        message: 'Die Ergebnisse konnten nicht geladen werden.',
      },
      empty: 'Noch keine Ergebnisse',
      place: 'Platz',
      player: 'Spieler',
      nationality: 'Nationalität',
      points: 'Punkte',
    },
  },
  countries: {
    CZ: 'Tschechien',
    DE: 'Deutschland',
    HU: 'Ungarn',
    PL: 'Polen',
    NL: 'Niederlande',
    GB: 'Vereinigtes Königreich',
    FR: 'Frankreich',
  },
  cookies: {
    label: 'Personalisierung',
    title: 'Cookie-Richtlinie',
    prompt:
      'Sprache auf diesem Gerät speichern? Sie können Ihre Wahl in der Fußzeile ändern.',
    accept: 'Akzeptieren',
    decline: 'Ablehnen',
    technicalTitle: 'Immer aktiv (technisch)',
    technicalLabel: 'Ihre Wahl zur Personalisierung.',
    technical:
      'Wir merken uns im Speicher Ihres Browsers, ob Sie zugestimmt oder abgelehnt haben, bis Sie Ihre Wahl ändern oder die Daten dieser Website löschen.',
    sentryLabel: 'Probleme beheben.',
    sentry:
      'Ab dem Moment, in dem Sie die App öffnen, erhält ein externer Überwachungsdienst (Sentry) Fehlerberichte, Leistungsdaten, Protokolle und einen Eintrag zu jedem Besuch, auch wenn Sie ablehnen. Sie enthalten Ihre IP-Adresse, Browserangaben, die Seiten, die Sie öffnen (samt Filtern), und die Seite, von der Sie kamen. Sie können auch Ihre Zeitzone, Klicks, Tastendrücke (nie das, was Sie eingeben) und Netzwerkanfragen enthalten. Der Dienst speichert sie bis zu 90 Tage, nennt für Besuchseinträge aber keine Frist.',
    reloadLabel: 'Neuladen der Seite.',
    reload:
      'Wenn eine Seite der App nicht lädt, laden wir sie einmal neu. Ein vorübergehender Vermerk im Speicher Ihres Browsers verhindert, dass sie immer wieder neu lädt, und wird entfernt, wenn Sie den Tab schließen.',
    unavailable:
      'Wenn Ihr Browser Ihre Einstellungen nicht speichern kann, gelten Änderungen nur, bis Sie die Seite neu laden. Danach können ältere Einstellungen zurückkehren. Um sie zu entfernen, löschen Sie die Daten dieser Website in Ihrem Browser.',
    preferenceTitle: 'Optional (Personalisierung)',
    preferenceLabel: 'Ihre Sprache.',
    preference:
      'Wenn Sie zustimmen, legen wir Ihre Sprache im Speicher Ihres Browsers ab, bis Sie ablehnen oder die Daten dieser Website löschen. Sie können die Sprache jederzeit wechseln, egal wie Sie sich entscheiden.',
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
