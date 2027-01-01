import { useTranslation } from 'react-i18next';

import type { CountryCode } from '@/shared/domain/types/countryCode';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/ui/tooltip';
import { Flag } from './Flag';

// A flag only, named by the localized country name. Focusable, so the tooltip
// opens on keyboard focus as well as on hover.
export function CountryFlag({ countryCode }: { countryCode: CountryCode }) {
  const { t } = useTranslation();
  const countryName = t(`countries.${countryCode}`);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={countryName}
            // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- the tooltip trigger must take keyboard focus
            tabIndex={0}
            className="inline-flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <Flag
          countryCode={countryCode}
          aria-hidden="true"
          className="size-5 shrink-0"
        />
      </TooltipTrigger>
      <TooltipContent>{countryName}</TooltipContent>
    </Tooltip>
  );
}
