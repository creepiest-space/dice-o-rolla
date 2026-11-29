import { expect, test, type Page, type TestInfo } from '@playwright/test';

interface RollCase {
  readonly notation: string;
  readonly minimum: number;
  readonly maximum: number;
  readonly components: RegExp;
}

const rollCases: readonly RollCase[] = [
  { notation: 'd4', minimum: 1, maximum: 4, components: /^d4: [1-4]$/ },
  { notation: 'd6', minimum: 1, maximum: 6, components: /^d6: [1-6]$/ },
  { notation: 'd8', minimum: 1, maximum: 8, components: /^d8: [1-8]$/ },
  { notation: 'd10', minimum: 1, maximum: 10, components: /^d10: (?:10|[1-9])$/ },
  { notation: 'd12', minimum: 1, maximum: 12, components: /^d12: (?:1[0-2]|[1-9])$/ },
  { notation: 'd20', minimum: 1, maximum: 20, components: /^d20: (?:1\d|20|[1-9])$/ },
  {
    notation: 'd%',
    minimum: 1,
    maximum: 100,
    components: /^d100: (?:[1-9]0|0) · d10: [0-9]$/,
  },
  {
    notation: 'd100',
    minimum: 1,
    maximum: 100,
    components: /^d100: (?:[1-9]0|0) · d10: [0-9]$/,
  },
  {
    notation: 'd66',
    minimum: 11,
    maximum: 66,
    components: /^d6: [1-6]0 · d6: [1-6]$/,
  },
];

test('rolls every supported die and exposes valid physical results', async ({ page }, testInfo) => {
  await page.goto('/');
  const status = page.locator('#status');
  const tray = page.locator('#tray');

  await expect(status).toHaveText('Classic throw ready');
  await expect(tray.locator('canvas')).toBeVisible();

  await rollCases.reduce(
    (previous, rollCase) => previous.then(() => verifyRoll(page, testInfo, rollCase)),
    Promise.resolve(),
  );
});

test('resizes, changes presentation settings, and clears safely', async ({ page }) => {
  await page.goto('/');
  const status = page.locator('#status');
  const canvas = page.locator('#tray canvas');

  await expect(status).toHaveText('Classic throw ready');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(canvas).toBeVisible();
  const viewport = page.viewportSize();
  const canvasBounds = await canvas.boundingBox();
  expect(viewport).not.toBeNull();
  expect(canvasBounds).not.toBeNull();
  expect(canvasBounds!.width).toBeLessThanOrEqual(viewport!.width);

  await [
    { width: 320, height: 700 },
    { width: 768, height: 900 },
    { width: 1280, height: 900 },
  ].reduce(
    (previous, size) => previous.then(() => verifyResponsiveLayout(page, size)),
    Promise.resolve(),
  );

  await page.locator('#theme').selectOption('matte');
  await expect(page.locator('#theme')).toHaveValue('matte');
  await page.locator('#preset').selectOption('calm');
  await expect(status).toHaveText('Calm throw ready');

  await page.locator('[data-notation="d10"]').click();
  await expect(status).toHaveText('Roll settled');
  await page.locator('#clear').click();
  await expect(status).toHaveText('Tray cleared');
  await expect(page.locator('#result strong')).toHaveText('—');
});

test('presents keep/drop and score results without hiding physical dice', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toHaveText('Classic throw ready');

  await page.locator('[data-notation="4d6kh3"]').click();
  await expect(page.locator('#status')).toHaveText('Roll settled');
  const keptDice = page.locator('#result span').last();
  await expect(keptDice).toContainText('(dropped)');
  await expect(keptDice).toHaveText(
    /^(?:d6: [1-6](?: \(dropped\))? · ){3}d6: [1-6](?: \(dropped\))?$/,
  );

  await page.locator('[data-notation="3d20s{1=-2,17..19=1,20=2}"]').click();
  await expect(page.locator('#status')).toHaveText('Roll settled');
  const scoredDice = page.locator('#result span').last();
  await expect(scoredDice).toHaveText(/→ (?:\+1|\+2|0|-2)/);
  const score = Number(await page.locator('#result strong').textContent());
  expect(score).toBeGreaterThanOrEqual(-6);
  expect(score).toBeLessThanOrEqual(6);
});

