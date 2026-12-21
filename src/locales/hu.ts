const hu = {
  app: {
    title: 'Ricochet alkalmazás',
    bootstrapReady: 'A munkaterület inicializálása készen áll.',
    languageLabel: 'Nyelv',
  },
  nav: {
    home: 'Ricochet',
    players: 'Játékosok',
    tournaments: 'Tornák',
    openMenu: 'Menü megnyitása',
    closeMenu: 'Menü bezárása',
    menuTitle: 'Menü',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Szűrők',
    close: 'Bezárás',
    description: 'Válasszon egy lehetőséget minden szűrőnél, majd alkalmazza.',
    apply: 'Alkalmaz',
    appliedFilters: 'Alkalmazott szűrők',
    removeFilter: 'Szűrő eltávolítása: {{name}}',
    clearAll: 'Összes szűrő törlése',
  },
  players: {
    heading: 'Játékosok',
    caption: 'Játékosok listája',
    loading: 'Játékosok betöltése',
    error: {
      message: 'Nem sikerült betölteni a játékosokat.',
      retry: 'Újra',
    },
    empty: 'Még nincsenek játékosok',
    filters: {
      all: 'Összes',
      nationality: 'Nemzetiség',
      sex: 'Nem',
    },
    sex: {
      male: 'Férfi',
      female: 'Nő',
    },
    noMatch: {
      message: 'Egy játékos sem felel meg a kiválasztott szűrőknek',
    },
    pagination: {
      label: 'Lapozás',
      previous: 'Előző',
      next: 'Következő',
      summary: '{{from}}–{{to}} / {{total}}',
      pageOf: '{{page}}. oldal / {{count}}',
    },
    columns: {
      surname: 'Vezetéknév',
      firstName: 'Keresztnév',
      nationality: 'Nemzetiség',
    },
  },
  nationalities: {
    CZ: 'Csehország',
    DE: 'Németország',
    HU: 'Magyarország',
    PL: 'Lengyelország',
    NL: 'Hollandia',
    GB: 'Egyesült Királyság',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'A gyökér konténer nem található',
    unexpectedTitle: 'Hiba történt',
    unexpectedDescription:
      'Váratlan hiba történt. Az oldal újratöltése általában megoldja a problémát.',
    reload: 'Oldal újratöltése',
  },
} as const;

export default hu;
