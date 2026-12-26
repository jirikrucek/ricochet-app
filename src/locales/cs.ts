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
  cookies: {
    label: 'Přizpůsobení',
    title: 'Zásady používání cookies',
    prompt:
      'Zapamatovat si jazyk na tomto zařízení? Volbu můžete změnit v zápatí.',
    accept: 'Přijmout',
    decline: 'Odmítnout',
    technicalTitle: 'Technické funkce jsou vždy aktivní',
    technical:
      'Vaši volbu (personalization) uchováváme v místním úložišti, dokud ji nezměníte nebo nesmažete data webu.',
    sentry:
      'Pokud je Sentry nastaveno, od spuštění přijímá hlášení o chybách, údaje o výkonu, protokoly a záznam o každé návštěvě, i když přizpůsobení odmítnete. Obsahují vaši IP adresu, údaje o prohlížeči, otevřené stránky včetně filtrů a stránku, ze které jste přišli. Mohou obsahovat i časové pásmo, kliknutí, stisky kláves (ne psaný text) a síťové požadavky. Používáme je k hledání a opravě problémů. Sentry je uchovává nejvýše 90 dní, kromě záznamů o návštěvách, pro které dobu neuvádí.',
    reload:
      'Pokud se část aplikace nenačte, značka (tanstack_router_reload) v úložišti relace dovolí stránce obnovit se jen jednou, ne opakovaně. Zůstane tam, dokud nezavřete kartu.',
    unavailable:
      'Při chybě úložiště platí nová volba nebo změna jazyka jen na této stránce. Po obnovení se může vrátit dřívější nastavení. Odstraníte ho smazáním dat webu v prohlížeči.',
    preferenceTitle: 'Volitelné uložení jazyka',
    preference:
      'Pokud souhlasíte, uložíme jazyk (i18nextLng) do místního úložiště, dokud souhlas neodvoláte nebo nesmažete data webu. Při odmítnutí uložený jazyk smažeme. Jazyk můžete kdykoli přepnout.',
    accepted: 'Přizpůsobení jste přijali.',
    declined: 'Přizpůsobení jste odmítli.',
    close: 'Zavřít',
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