test('captures and replays a deterministic simulation trace', async ({ page }) => {
  await page.goto('/');
  const status = page.locator('#status');
  await expect(status).toHaveText('Classic throw ready');

  const captureAndReplay = async (view: string) => {
    await page.locator('#tray-view').selectOption(view);
    await expect(status).toHaveText('Classic throw ready');
    await expect(page.locator('#tray canvas')).toHaveCount(1);
    await page.locator('#notation').fill('6d6');
    await page.locator('#simulation-seed').fill('2026');
    await page.locator('#simulate').click();

    await expect(status).toHaveText('Simulation captured — ready to replay');
    await expect(page.locator('#trace-summary')).toHaveText(
      /^Seed 2026 · 6 dice · \d+ frames · \d+ events · \d+\.\d{2} s · \d+(?:\.\d)? (?:KiB|MiB)$/,
    );
    await expect(page.locator('#result span').last()).toHaveText(/^(?:d6: [1-6] · ){5}d6: [1-6]$/);
    await expect(page.locator('#replay')).toBeEnabled();

    await page.locator('#replay').click();
    await expect(status).toHaveText('Replay complete', { timeout: 12_000 });
    await expect(page.locator('#cancel-replay')).toBeDisabled();

    const result = await page.locator('#result span').last().textContent();
    const trace = await page.locator('#trace-summary').textContent();
    return { result, trace };
  };
  const topDown = await captureAndReplay('top-down');
  expect(await captureAndReplay('perspective')).toEqual(topDown);
  await page.locator('#notation').fill('1d20');
  await page.locator('#roll').click();
  await expect(page.locator('#result span').last()).toHaveText(/^d20: \d+$/, {
    timeout: 12_000,
  });
});

test('loads KTX2 skin variants and Web Audio sprite banks from dice-assets', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  const status = page.locator('#status');
  await expect(status).toHaveText('Classic throw ready');

  await page.locator('[data-asset-skin="amethyst"][data-notation="d20"]').click();
  await expect(page.locator('#assets')).toHaveValue('amethyst');
  await expect(status).toHaveText('Roll settled');
  await testInfo.attach('amethyst-ktx2-d20.png', {
    body: await page.locator('#tray').screenshot(),
    contentType: 'image/png',
  });

  await page.locator('[data-asset-skin="emerald"][data-notation="2d6"]').click();
  await expect(page.locator('#assets')).toHaveValue('emerald');
  await expect(status).toHaveText('Roll settled');

  await page.locator('[data-audio="true"]').click();
  await expect(page.locator('#audio')).toBeChecked();
  await expect(page.locator('#audio-surface')).toHaveValue('wood-table');
  await expect(status).toHaveText('Roll settled');
});

test('releases browser resources across repeated mount, clear, and unmount cycles', async ({
  page,
}) => {
  await installLifecycleCounters(page);
  await page.goto('/');
  const status = page.locator('#status');
  await expect(status).toHaveText('Classic throw ready');
  await expectLifecycleCounts(page, { canvases: 1, observers: 1, scheduledFrames: 0 });

  await ['calm', 'lively', 'classic'].reduce(
    (previous, preset) =>
      previous.then(async () => {
        await page.locator('#preset').selectOption(preset);
        await expect(status).toHaveText(`${capitalize(preset)} throw ready`);
        await expectLifecycleCounts(page, { canvases: 1, observers: 1, scheduledFrames: 0 });
      }),
    Promise.resolve(),
  );

  await page.locator('.shortcuts [data-notation="d20"]').click();
  await expect(status).toHaveText('Roll settled');
  await page.locator('#clear').click();
  await expect(status).toHaveText('Tray cleared');
  await expectLifecycleCounts(page, { canvases: 1, observers: 1, scheduledFrames: 0 });

  await page.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
  await expectLifecycleCounts(page, { canvases: 0, observers: 0, scheduledFrames: 0 });
});

