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
  cookies: {
    label: 'Személyre szabás',
    title: 'Sütikezelési tájékoztató',
    prompt:
      'Megjegyezzük a nyelvet ezen az eszközön? Döntését a láblécben módosíthatja.',
    accept: 'Elfogadás',
    decline: 'Elutasítás',
    technicalTitle: 'A technikai funkciók mindig aktívak',
    technical:
      'Döntését (personalization) a helyi tárhelyen tároljuk, amíg meg nem változtatja vagy nem törli a webhely adatait.',
    sentry:
      'Ha a Sentry be van állítva, már indításkor megkapja a hibajelentéseket, a teljesítményadatokat, a naplókat és minden látogatás bejegyzését, elutasítás esetén is. Ezek tartalmazzák az IP-címét, a böngészője adatait, a megnyitott oldalakat a szűrőkkel együtt és azt az oldalt, ahonnan érkezett. Tartalmazhatják az időzónáját, a kattintásait, a billentyűleütéseit (a beírt szöveget nem) és a hálózati kéréseit is. A hibák felderítésére és javítására használjuk őket. A Sentry legfeljebb 90 napig őrzi meg őket, kivéve a látogatások bejegyzéseit, amelyekre nem ad meg időtartamot.',
    reload:
      'Ha az alkalmazás egy része nem töltődik be, egy jelölő (tanstack_router_reload) a munkamenet-tárhelyen gondoskodik arról, hogy az oldal csak egyszer töltődjön újra. A lap bezárásáig marad meg.',
    unavailable:
      'Tárolási hiba esetén az új döntés vagy nyelvváltás csak erre az oldalra érvényes. Újratöltéskor a korábbi beállítások visszatérhetnek. Eltávolításukhoz törölje a webhely adatait a böngészőben.',
    preferenceTitle: 'A nyelv mentése választható',
    preference:
      'Ha elfogadja, a nyelvet (i18nextLng) a helyi tárhelyen tároljuk a hozzájárulás visszavonásáig vagy a webhely adatainak törléséig. Elutasításkor töröljük a mentett nyelvet. A nyelvet bármikor módosíthatja.',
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
