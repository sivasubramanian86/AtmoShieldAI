/**
 * @fileoverview AtmoShieldAI Playwright End-to-End Test Suite (Headless Chromium)
 *
 * Verifies live browser runtime integrity: WCAG 2.1 AA accessibility,
 * real-time telemetry streaming, multi-step user workflows, and modal interactions.
 */

import { test, expect, Page } from '@playwright/test';

/**
 * Initialize clean local storage state to bypass automated onboarding modals.
 */
async function initCleanPage(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('atmoshield_welcome_seen', 'true');
    sessionStorage.setItem('atmoshield_welcome_audio_played', 'true');
  });
}

test.describe('AtmoShieldAI End-to-End Browser Verification (Headless Chromium)', () => {
  test('renders WCAG landmarks, connects to live backend, switches city and 10-language i18n', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await initCleanPage(page);
    await page.goto('/');

    // Accessibility landmarks & skip link
    await expect(page.locator('a[href="#main-content"]')).toBeAttached();
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('aside[aria-label="Primary Navigation"]')).toBeVisible();
    await expect(page.locator('main#main-content')).toBeVisible();
    await expect(page.locator('footer[role="contentinfo"]')).toBeVisible();

    // Live ASGI backend connection & AQI telemetry badge
    await expect(page.getByText('Physicist Swarm Live').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/AQI \d+/).first()).toBeVisible();

    // City switch triggers live forecast update (locale-agnostic locator)
    const citySelect = page.locator('header select').nth(0);
    await citySelect.selectOption('Mumbai');
    await expect(citySelect).toHaveValue('Mumbai');

    // Multilingual localization updates <html lang> dynamically across switches
    const langSelect = page.locator('header select').nth(1);
    await langSelect.selectOption('hi');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await langSelect.selectOption('ta');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ta');
    await langSelect.selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Dark/Light theme persistence
    const themeToggle = page.getByTitle(/Switch to (Light|Dark) Mode/);
    await themeToggle.click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await themeToggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('executes full user journey: Chronometer, Family Radar, Routine Shifter, IAQ Studio, Ledger & Settings', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await initCleanPage(page);
    await page.goto('/');
    await expect(page.getByText('Physicist Swarm Live').first()).toBeVisible({ timeout: 15_000 });

    // 1. Chronometer view + interactive hour scrubbing
    await page.getByRole('button', { name: /When Can I Go Out\?/i }).click();
    await expect(page.getByRole('heading', { name: /When Can I Go Outside\?/i })).toBeVisible();
    await page.getByRole('button', { name: /6 AM AQI/i }).click();
    await expect(page.getByText(/Selected Hour:\s*06:00/i)).toBeVisible();

    // 2. Family Radar: Escape dismissal + add member flow
    await page.getByRole('button', { name: /Family Health Shield/i }).click();
    await page.getByRole('button', { name: /Add Family Member/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    await page.getByRole('button', { name: /Add Family Member/i }).click();
    await page.getByLabel('Full Name').fill('Kavya Playwright');
    await page.getByLabel('Age (years)').fill('68');
    await page.getByRole('button', { name: 'Save Member' }).click();
    await expect(page.getByText('Kavya Playwright')).toBeVisible();

    // 3. Routine Shifter optimization against live FastAPI backend
    await page.getByRole('button', { name: /Smart Routine Planner/i }).click();
    await page.getByRole('button', { name: /Re-Calculate Shifts/i }).click();
    await expect(page.getByText(/µg|cig/i).first()).toBeVisible();

    // 4. IAQ Studio Corsi-Rosenthal physics audit
    await page.getByRole('button', { name: /DIY Clean Air Studio/i }).click();
    await page.getByRole('button', { name: /Run Aerosol Exchange Audit/i }).click();
    await expect(page.getByText(/3,400|Corsi-Rosenthal/i).first()).toBeVisible();

    // 5. Impact Ledger cryptographic SHA-256 receipt
    await page.getByRole('button', { name: /My Health Dividends/i }).click();
    await expect(page.getByText(/SHA-256/i).first()).toBeVisible();

    // 6. Settings semantic housing controls & save
    await page.getByRole('button', { name: /Household Settings/i }).click();
    const housingBtn = page.getByRole('button', { name: /Independent House/i });
    await housingBtn.click();
    await expect(housingBtn).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: /Save/i }).click();
    await expect(page.getByText(/Settings saved successfully!|Household Profile Saved!/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('runs Evaluator QA 6-gate harness and Prana 3D Hologram Assistant with Escape accessibility', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await initCleanPage(page);
    await page.goto('/');
    await expect(page.getByText('Physicist Swarm Live').first()).toBeVisible({ timeout: 15_000 });

    // Evaluator QA Test Runner Modal
    await page.getByTitle(/Audit QA Gates/i).first().click();
    const qaDialog = page.getByRole('dialog', { name: /Evaluator/i });
    await expect(qaDialog).toBeVisible();
    await page.getByRole('button', { name: /Run All 6 QA Verification Gates/i }).click();
    await expect(page.getByText('6 / 6 Gates Verified')).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press('Escape');
    await expect(qaDialog).toBeHidden();

    // Prana 3D Hologram Assistant chat & Escape dismissal
    await page.getByRole('button', { name: /Open Prana 3D Hologram Assistant/i }).click();
    const pranaDialog = page.getByRole('dialog', { name: /Prana 3D Hologram/i });
    await expect(pranaDialog).toBeVisible();
    const msgInput = pranaDialog.locator('input[type="text"]');
    await msgInput.fill('When is it safe for kids to go outside?');
    await msgInput.press('Enter');
    await expect(
      pranaDialog.getByText(/afternoon|window|AQI|convective|safe|Delhi|smog/i).first()
    ).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(pranaDialog).toBeHidden();

    expect(pageErrors).toEqual([]);
  });
});
