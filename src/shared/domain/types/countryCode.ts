import * as z from 'zod/mini';

// The countries the app supports, as ISO 3166-1 alpha-2 codes: what a player's
// nationality and a tournament's host country can be. A country is
// supported once the app has its flag; its language doesn't have to be one of the
// app's. docs/guides/deployment-guide.md lists the steps to add one.
export const countryCodes = ['CZ', 'DE', 'HU', 'PL', 'NL', 'GB', 'FR'] as const;
export const countryCodeSchema = z.enum(countryCodes);
export type CountryCode = z.infer<typeof countryCodeSchema>;
