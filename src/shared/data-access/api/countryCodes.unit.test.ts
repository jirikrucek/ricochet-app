import { expect, it } from 'vitest';

import { Constants } from '@/db/supabase.types';
import { countryCodes } from '@/shared/domain/types/countryCode';

// The app's list mirrors the `country_code` enum. A country in only one of them
// either can't be stored or turns the list it is in into an error.
it('supports the same countries as the database', () => {
  expect([...countryCodes].sort()).toEqual(
    [...Constants.public.Enums.country_code].sort(),
  );
});
