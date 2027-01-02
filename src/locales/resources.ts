import en from './en';
import { defaultLanguage, type SupportedLanguage } from './languages';

/**
 * The texts in the first-load bundle: only the fallback language's, so they are
 * there at once whatever else fails to load.
 */
export const bundledResources = {
  [defaultLanguage]: { translation: en },
};

/** Loads the texts of each other language, which the build makes a file of its own. */
export const translationLoaders = {
  cs: () => import('./cs'),
  de: () => import('./de'),
  pl: () => import('./pl'),
  nl: () => import('./nl'),
  hu: () => import('./hu'),
} satisfies Record<
  Exclude<SupportedLanguage, typeof defaultLanguage>,
  () => Promise<{ default: object }>
>;
