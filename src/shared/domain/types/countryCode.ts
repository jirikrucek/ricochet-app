import * as z from 'zod/mini';

// The countries the app supports, as ISO 3166-1 alpha-2 codes: what a player's
// nationality and a tournament's host country can be. Adding one is deliberate: a
// migration, a flag asset, and six translations.
export const countryCodes = ['CZ', 'DE', 'HU', 'PL', 'NL', 'GB', 'FR'] as const;
export const countryCodeSchema = z.enum(countryCodes);
export type CountryCode = z.infer<typeof countryCodeSchema>;
