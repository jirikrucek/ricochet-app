const hu = {
  app: {
    title: 'Ricochet alkalmazás',
    bootstrapReady: 'A munkaterület inicializálása készen áll.',
    languageLabel: 'Nyelv',
  },
  languageLoadError: {
    message:
      'A(z) {{language}} nyelvet nem sikerült betölteni. Töltse újra az oldalt, majd válassza ki újra a nyelvet.',
    close: 'Bezárás',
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
    all: 'Összes',
  },
  listPagination: {
    label: 'Lapozás',
    previous: 'Előző',
    next: 'Következő',
    summary: '{{from}}–{{to}} / {{total}}',
    pageOf: '{{page}}. oldal / {{count}}',
  },
  listLoadError: {
    retry: 'Újra',
  },
  players: {
    heading: 'Játékosok',
    caption: 'Játékosok listája',
    loading: 'Játékosok betöltése',
    error: {
      message: 'Nem sikerült betölteni a játékosokat.',
    },
    empty: 'Még nincsenek játékosok',
    filters: {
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
    columns: {
      rank: 'Rang',
      surname: 'Vezetéknév',
      firstName: 'Keresztnév',
      nationality: 'Nemzetiség',
      points: 'Pont',
    },
    noRank: 'Nincs rang',
  },
  tournaments: {
    heading: 'Tornák',
    caption: 'Tornák listája',
    loading: 'Tornák betöltése',
    error: {
      message: 'Nem sikerült betölteni a tornákat.',
    },
    empty: 'Még nincsenek tornák',
    filters: {
      country: 'Ország',
    },
    noMatch: {
      message: 'Egy torna sem felel meg a kiválasztott szűrőknek',
    },
    columns: {
      name: 'Név',
      date: 'Dátum',
      country: 'Ország',
    },
  },
  tournamentDetail: {
    back: 'Vissza a tornákhoz',
    loading: 'Torna betöltése',
    error: {
      message: 'Nem sikerült betölteni a tornát.',
    },
    missing: 'Ez a torna nem létezik',
    date: 'Dátum',
    venue: 'Helyszín',
    opensMap: 'új lapon nyitja meg a Google Térképet',
    country: 'Ország',
    results: {
      heading: 'Eredmények',
      loading: 'Eredmények betöltése',
      error: {
        message: 'Nem sikerült betölteni az eredményeket.',
      },
      empty: 'Még nincsenek eredmények',
      place: 'Hely',
      player: 'Játékos',
      nationality: 'Nemzetiség',
      points: 'Pont',
    },
  },
  countries: {
    CZ: 'Csehország',
    DE: 'Németország',
    HU: 'Magyarország',
    PL: 'Lengyelország',
    NL: 'Hollandia',
    GB: 'Egyesült Királyság',
    FR: 'Franciaország',
  },
  cookies: {
    label: 'Személyre szabás',
    title: 'Sütikezelési tájékoztató',
    prompt:
      'Megjegyezzük a nyelvet ezen az eszközön? Döntését a láblécben módosíthatja.',
    accept: 'Elfogadás',
    decline: 'Elutasítás',
    technicalTitle: 'Mindig aktív (technikai)',
    technicalLabel: 'Döntése a személyre szabásról.',
    technical:
      'A böngészője tárhelyén megjegyezzük, hogy elfogadta vagy elutasította-e, amíg meg nem változtatja a döntését, vagy nem törli a webhely adatait.',
    sentryLabel: 'Hibaelhárítás.',
    sentry:
      'Az alkalmazás megnyitásától kezdve egy külső megfigyelő szolgáltatás (Sentry) elutasítás esetén is megkapja a hibajelentéseket, a teljesítményadatokat, a naplókat és minden látogatás bejegyzését. Ezek tartalmazzák az IP-címét, a böngészője adatait, a megnyitott oldalakat (a szűrőkkel együtt) és azt az oldalt, ahonnan érkezett. Tartalmazhatják az időzónáját, a kattintásait, a billentyűleütéseit (azt soha, amit beír) és a hálózati kéréseit is. A szolgáltatás legfeljebb 90 napig őrzi meg őket, de a látogatások bejegyzéseire nem ad meg időkorlátot.',
    reloadLabel: 'Az oldal újratöltése.',
    reload:
      'Ha az alkalmazás egyik oldala nem töltődik be, egyszer újratöltjük. Egy ideiglenes feljegyzés a böngészője tárhelyén megakadályozza, hogy az oldal újra és újra betöltődjön, és a lap bezárásakor törlődik.',
    unavailable:
      'Ha a böngészője nem tudja menteni a beállításait, a módosítások csak az oldal újratöltéséig érvényesek. Utána a régebbi beállítások visszatérhetnek. Eltávolításukhoz törölje a webhely adatait a böngészőben.',
    preferenceTitle: 'Választható (személyre szabás)',
    preferenceLabel: 'Az Ön nyelve.',
    preference:
      'Ha elfogadja, a nyelvét a böngészője tárhelyén tároljuk, amíg el nem utasítja a személyre szabást, vagy nem törli a webhely adatait. A nyelvet bármikor módosíthatja, bárhogyan is dönt.',
    accepted: 'Elfogadta a személyre szabást.',
    declined: 'Elutasította a személyre szabást.',
    close: 'Bezárás',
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
