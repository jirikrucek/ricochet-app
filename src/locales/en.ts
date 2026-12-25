const en = {
  app: {
    title: 'Ricochet App',
    bootstrapReady: 'Workspace bootstrap is ready.',
    languageLabel: 'Language',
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
  },
  players: {
    heading: 'Players',
    caption: 'List of players',
    loading: 'Loading players',
    error: {
      message: "Players couldn't be loaded.",
      retry: 'Retry',
    },
    empty: 'No players yet',
    filters: {
      all: 'All',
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
    pagination: {
      label: 'Pagination',
      previous: 'Previous',
      next: 'Next',
      summary: 'Showing {{from}}–{{to}} of {{total}}',
      pageOf: 'Page {{page}} of {{count}}',
    },
    columns: {
      surname: 'Surname',
      firstName: 'First name',
      nationality: 'Nationality',
    },
  },
  nationalities: {
    CZ: 'Czechia',
    DE: 'Germany',
    HU: 'Hungary',
    PL: 'Poland',
    NL: 'Netherlands',
    GB: 'United Kingdom',
  },
  cookies: {
    label: 'Personalization',
    title: 'Cookie policy',
    prompt:
      'Remember your language on this device? You can change your choice in the footer.',
    accept: 'Accept',
    decline: 'Decline',
    technicalTitle: 'Technical uses are always on',
    technical:
      'We keep your choice (personalization) in local storage until you change it or clear site data.',
    sentry:
      'When configured, Sentry receives error reports, performance data, logs and a record of each visit from startup, even if you decline. They include your IP address, browser details, the pages you open with any filters and the page that brought you here. They can also include your time zone, clicks, key presses (not what you type) and network requests. We use them to find and fix problems. Sentry keeps them for up to 90 days, except visit records, for which it publishes no period.',
    reload:
      'If part of the app fails to load, a marker (tanstack_router_reload) in session storage lets the page reload once without looping. It stays until you close the tab.',
    unavailable:
      'If storage fails, your latest choice or language change applies only to this page. Old settings may return on reload. Clear site data in your browser to remove them.',
    preferenceTitle: 'Optional language preference',
    preference:
      'If you accept, we save your language (i18nextLng) in local storage until you withdraw permission or clear site data. Declining deletes the saved language. You can still switch languages at any time.',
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
