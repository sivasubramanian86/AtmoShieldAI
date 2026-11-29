/**
 * @fileoverview AtmoShieldAI Frontend Unit Test Suite - 10-Language i18n Localization
 *
 * Verifies language switching, key completeness, and locale dictionary rendering
 * across English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, and Punjabi.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import React from 'react';
import { I18nProvider, useTranslation, SUPPORTED_LANGUAGES } from '../../i18n';
import { en } from '../../i18n/locales/en';
import { hi } from '../../i18n/locales/hi';
import { ta } from '../../i18n/locales/ta';
import { te } from '../../i18n/locales/te';
import { kn } from '../../i18n/locales/kn';
import { ml } from '../../i18n/locales/ml';
import { bn } from '../../i18n/locales/bn';
import { mr } from '../../i18n/locales/mr';
import { gu } from '../../i18n/locales/gu';
import { pa } from '../../i18n/locales/pa';

// Test consumer component
const TestConsumer: React.FC = () => {
  const { language, setLanguage, t, languages } = useTranslation();
  return (
    <div>
      <span data-testid="active-lang">{language}</span>
      <span data-testid="brand-title">{t.nav.brandTitle}</span>
      <span data-testid="today-title">{t.todayShield.morningSmogTrapActive}</span>
      <span data-testid="faq-title">{t.faq.title}</span>
      <span data-testid="emergency-title">{t.emergency.title}</span>
      <span data-testid="languages-count">{languages.length}</span>
      <button onClick={() => setLanguage('hi')} data-testid="btn-hi">
        Switch Hi
      </button>
      <button onClick={() => setLanguage('ta')} data-testid="btn-ta">
        Switch Ta
      </button>
      <button onClick={() => setLanguage('te')} data-testid="btn-te">
        Switch Te
      </button>
      <button onClick={() => setLanguage('bn')} data-testid="btn-bn">
        Switch Bn
      </button>
    </div>
  );
};

describe('Multilingual i18n Suite & Pan-Indian Localizations', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('initializes with default language English and updates document element', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId('active-lang').textContent).toBe('en');
    expect(screen.getByTestId('languages-count').textContent).toBe('10');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByTestId('brand-title').textContent).toBe('AtmoShield');
  });

  it('switches to Hindi and updates DOM and localStorage', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    act(() => {
      screen.getByTestId('btn-hi').click();
    });

    expect(screen.getByTestId('active-lang').textContent).toBe('hi');
    expect(localStorage.getItem('atmoshield_lang')).toBe('hi');
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByTestId('brand-title').textContent).toBe(hi.nav.brandTitle);
    expect(screen.getByTestId('faq-title').textContent).toBe(hi.faq.title);
  });

  it('switches to Tamil, Telugu, and Bengali reactively', () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    act(() => {
      screen.getByTestId('btn-ta').click();
    });
    expect(screen.getByTestId('active-lang').textContent).toBe('ta');
    expect(screen.getByTestId('brand-title').textContent).toBe(ta.nav.brandTitle);

    act(() => {
      screen.getByTestId('btn-te').click();
    });
    expect(screen.getByTestId('active-lang').textContent).toBe('te');
    expect(screen.getByTestId('brand-title').textContent).toBe(te.nav.brandTitle);

    act(() => {
      screen.getByTestId('btn-bn').click();
    });
    expect(screen.getByTestId('active-lang').textContent).toBe('bn');
    expect(screen.getByTestId('brand-title').textContent).toBe(bn.nav.brandTitle);
  });

  it('throws an error if useTranslation is called outside of I18nProvider', () => {
    // Silence error console for this assertion
    const origError = console.error;
    console.error = () => {};

    expect(() => render(<TestConsumer />)).toThrow(
      'useTranslation must be used within an I18nProvider'
    );

    console.error = origError;
  });

  it('verifies all 10 language dictionaries have zero undefined/null fields', () => {
    const allDicts = { en, hi, ta, te, kn, ml, bn, mr, gu, pa };

    for (const [code, dict] of Object.entries(allDicts)) {
      expect(dict.nav).toBeDefined();
      expect(dict.header).toBeDefined();
      expect(dict.tabNav).toBeDefined();
      expect(dict.todayShield).toBeDefined();
      expect(dict.whenToGoOut).toBeDefined();
      expect(dict.familyRadar).toBeDefined();
      expect(dict.routineShifter).toBeDefined();
      expect(dict.iaqStudio).toBeDefined();
      expect(dict.impactLedger).toBeDefined();
      expect(dict.faq).toBeDefined();
      expect(dict.emergency).toBeDefined();
      expect(dict.settings).toBeDefined();
      expect(dict.qaModal).toBeDefined();

      // Deep string validity check
      for (const [sectionKey, sectionObj] of Object.entries(dict)) {
        for (const [fieldKey, fieldVal] of Object.entries(sectionObj as Record<string, string>)) {
          expect(typeof fieldVal, `${code}.${sectionKey}.${fieldKey} must be a string`).toBe('string');
          expect((fieldVal as string).length, `${code}.${sectionKey}.${fieldKey} cannot be empty`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('supports all 10 defined language metadata entries', () => {
    expect(SUPPORTED_LANGUAGES.length).toBe(10);
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    expect(codes).toEqual(['en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa']);
  });
});
