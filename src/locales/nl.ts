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
  cookies: {
    label: 'Personalisatie',
    title: 'Cookiebeleid',
    prompt:
      'Taal onthouden op dit apparaat? Je kunt je keuze onderaan de pagina wijzigen.',
    accept: 'Accepteren',
    decline: 'Weigeren',
    technicalTitle: 'Technische functies staan altijd aan',
    technical:
      'We bewaren je keuze (personalization) lokaal totdat je die wijzigt of de sitegegevens wist.',
    sentry:
      "Als Sentry is ingesteld, ontvangt het vanaf het opstarten foutmeldingen, prestatiegegevens, logs en een registratie van elk bezoek, ook als je weigert. Die bevatten je IP-adres, browsergegevens, de geopende pagina's met filters en de pagina waar je vandaan kwam. Ze kunnen ook je tijdzone, klikken, toetsaanslagen (niet wat je typt) en netwerkverzoeken bevatten. We gebruiken ze om problemen te vinden en op te lossen. Sentry bewaart ze maximaal 90 dagen, behalve bezoekregistraties, waarvoor het geen termijn noemt.",
    reload:
      'Als een deel van de app niet laadt, zorgt een markering (tanstack_router_reload) in de sessieopslag ervoor dat de pagina maar één keer herlaadt. Die blijft staan totdat je het tabblad sluit.',
    unavailable:
      'Als opslaan mislukt, geldt je nieuwe keuze of taal alleen op deze pagina. Bij het herladen kunnen eerdere instellingen terugkomen. Wis de sitegegevens in je browser om ze te verwijderen.',
    preferenceTitle: 'Optionele taalvoorkeur',
    preference:
      'Als je akkoord gaat, bewaren we je taal (i18nextLng) lokaal totdat je je toestemming intrekt of de sitegegevens wist. Bij weigering wissen we de opgeslagen taal. Je kunt altijd van taal wisselen.',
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
