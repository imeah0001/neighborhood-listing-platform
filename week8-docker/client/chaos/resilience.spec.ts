import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';

function compose(...args: string[]) {
  return execFileSync('docker', ['compose', ...args], {
    cwd: '..',
    encoding: 'utf8',
    timeout: 60000
  });
}

async function waitForDatabase() {
  await expect.poll(async () => {
    try {
      return (await fetch('http://127.0.0.1:3001/health', {
        signal: AbortSignal.timeout(3000)
      })).status;
    } catch { return 0; }
  }, {timeout:30000}).toBe(200);
}

test('database outage and keyboard recovery', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('article')).toHaveCount(3);

  try {
    compose('stop','db');

    await page.getByRole('button', {name:'Apply Filters'}).click();

    await expect(page.getByRole('alert')).toContainText(
      'Service Temporarily Unavailable',
      {timeout:20000}
    );

    await expect(page.getByRole('heading', {
      name:'Featured Real Estate'
    })).toBeVisible();

    await expect(page.getByLabel('Min Price')).toBeVisible();
    await expect(page.getByLabel('Property Type')).toBeVisible();

    await page.keyboard.press('Tab');

    const retry = page.getByRole('button', {
      name:'Retry Connection'
    });

    await expect(retry).toBeFocused();

    await page.screenshot({
      path:'../evidence/database-outage.png',
      fullPage:true
    });

    compose('start','db');
    await waitForDatabase();

    await page.keyboard.press('Enter');

    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByRole('article')).toHaveCount(3);
    expect(errors).toEqual([]);

    await page.screenshot({
      path:'../evidence/database-recovered.png',
      fullPage:true
    });

    console.log('PASS: Database restored without browser reload.');
    console.log('PASS: No unhandled browser errors.');

  } finally {
    compose('start','db');
    await waitForDatabase();
  }
});

test('database image corruption and fallback', async ({page}) => {
  const original = compose(
    'exec','-T','db','psql','-U','property','-d','property',
    '-Atc',"SELECT image_url FROM properties WHERE listing_key='prop-101'"
  ).trim();

  expect(original).toBeTruthy();

  try {
    compose(
      'exec','-T','db','psql','-U','property','-d','property',
      '-v','ON_ERROR_STOP=1','-c',
      "UPDATE properties SET image_url='https://broken-domain.invalid/missing-house.jpg' WHERE listing_key='prop-101'"
    );

    await page.goto('/');

    const image = page.getByRole('img', {
      name:'Illustrative exterior of a modern home'
    });

    await image.scrollIntoViewIfNeeded();

    await expect(image).toHaveAttribute(
      'src', /^data:image\/svg\+xml/
    );

    const box = await image.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width / box!.height).toBeCloseTo(16/9,1);

    await expect(page.getByRole('article')).toHaveCount(3);

    await page.screenshot({
      path:'../evidence/broken-image.png',
      fullPage:true
    });

    console.log('PASS: Fallback preserves 16:9 ratio and alt text.');

  } finally {
    execFileSync('docker', [
      'compose','exec','-T','db','psql',
      '-U','property','-d','property',
      '-v','ON_ERROR_STOP=1',
      '-v', 'original_url=' + original
    ], {
      cwd:'..',
      input:"UPDATE properties SET image_url=:'original_url' WHERE listing_key='prop-101';\n",
      encoding:'utf8'
    });
    console.log('Original image URL restored.');
  }
});
