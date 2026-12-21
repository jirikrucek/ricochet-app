const nl = {
  app: {
    title: 'Ricochet-app',
    bootstrapReady: 'De werkruimte-initialisatie is klaar.',
    languageLabel: 'Taal',
  },
  nav: {
    home: 'Ricochet',
    players: 'Spelers',
    tournaments: 'Toernooien',
    openMenu: 'Menu openen',
    closeMenu: 'Menu sluiten',
    menuTitle: 'Menu',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Filters',
    close: 'Sluiten',
    description: 'Kies bij elk filter een optie en pas ze daarna toe.',
    apply: 'Toepassen',
    appliedFilters: 'Toegepaste filters',
    removeFilter: 'Filter verwijderen: {{name}}',
    clearAll: 'Alle filters wissen',
  },
  players: {
    heading: 'Spelers',
    caption: 'Lijst van spelers',
    loading: 'Spelers worden geladen',
    error: {
      message: 'De spelers konden niet worden geladen.',
      retry: 'Opnieuw proberen',
    },
    empty: 'Nog geen spelers',
    filters: {
      all: 'Alle',
      nationality: 'Nationaliteit',
      sex: 'Geslacht',
    },
    sex: {
      male: 'Man',
      female: 'Vrouw',
    },
    noMatch: {
      message: 'Geen spelers voldoen aan de gekozen filters',
    },
    pagination: {
      label: 'Paginering',
      previous: 'Vorige',
      next: 'Volgende',
      summary: '{{from}}–{{to}} van {{total}}',
      pageOf: 'Pagina {{page}} van {{count}}',
    },
    columns: {
      surname: 'Achternaam',
      firstName: 'Voornaam',
      nationality: 'Nationaliteit',
    },
  },
  nationalities: {
    CZ: 'Tsjechië',
    DE: 'Duitsland',
    HU: 'Hongarije',
    PL: 'Polen',
    NL: 'Nederland',
    GB: 'Verenigd Koninkrijk',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'Root-container niet gevonden',
    unexpectedTitle: 'Er is iets misgegaan',
    unexpectedDescription:
      'Er is een onverwachte fout opgetreden. De pagina opnieuw laden lost dit meestal op.',
    reload: 'Pagina opnieuw laden',
  },
} as const;

export default nl;
