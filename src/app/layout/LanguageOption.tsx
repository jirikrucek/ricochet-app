import { Flag } from '@/shared/ui/Flag';

type LanguageOptionProps = {
  nativeName: string;
  countryCode: string;
};

export function LanguageOption({
  nativeName,
  countryCode,
}: LanguageOptionProps) {
  return (
    <>
      <Flag
        countryCode={countryCode}
        aria-hidden="true"
        className="size-base shrink-0"
      />
      {nativeName}
    </>
  );
}
