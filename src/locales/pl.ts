const pl = {
  app: {
    title: 'Aplikacja Ricochet',
    bootstrapReady: 'Inicjalizacja przestrzeni roboczej jest gotowa.',
    languageLabel: 'Język',
  },
  nav: {
    home: 'Ricochet',
    players: 'Gracze',
    tournaments: 'Turnieje',
    openMenu: 'Otwórz menu',
    closeMenu: 'Zamknij menu',
    menuTitle: 'Menu',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Filtry',
    close: 'Zamknij',
    description: 'Wybierz opcję w każdym filtrze, a następnie zastosuj.',
    apply: 'Zastosuj',
    appliedFilters: 'Zastosowane filtry',
    removeFilter: 'Usuń filtr: {{name}}',
    clearAll: 'Wyczyść wszystkie filtry',
  },
  players: {
    heading: 'Gracze',
    caption: 'Lista graczy',
    loading: 'Wczytywanie graczy',
    error: {
      message: 'Nie udało się wczytać graczy.',
      retry: 'Spróbuj ponownie',
    },
    empty: 'Nie ma jeszcze graczy',
    filters: {
      all: 'Wszystkie',
      nationality: 'Narodowość',
      sex: 'Płeć',
    },
    sex: {
      male: 'Mężczyzna',
      female: 'Kobieta',
    },
    noMatch: {
      message: 'Żaden gracz nie pasuje do wybranych filtrów',
    },
    pagination: {
      label: 'Paginacja',
      previous: 'Poprzednia',
      next: 'Następna',
      summary: 'Wyświetlono {{from}}–{{to}} z {{total}}',
      pageOf: 'Strona {{page}} z {{count}}',
    },
    columns: {
      surname: 'Nazwisko',
      firstName: 'Imię',
      nationality: 'Narodowość',
    },
  },
  nationalities: {
    CZ: 'Czechy',
    DE: 'Niemcy',
    HU: 'Węgry',
    PL: 'Polska',
    NL: 'Niderlandy',
    GB: 'Wielka Brytania',
  },
  cookies: {
    label: 'Personalizacja',
    title: 'Polityka plików cookie',
    prompt:
      'Zapamiętać język na tym urządzeniu? Wybór możesz zmienić w stopce.',
    accept: 'Akceptuję',
    decline: 'Odrzucam',
    technicalTitle: 'Funkcje techniczne są zawsze aktywne',
    technical:
      'Twój wybór (personalization) pozostaje w pamięci lokalnej, dopóki go nie zmienisz lub nie usuniesz danych witryny.',
    sentry:
      'Jeśli skonfigurowano Sentry, od uruchomienia otrzymuje ono raporty o błędach, dane o wydajności, logi i zapis każdej wizyty, nawet po odmowie. Zawierają one Twój adres IP, dane przeglądarki, otwierane strony wraz z filtrami i stronę, z której trafiasz do aplikacji. Mogą też zawierać strefę czasową, kliknięcia, naciśnięcia klawiszy (bez wpisywanego tekstu) i żądania sieciowe. Używamy ich do znajdowania i usuwania problemów. Sentry przechowuje je do 90 dni, z wyjątkiem zapisów wizyt, dla których nie podaje okresu.',
    reload:
      'Jeśli część aplikacji się nie wczyta, znacznik (tanstack_router_reload) w pamięci sesji sprawia, że strona wczyta się ponownie tylko raz. Pozostaje do zamknięcia karty.',
    unavailable:
      'Jeśli zapis się nie powiedzie, nowy wybór lub zmiana języka dotyczy tylko tej strony. Po ponownym wczytaniu mogą wrócić poprzednie ustawienia. Aby je usunąć, wyczyść dane witryny w przeglądarce.',
    preferenceTitle: 'Opcjonalne zapisywanie języka',
    preference:
      'Po wyrażeniu zgody język (i18nextLng) pozostaje w pamięci lokalnej do wycofania zgody lub usunięcia danych witryny. Odmowa usuwa zapisany język. Język możesz zmienić w każdej chwili.',
    accepted: 'Zaakceptowano personalizację.',
    declined: 'Odrzucono personalizację.',
    close: 'Zamknij',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'Nie znaleziono kontenera root',
    unexpectedTitle: 'Coś poszło nie tak',
    unexpectedDescription:
      'Wystąpił nieoczekiwany błąd. Odświeżenie strony zwykle to naprawia.',
    reload: 'Odśwież stronę',
  },
} as const;

export default pl;
