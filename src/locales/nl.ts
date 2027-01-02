const nl = {
  app: {
    title: 'Ricochet-app',
    bootstrapReady: 'De werkruimte-initialisatie is klaar.',
    languageLabel: 'Taal',
  },
  languageLoadError: {
    message:
      '{{language}} kon niet worden geladen. Laad de pagina opnieuw en kies de taal daarna nog een keer.',
    close: 'Sluiten',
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
    all: 'Alle',
  },
  listPagination: {
    label: 'Paginering',
    previous: 'Vorige',
    next: 'Volgende',
    summary: '{{from}}–{{to}} van {{total}}',
    pageOf: 'Pagina {{page}} van {{count}}',
  },
  listLoadError: {
    retry: 'Opnieuw proberen',
  },
  players: {
    heading: 'Spelers',
    caption: 'Lijst van spelers',
    loading: 'Spelers worden geladen',
    error: {
      message: 'De spelers konden niet worden geladen.',
    },
    empty: 'Nog geen spelers',
    filters: {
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
    columns: {
      rank: 'Rang',
      surname: 'Achternaam',
      firstName: 'Voornaam',
      nationality: 'Nationaliteit',
      points: 'Punten',
    },
    noRank: 'Geen rang',
  },
  tournaments: {
    heading: 'Toernooien',
    caption: 'Lijst van toernooien',
    loading: 'Toernooien worden geladen',
    error: {
      message: 'De toernooien konden niet worden geladen.',
    },
    empty: 'Nog geen toernooien',
    filters: {
      country: 'Land',
    },
    noMatch: {
      message: 'Geen toernooien voldoen aan de gekozen filters',
    },
    columns: {
      name: 'Naam',
      date: 'Datum',
      country: 'Land',
    },
  },
  tournamentDetail: {
    back: 'Terug naar de toernooien',
    loading: 'Toernooi wordt geladen',
    error: {
      message: 'Het toernooi kon niet worden geladen.',
    },
    missing: 'Dit toernooi bestaat niet',
    date: 'Datum',
    venue: 'Locatie',
    opensMap: 'opent Google Maps in een nieuw tabblad',
    country: 'Land',
    results: {
      heading: 'Resultaten',
      loading: 'Resultaten worden geladen',
      error: {
        message: 'De resultaten konden niet worden geladen.',
      },
      empty: 'Nog geen resultaten',
      place: 'Plaats',
      player: 'Speler',
      nationality: 'Nationaliteit',
      points: 'Punten',
    },
  },
  countries: {
    CZ: 'Tsjechië',
    DE: 'Duitsland',
    HU: 'Hongarije',
    PL: 'Polen',
    NL: 'Nederland',
    GB: 'Verenigd Koninkrijk',
    FR: 'Frankrijk',
  },
  cookies: {
    label: 'Personalisatie',
    title: 'Cookiebeleid',
    prompt:
      'Taal onthouden op dit apparaat? Je kunt je keuze onderaan de pagina wijzigen.',
    accept: 'Accepteren',
    decline: 'Weigeren',
    technicalTitle: 'Altijd aan (technisch)',
    technicalLabel: 'Je keuze over personalisatie.',
    technical:
      'We onthouden in de opslag van je browser of je hebt geaccepteerd of geweigerd, totdat je je keuze wijzigt of de gegevens van deze site wist.',
    sentryLabel: 'Problemen oplossen.',
    sentry:
      "Vanaf het moment dat je de app opent, ook als je weigert, ontvangt een externe monitoringdienst (Sentry) foutmeldingen, prestatiegegevens, logs en een registratie van elk bezoek. Die bevatten je IP-adres, browsergegevens, de pagina's die je opent (met eventuele filters) en de pagina waar je vandaan kwam. Ze kunnen ook je tijdzone, klikken, toetsaanslagen (nooit wat je typt) en netwerkverzoeken bevatten. De dienst bewaart ze maximaal 90 dagen, maar noemt geen termijn voor bezoekregistraties.",
    reloadLabel: 'Pagina herladen.',
    reload:
      'Als een pagina van de app niet laadt, herladen we die één keer. Een tijdelijke notitie in de opslag van je browser voorkomt dat de pagina steeds opnieuw herlaadt. Die notitie verdwijnt als je het tabblad sluit.',
    unavailable:
      'Als je browser je instellingen niet kan opslaan, gelden wijzigingen alleen totdat je de pagina herlaadt. Daarna kunnen oudere instellingen terugkomen. Wis de gegevens van deze site in je browser om ze te verwijderen.',
    preferenceTitle: 'Optioneel (personalisatie)',
    preferenceLabel: 'Je taal.',
    preference:
      'Als je accepteert, bewaren we je taal in de opslag van je browser totdat je weigert of de gegevens van deze site wist. Je kunt altijd van taal wisselen, wat je ook kiest.',
    accepted: 'Je hebt personalisatie geaccepteerd.',
    declined: 'Je hebt personalisatie geweigerd.',
    close: 'Sluiten',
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
