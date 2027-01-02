const en = {
  app: {
    title: 'Ricochet App',
    bootstrapReady: 'Workspace bootstrap is ready.',
    languageLabel: 'Language',
  },
  languageLoadError: {
    message:
      "{{language}} couldn't be loaded. Reload the page, then choose it again.",
    close: 'Close',
  },
  nav: {
    home: 'Ricochet',
    players: 'Players',
    tournaments: 'Tournaments',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    menuTitle: 'Menu',
    previewBadge: 'Preview',
  },
  listFilters: {
    title: 'Filters',
    close: 'Close',
    description: 'Pick an option for each filter, then apply.',
    apply: 'Apply',
    appliedFilters: 'Applied filters',
    removeFilter: 'Remove filter: {{name}}',
    clearAll: 'Clear all filters',
    all: 'All',
  },
  listPagination: {
    label: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    summary: 'Showing {{from}}–{{to}} of {{total}}',
    pageOf: 'Page {{page}} of {{count}}',
  },
  listLoadError: {
    retry: 'Retry',
  },
  players: {
    heading: 'Players',
    caption: 'List of players',
    loading: 'Loading players',
    error: {
      message: "Players couldn't be loaded.",
    },
    empty: 'No players yet',
    filters: {
      nationality: 'Nationality',
      sex: 'Sex',
    },
    sex: {
      male: 'Male',
      female: 'Female',
    },
    noMatch: {
      message: 'No players match the selected filters',
    },
    columns: {
      rank: 'Rank',
      surname: 'Surname',
      firstName: 'First name',
      nationality: 'Nationality',
      points: 'Points',
    },
    noRank: 'No rank',
  },
  tournaments: {
    heading: 'Tournaments',
    caption: 'List of tournaments',
    loading: 'Loading tournaments',
    error: {
      message: "Tournaments couldn't be loaded.",
    },
    empty: 'No tournaments yet',
    filters: {
      country: 'Country',
    },
    noMatch: {
      message: 'No tournaments match the selected filters',
    },
    columns: {
      name: 'Name',
      date: 'Date',
      country: 'Country',
    },
  },
  tournamentDetail: {
    back: 'Back to tournaments',
    loading: 'Loading the tournament',
    error: {
      message: "The tournament couldn't be loaded.",
    },
    missing: "This tournament doesn't exist",
    date: 'Date',
    venue: 'Venue',
    opensMap: 'opens Google Maps in a new tab',
    country: 'Country',
    results: {
      heading: 'Results',
      loading: 'Loading results',
      error: {
        message: "The results couldn't be loaded.",
      },
      empty: 'No results yet',
      place: 'Place',
      player: 'Player',
      nationality: 'Nationality',
      points: 'Points',
    },
  },
  countries: {
    CZ: 'Czechia',
    DE: 'Germany',
    HU: 'Hungary',
    PL: 'Poland',
    NL: 'Netherlands',
    GB: 'United Kingdom',
    FR: 'France',
  },
  cookies: {
    label: 'Personalization',
    title: 'Cookie policy',
    prompt:
      'Remember your language on this device? You can change your choice in the footer.',
    accept: 'Accept',
    decline: 'Decline',
    technicalTitle: 'Always on (technical)',
    technicalLabel: 'Your personalization choice.',
    technical:
      "We remember in your browser's storage whether you accepted or declined, until you change your choice or clear this site's data.",
    sentryLabel: 'Fixing problems.',
    sentry:
      'From the moment you open the app, even if you decline, an outside monitoring service (Sentry) receives error reports, performance data, logs and a record of each visit. These include your IP address, browser details, the pages you open (with any filters) and the page that brought you here. They may also include your time zone, clicks, key presses (never what you type) and network requests. The service keeps them for up to 90 days, but gives no time limit for visit records.',
    reloadLabel: 'Page reloads.',
    reload:
      "If a page of the app fails to load, we reload it once. A temporary note in your browser's storage stops it from reloading again and again, and is removed when you close the tab.",
    unavailable:
      "If your browser can't save your settings, changes apply only until you reload the page. Older settings may then return. To remove them, clear this site's data in your browser.",
    preferenceTitle: 'Optional (personalization)',
    preferenceLabel: 'Your language.',
    preference:
      "If you accept, we save your language in your browser's storage until you decline or clear this site's data. You can switch languages at any time, whatever you choose.",
    accepted: 'You accepted personalization.',
    declined: 'You declined personalization.',
    close: 'Close',
  },
  footer: {
    legal: '© {{year}} Ricochet App',
  },
  errors: {
    rootContainerNotFound: 'Root container not found',
    unexpectedTitle: 'Something went wrong',
    unexpectedDescription:
      'An unexpected error occurred. Reloading the page usually fixes this.',
    reload: 'Reload page',
  },
} as const;

export default en;