async function verifyResponsiveLayout(
  page: Page,
  size: { readonly width: number; readonly height: number },
): Promise<void> {
  await page.setViewportSize(size);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
  const layout = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
  const selectors = [
    '#tray',
    '#roll-form',
    '.shortcuts',
    '.simulation-panel',
    '.settings',
    '.asset-cases',
  ] as const;
  const boundsBySelector = await Promise.all(
    selectors.map(async (selector) => ({
      bounds: await page.locator(selector).boundingBox(),
      selector,
    })),
  );
  for (const { bounds, selector } of boundsBySelector) {
    expect(bounds, `${selector} must be laid out at ${size.width}px`).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(size.width);
  }
}

interface LifecycleCounts {
  readonly canvases: number;
  readonly observers: number;
  readonly scheduledFrames: number;
}

async function installLifecycleCounters(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const lifecycleWindow = window as Window & {
      diceLifecycleCounts?: () => LifecycleCounts;
    };
    const scheduledFrames = new Set<number>();
    const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window);
    const nativeCancelAnimationFrame = window.cancelAnimationFrame.bind(window);
    Object.defineProperty(window, 'requestAnimationFrame', {
      configurable: true,
      value: (callback: FrameRequestCallback): number => {
        let handle = 0;
        handle = nativeRequestAnimationFrame((timestamp) => {
          scheduledFrames.delete(handle);
          callback(timestamp);
        });
        scheduledFrames.add(handle);
        return handle;
      },
    });
    Object.defineProperty(window, 'cancelAnimationFrame', {
      configurable: true,
      value: (handle: number): void => {
        scheduledFrames.delete(handle);
        nativeCancelAnimationFrame(handle);
      },
    });

    const NativeResizeObserver = window.ResizeObserver;
    let observedTargets = 0;
    class TrackedResizeObserver implements ResizeObserver {
      readonly targets: Set<Element>;
      readonly observer: ResizeObserver;

      constructor(callback: ResizeObserverCallback) {
        this.targets = new Set<Element>();
        this.observer = new NativeResizeObserver(callback);
      }

      observe(target: Element, options?: ResizeObserverOptions): void {
        if (!this.targets.has(target)) {
          this.targets.add(target);
          observedTargets += 1;
        }
        this.observer.observe(target, options);
      }

      unobserve(target: Element): void {
        if (this.targets.delete(target)) observedTargets -= 1;
        this.observer.unobserve(target);
      }

      disconnect(): void {
        observedTargets -= this.targets.size;
        this.targets.clear();
        this.observer.disconnect();
      }
    }
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      value: TrackedResizeObserver,
    });
    lifecycleWindow.diceLifecycleCounts = () => ({
      canvases: document.querySelectorAll('#tray canvas').length,
      observers: observedTargets,
      scheduledFrames: scheduledFrames.size,
    });
  });
}

async function expectLifecycleCounts(page: Page, expected: LifecycleCounts): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const lifecycleWindow = window as Window & {
          diceLifecycleCounts?: () => LifecycleCounts;
        };
        return lifecycleWindow.diceLifecycleCounts?.();
      }),
    )
    .toEqual(expected);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function verifyRoll(page: Page, testInfo: TestInfo, rollCase: RollCase): Promise<void> {
  const result = page.locator('#result');
  const tray = page.locator('#tray');

  await page.locator(`.shortcuts [data-notation="${rollCase.notation}"]`).click();
  await expect(result.locator('.result-label')).toHaveText(rollCase.notation);
  await expect(page.locator('#status')).toHaveText('Roll settled');

  const total = Number(await result.locator('strong').textContent());
  expect(Number.isInteger(total)).toBeTruthy();
  expect(total).toBeGreaterThanOrEqual(rollCase.minimum);
  expect(total).toBeLessThanOrEqual(rollCase.maximum);
  await expect(result.locator('span').last()).toHaveText(rollCase.components);

  if (rollCase.notation === 'd10' || rollCase.notation === 'd100') {
    await testInfo.attach(`${rollCase.notation}-settled.png`, {
      body: await tray.screenshot(),
      contentType: 'image/png',
    });
  }
}
