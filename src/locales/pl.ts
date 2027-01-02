const pl = {
  app: {
    title: 'Aplikacja Ricochet',
    bootstrapReady: 'Inicjalizacja przestrzeni roboczej jest gotowa.',
    languageLabel: 'Język',
  },
  languageLoadError: {
    message:
      'Nie udało się wczytać języka {{language}}. Odśwież stronę i wybierz go ponownie.',
    close: 'Zamknij',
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
    all: 'Wszystkie',
  },
  listPagination: {
    label: 'Paginacja',
    previous: 'Poprzednia',
    next: 'Następna',
    summary: 'Wyświetlono {{from}}–{{to}} z {{total}}',
    pageOf: 'Strona {{page}} z {{count}}',
  },
  listLoadError: {
    retry: 'Spróbuj ponownie',
  },
  players: {
    heading: 'Gracze',
    caption: 'Lista graczy',
    loading: 'Wczytywanie graczy',
    error: {
      message: 'Nie udało się wczytać graczy.',
    },
    empty: 'Nie ma jeszcze graczy',
    filters: {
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
    columns: {
      rank: 'Ranking',
      surname: 'Nazwisko',
      firstName: 'Imię',
      nationality: 'Narodowość',
      points: 'Punkty',
    },
    noRank: 'Brak rankingu',
  },
  tournaments: {
    heading: 'Turnieje',
    caption: 'Lista turniejów',
    loading: 'Wczytywanie turniejów',
    error: {
      message: 'Nie udało się wczytać turniejów.',
    },
    empty: 'Nie ma jeszcze turniejów',
    filters: {
      country: 'Kraj',
    },
    noMatch: {
      message: 'Żaden turniej nie pasuje do wybranych filtrów',
    },
    columns: {
      name: 'Nazwa',
      date: 'Data',
      country: 'Kraj',
    },
  },
  tournamentDetail: {
    back: 'Wróć do turniejów',
    loading: 'Wczytywanie turnieju',
    error: {
      message: 'Nie udało się wczytać turnieju.',
    },
    missing: 'Ten turniej nie istnieje',
    date: 'Data',
    venue: 'Miejsce',
    opensMap: 'otwiera Mapy Google w nowej karcie',
    country: 'Kraj',
    results: {
      heading: 'Wyniki',
      loading: 'Wczytywanie wyników',
      error: {
        message: 'Nie udało się wczytać wyników.',
      },
      empty: 'Nie ma jeszcze wyników',
      place: 'Miejsce',
      player: 'Gracz',
      nationality: 'Narodowość',
      points: 'Punkty',
    },
  },
  countries: {
    CZ: 'Czechy',
    DE: 'Niemcy',
    HU: 'Węgry',
    PL: 'Polska',
    NL: 'Niderlandy',
    GB: 'Wielka Brytania',
    FR: 'Francja',
  },
  cookies: {
    label: 'Personalizacja',
    title: 'Polityka plików cookie',
    prompt:
      'Zapamiętać język na tym urządzeniu? Wybór możesz zmienić w stopce.',
    accept: 'Akceptuję',
    decline: 'Odrzucam',
    technicalTitle: 'Zawsze aktywne (techniczne)',
    technicalLabel: 'Twój wybór dotyczący personalizacji.',
    technical:
      'Przechowujemy w pamięci Twojej przeglądarki Twoją zgodę lub odmowę, dopóki nie zmienisz wyboru lub nie usuniesz danych tej witryny.',
    sentryLabel: 'Rozwiązywanie problemów.',
    sentry:
      'Od chwili otwarcia aplikacji, nawet po odmowie, zewnętrzna usługa monitorująca (Sentry) otrzymuje raporty o błędach, dane o wydajności, logi i zapis każdej wizyty. Zawierają one Twój adres IP, dane przeglądarki, otwierane strony (wraz z filtrami) i stronę, z której trafiasz do aplikacji. Mogą też zawierać strefę czasową, kliknięcia, naciśnięcia klawiszy (nigdy to, co wpisujesz) i żądania sieciowe. Usługa przechowuje je do 90 dni, ale nie podaje okresu dla zapisów wizyt.',
    reloadLabel: 'Ponowne wczytanie strony.',
    reload:
      'Jeśli któraś strona aplikacji się nie wczyta, raz wczytujemy ją ponownie. Tymczasowa notatka w pamięci Twojej przeglądarki zapobiega ciągłemu wczytywaniu strony i znika po zamknięciu karty.',
    unavailable:
      'Jeśli przeglądarka nie może zapisać Twoich ustawień, zmiany obowiązują tylko do ponownego wczytania strony. Potem mogą wrócić starsze ustawienia. Aby je usunąć, wyczyść dane tej witryny w przeglądarce.',
    preferenceTitle: 'Opcjonalne (personalizacja)',
    preferenceLabel: 'Twój język.',
    preference:
      'Jeśli wyrazisz zgodę, zapiszemy Twój język w pamięci przeglądarki, dopóki nie wycofasz zgody lub nie usuniesz danych tej witryny. Język możesz zmienić w każdej chwili, niezależnie od wyboru.',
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
