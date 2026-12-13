import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('loads listings and eligible sponsor', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.getByText('Pacific Coast Mortgage', {exact:true})).toBeVisible();
  await page.screenshot({
    path: '../evidence/desktop-listings.png',
    fullPage: true
  });
});

test('price filtering and URL synchronization', async ({page}) => {
  await page.goto('/');
  await page.getByLabel('Min Price', {exact:true}).selectOption('1000000');
  await page.getByRole('button', {name:'Apply Filters'}).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByText('Mid-Century Modern Villa')).toBeVisible();
  await expect(page).toHaveURL(/minPrice=1000000/);
  await page.reload();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('property type filter', async ({page}) => {
  await page.goto('/');
  await page.getByLabel('Property Type', {exact:true}).selectOption('condo');
  await page.getByRole('button', {name:'Apply Filters'}).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByText('Downtown High-Rise Loft')).toBeVisible();
});

test('empty state and reset', async ({page}) => {
  await page.goto('/');
  await page.getByLabel('Min Price', {exact:true}).selectOption('2000000');
  await page.getByRole('button', {name:'Apply Filters'}).click();
  await expect(page.getByText('No matching properties.')).toBeVisible();
  await page.getByRole('button', {name:'Reset Filters'}).click();
  await expect(page.getByRole('article')).toHaveCount(3);
});

test('favorites persist after reload', async ({page}) => {
  await page.goto('/');
  const button = page.getByRole('button', {
    name: 'Save favorite: 1428 Elm Avenue'
  });
  await expect(button).toHaveAttribute('aria-pressed','false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed','false');
});

test('responsive mobile layout', async ({page}) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(3);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth
  );
  expect(overflow).toBe(false);
  await page.screenshot({
    path:'../evidence/mobile-listings.png',
    fullPage:true
  });
});

test('accessibility: WCAG A and AA audit', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(3);
  const results = await new AxeBuilder({page})
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa'])
    .analyze();
  console.log('Axe violations:', JSON.stringify(results.violations,null,2));
  expect(results.violations).toEqual([]);
});

test('accessibility: keyboard navigation', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(3);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {
    name:'Skip to main content'
  })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Min Price', {exact:true})).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Property Type', {exact:true})).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', {
    name:'Apply Filters'
  })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {
    name:/Learn more/
  })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', {
    name:'Save favorite: 1428 Elm Avenue'
  })).toBeFocused();

  await page.keyboard.press('Space');
  await expect(page.getByRole('button', {
    name:'Save favorite: 1428 Elm Avenue'
  })).toHaveAttribute('aria-pressed','true');
});

test('broken image fallback preserves alt text', async ({page}) => {
  await page.route('**/photo-1600596542815-ffad4c1539a9*',
    route => route.abort());
  await page.goto('/');
  const image = page.getByRole('img', {
    name:'Illustrative exterior of a modern home'
  });
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveAttribute('src', /^data:image\/svg\+xml/);
});
