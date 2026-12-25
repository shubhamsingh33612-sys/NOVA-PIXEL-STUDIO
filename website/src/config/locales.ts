import type { SupportedLocale } from '../types/platform';

export interface LocaleMessages {
  readonly localeLabel: string;
  readonly exploreTools: string;
  readonly backToAllTools: string;
  readonly localOnlyStatement: string;
  readonly foundationNoticeTitle: string;
  readonly foundationNoticeBody: string;
}

export const LOCALE_CATALOG: Record<SupportedLocale, LocaleMessages> = {
  en: {
    localeLabel: 'English',
    exploreTools: 'Explore Tools',
    backToAllTools: 'All Tools',
    localOnlyStatement: 'Local-first browser architecture · No cloud photo uploads',
    foundationNoticeTitle: 'Local browser engine ready',
    foundationNoticeBody:
      'This tool module runs locally in your browser via HTML5 Canvas with its own configuration, validation contract, and lazy-loaded route—zero image uploads or simulated downloads.',
  },
};

export const AVAILABLE_LOCALES: readonly { id: SupportedLocale; label: string }[] = [
  { id: 'en', label: 'English' },
];
