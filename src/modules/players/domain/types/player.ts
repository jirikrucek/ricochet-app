import * as z from 'zod/mini';

import {
  countryCodeSchema,
  type CountryCode,
} from '@/shared/domain/types/countryCode';

// A nationality is one of the countries the app supports.
export const nationalitySchema = countryCodeSchema;
export type Nationality = CountryCode;

// Mirrors the `player_sex` enum.
export const sexes = ['male', 'female'] as const;
export const sexSchema = z.enum(sexes);
export type Sex = z.infer<typeof sexSchema>;

// A player as the app uses it. data-access/api validates what it loads against
// this schema, so a row that doesn't fit, such as one with a code
// only the database knows, is rejected instead of rendered. No surname prefix
// or suffix means the key is absent, never an empty string. No rank, for a player
// without a result that counts, means the same.
export const playerSchema = z.object({
  id: z.int(),
  firstName: z.string().check(z.minLength(1)),
  surname: z.string().check(z.minLength(1)),
  surnamePrefix: z.optional(z.string().check(z.minLength(1))),
  surnameSuffix: z.optional(z.string().check(z.minLength(1))),
  nationality: nationalitySchema,
  sex: sexSchema,
  rank: z.optional(z.int().check(z.gte(1))),
  points: z.int().check(z.gte(0)),
});
export type Player = z.infer<typeof playerSchema>;
