import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import i18n from '@/lib/i18n';
import { supportedLanguages } from '@/locales/languages';
import { CookiePolicy } from './CookiePolicy';

describe('CookiePolicy', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en');
  });

  async function openPolicyIn(language: string) {
    await i18n.changeLanguage(language);
    render(<CookiePolicy />);
    fireEvent.click(screen.getByRole('button'));
    return screen.findByRole('dialog');
  }

  it.each(supportedLanguages)(
    'names Sentry once and no storage key in %s',
    async (language) => {
      const policy = await openPolicyIn(language);

      expect(policy.textContent.match(/Sentry/g)).toHaveLength(1);
      expect(policy.textContent).not.toMatch(
        /tanstack_router_reload|i18nextLng/,
      );
    },
  );

  it('labels each use under its heading', async () => {
    const policy = await openPolicyIn('en');

    expect(
      Array.from(
        policy.querySelectorAll('h2, strong'),
        (element) => element.textContent,
      ),
    ).toEqual([
      'Cookie policy',
      'Always on (technical)',
      'Your personalization choice.',
      'Page reloads.',
      'Fixing problems.',
      'Optional (personalization)',
      'Your language.',
    ]);
  });
});
