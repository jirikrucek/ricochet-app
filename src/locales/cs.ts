const cs = {
  app: {
    title: 'Aplikace Ricochet',
    bootstrapReady: 'Základní příprava pracovního prostoru je hotová.',
    languageLabel: 'Jazyk',
  },
  languageLoadError: {
    message:
      'Jazyk {{language}} se nepodařilo načíst. Obnovte stránku a vyberte ho znovu.',
    close: 'Zavřít',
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
    all: 'Vše',
  },
  listPagination: {
    label: 'Stránkování',
    previous: 'Předchozí',
    next: 'Další',
    summary: 'Zobrazeno {{from}}–{{to}} z {{total}}',
    pageOf: 'Strana {{page}} z {{count}}',
  },
  listLoadError: {
    retry: 'Zkusit znovu',
  },
  players: {
    heading: 'Hráči',
    caption: 'Seznam hráčů',
    loading: 'Načítání hráčů',
    error: {
      message: 'Hráče se nepodařilo načíst.',
    },
    empty: 'Zatím žádní hráči',
    filters: {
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
    columns: {
      rank: 'Pořadí',
      surname: 'Příjmení',
      firstName: 'Jméno',
      nationality: 'Národnost',
      points: 'Body',
    },
    noRank: 'Bez pořadí',
  },
  tournaments: {
    heading: 'Turnaje',
    caption: 'Seznam turnajů',
    loading: 'Načítání turnajů',
    error: {
      message: 'Turnaje se nepodařilo načíst.',
    },
    empty: 'Zatím žádné turnaje',
    filters: {
      country: 'Země',
    },
    noMatch: {
      message: 'Vybraným filtrům neodpovídá žádný turnaj',
    },
    columns: {
      name: 'Název',
      date: 'Datum',
      country: 'Země',
    },
  },
  tournamentDetail: {
    back: 'Zpět na turnaje',
    loading: 'Načítání turnaje',
    error: {
      message: 'Turnaj se nepodařilo načíst.',
    },
    missing: 'Tento turnaj neexistuje',
    date: 'Datum',
    venue: 'Místo konání',
    opensMap: 'otevře Mapy Google na nové kartě',
    country: 'Země',
    results: {
      heading: 'Výsledky',
      loading: 'Načítání výsledků',
      error: {
        message: 'Výsledky se nepodařilo načíst.',
      },
      empty: 'Zatím žádné výsledky',
      place: 'Místo',
      player: 'Hráč',
      nationality: 'Národnost',
      points: 'Body',
    },
  },
  countries: {
    CZ: 'Česko',
    DE: 'Německo',
    HU: 'Maďarsko',
    PL: 'Polsko',
    NL: 'Nizozemsko',
    GB: 'Spojené království',
    FR: 'Francie',
  },
  cookies: {
    label: 'Přizpůsobení',
    title: 'Zásady používání cookies',
    prompt:
      'Zapamatovat si jazyk na tomto zařízení? Volbu můžete změnit v zápatí.',
    accept: 'Přijmout',
    decline: 'Odmítnout',
    technicalTitle: 'Vždy aktivní (technické)',
    technicalLabel: 'Vaše volba přizpůsobení.',
    technical:
      'V úložišti vašeho prohlížeče si pamatujeme, zda jste přizpůsobení přijali, nebo odmítli, dokud volbu nezměníte nebo nesmažete data tohoto webu.',
    sentryLabel: 'Řešení problémů.',
    sentry:
      'Od chvíle, kdy aplikaci otevřete, i když přizpůsobení odmítnete, dostává externí monitorovací služba (Sentry) hlášení o chybách, údaje o výkonu, protokoly a záznam o každé návštěvě. Obsahují vaši IP adresu, údaje o prohlížeči, stránky, které otevřete (včetně filtrů), a stránku, ze které jste přišli. Mohou obsahovat i časové pásmo, kliknutí, stisky kláves (nikdy to, co píšete) a síťové požadavky. Služba je uchovává nejvýše 90 dní, u záznamů o návštěvách ale žádnou lhůtu neuvádí.',
    reloadLabel: 'Obnovení stránky.',
    reload:
      'Pokud se některá stránka aplikace nenačte, jednou ji obnovíme. Dočasná poznámka v úložišti vašeho prohlížeče zabrání tomu, aby se obnovovala stále dokola, a odstraní se, když kartu zavřete.',
    unavailable:
      'Pokud prohlížeč nemůže uložit vaše nastavení, změny platí jen do obnovení stránky. Potom se může vrátit starší nastavení. Odstraníte ho smazáním dat tohoto webu v prohlížeči.',
    preferenceTitle: 'Volitelné (přizpůsobení)',
    preferenceLabel: 'Váš jazyk.',
    preference:
      'Pokud souhlasíte, uložíme váš jazyk do úložiště prohlížeče, dokud přizpůsobení neodmítnete nebo nesmažete data tohoto webu. Jazyk můžete kdykoli přepnout, ať se rozhodnete jakkoli.',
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
