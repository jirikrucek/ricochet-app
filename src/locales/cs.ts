const cs = {
  app: {
    title: 'Aplikace Ricochet',
    bootstrapReady: 'Základní příprava pracovního prostoru je hotová.',
    languageLabel: 'Jazyk',
  },
  nav: {
    home: 'Ricochet',
    players: 'Hráči',
    tournaments: 'Turnaje',
    openMenu: 'Otevřít menu',
    closeMenu: 'Zavřít menu',
    menuTitle: 'Menu',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Filtry',
    close: 'Zavřít',
    description: 'U každého filtru vyberte možnost a potom ji použijte.',
    apply: 'Použít',
    appliedFilters: 'Použité filtry',
    removeFilter: 'Odebrat filtr: {{name}}',
    clearAll: 'Zrušit všechny filtry',
  },
  players: {
    heading: 'Hráči',
    caption: 'Seznam hráčů',
    loading: 'Načítání hráčů',
    error: {
      message: 'Hráče se nepodařilo načíst.',
      retry: 'Zkusit znovu',
    },
    empty: 'Zatím žádní hráči',
    filters: {
      all: 'Vše',
      nationality: 'Národnost',
      sex: 'Pohlaví',
    },
    sex: {
      male: 'Muž',
      female: 'Žena',
    },
    noMatch: {
      message: 'Vybraným filtrům neodpovídá žádný hráč',
    },
    pagination: {
      label: 'Stránkování',
      previous: 'Předchozí',
      next: 'Další',
      summary: 'Zobrazeno {{from}}–{{to}} z {{total}}',
      pageOf: 'Strana {{page}} z {{count}}',
    },
    columns: {
      surname: 'Příjmení',
      firstName: 'Jméno',
      nationality: 'Národnost',
    },
  },
  nationalities: {
    CZ: 'Česko',
    DE: 'Německo',
    HU: 'Maďarsko',
    PL: 'Polsko',
    NL: 'Nizozemsko',
    GB: 'Spojené království',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'Kořenový kontejner nebyl nalezen',
    unexpectedTitle: 'Něco se pokazilo',
    unexpectedDescription:
      'Došlo k neočekávané chybě. Obnovení stránky obvykle problém vyřeší.',
    reload: 'Obnovit stránku',
  },
} as const;

export default cs;
