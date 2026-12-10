import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const permissions = [...readFileSync(path.resolve('src/auth/designerPermissions.ts'), 'utf8').matchAll(/\w+: '(designer\.[^']+)'/g)].map(row => row[1]);
for (const language of ['de', 'en', 'fr', 'es', 'it', 'ar']) {
  for (const width of [1440, 1024, 390]) {
    test(`${language} documentation at ${width}px: topics, contents, direct links and recovery`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript(language => localStorage.setItem('pvad_locale', language), language);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/api/**', route => {
        const pathname = new URL(route.request().url()).pathname;
        let body: unknown = [];
        if (pathname.endsWith('/auth/me')) body = {
          id: 'docs-review-user', username: 'synthetic', email: 'synthetic@example.test', displayName: 'Docs Review',
          roles: ['Editor'], permissions, accountCapabilities: [],
          organizations: [{ id: 'docs-review-org', name: 'Synthetic', slug: 'synthetic' }], activeOrganizationId: 'docs-review-org', lastLoginAt: null,
        };
        else if (pathname.endsWith('/auth/csrf')) body = { token: 'synthetic-docs-csrf' };
        else if (pathname.endsWith('/releases')) body = { releases: [], readVersions: [] };
        else if (pathname.endsWith('/notifications/unread-count')) body = { unread: 0 };
        else if (pathname.endsWith('/notifications')) body = { items: [], total: 0 };
        return route.fulfill({ json: body });
      });
      await page.goto('http://127.0.0.1:5196/docs');
      await expect(page.locator('.dw-card')).toHaveCount(6);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
      const docs = JSON.parse(readFileSync(path.resolve(`src/locales/${language}/docs.json`), 'utf8'));
      // Drain initial navigation/vitals telemetry before measuring search typing.
      // Opening a result changes the hash and legitimately records navigation.
      await page.evaluate(async () => {
        const telemetry = (window as unknown as { __pvadBrowserTelemetry?: { stopVitals: () => void; flush: () => Promise<void> } }).__pvadBrowserTelemetry;
        telemetry?.stopVitals();
        await telemetry?.flush();
      });
      await page.waitForLoadState('networkidle');
      const searchRequests: string[] = [];
      const recordSearchRequest = (request: import('@playwright/test').Request) => {
        if (new URL(request.url()).pathname.startsWith('/api/')) searchRequests.push(request.url());
      };
      page.on('request', recordSearchRequest);
      await page.locator('.dw-search-trigger').click();
      const searchInput = page.locator('[data-docs-search] [role="combobox"]');
      await expect(searchInput).toBeFocused();
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await expect(page.locator('.cmdk-dialog')).toHaveCount(0);
      await searchInput.fill('zzzzNoMatchingDocumentation');
      await expect(page.locator('.dw-search-message')).toHaveText(docs.search.noResults);
      await searchInput.fill('text');
      const firstActive = await searchInput.getAttribute('aria-activedescendant');
      await searchInput.press('ArrowDown');
      await expect(searchInput).not.toHaveAttribute('aria-activedescendant', firstActive!);
      await searchInput.fill('style.fontSize');
      await expect(page.locator('[data-docs-search] [role="option"]').first().locator('strong')).toHaveText('style.fontSize');
      await page.screenshot({ path: test.info().outputPath(`docs-search-${language}-${width}.png`), fullPage: false });
      expect(searchRequests).toEqual([]);
      page.off('request', recordSearchRequest);
      await searchInput.press('Enter');
      await expect(page.locator('[data-docs-search]')).toHaveCount(0);
      await expect(page.locator('.dw-property-match')).toHaveAttribute('id', 'docs-property-text-style.fontSize');
      await expect(page.locator('.dw-property-match')).toBeFocused();
      await page.keyboard.press('ControlOrMeta+k');
      await expect(page.locator('.cmdk-dialog')).toBeVisible();
      await page.keyboard.press('/');
      await expect(page.locator('[data-docs-search]')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.locator('.cmdk-dialog')).toHaveCount(0);
      await page.locator('.dw-breadcrumb a').click();
      await expect(page.locator('.dw-card')).toHaveCount(6);
      await expect(page).not.toHaveURL(/docsProperty/);
      await page.locator('.dw-start a').click();
      await expect(page.locator('article > section')).toHaveAttribute('id', 'quick-start');
      await expect(page.locator('.dw-article-summary')).toHaveText(docs.articles['quick-start'].summary);
      await expect(page.locator('.dw-guide-part h3')).toHaveText(docs.articles['quick-start'].parts.map((part: { title: string }) => part.title));
      await expect(page.locator('[role="tab"] bdi')).toHaveText(['JSON', 'C#']);
      await expect(page.locator('[role="tab"] bdi').last()).toHaveAttribute('dir', 'ltr');
      await expect(page.locator('.docs-reference-body')).toHaveCount(0);
      const titleBounds = await page.locator('.dw-title').boundingBox();
      expect(titleBounds!.y).toBeGreaterThanOrEqual(72);
      await expect(page.locator('.dw-right')).toBeVisible({ visible: width > 1100 });
      const subsection = width <= 1100 ? page.locator('.dw-mobile-bar button').last() : null;
      if (subsection) {
        await subsection.click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(subsection).toBeFocused();
        expect((await subsection.boundingBox())!.y).toBeGreaterThanOrEqual(72);
      }
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(await overflow()).toBe(false);
      await page.screenshot({ path: test.info().outputPath(`docs-${language}-${width}.png`), fullPage: false });
      if (width < 760) {
        await page.locator('.dw-mobile-bar button').first().click();
        await page.getByRole('dialog').locator('a[href="/docs#elements"]').click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
      } else await page.locator('.dw-left a[href="/docs#elements"]').click();
      await page.locator('.dw-element-links a[href="/docs#element-text"]').click();
      await expect(page.locator('#element-text')).toBeAttached();
      await expect(page.locator('#element-text [role="tab"]')).toHaveCount(4);
      const contentsDrawer = width <= 1100;
      if (contentsDrawer) await page.locator('.dw-mobile-bar button').last().click();
      await page.locator(contentsDrawer ? '[role="dialog"]' : '.dw-right').locator('a[href="/docs#elements--example-text"]').click();
      await expect(page.locator('#elements--example-text')).toBeAttached();
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      await page.goBack();
      await expect(page.locator('#element-text [role="tab"]')).toHaveCount(4);
      await page.goForward();
      await expect(page.locator('#elements--example-text')).toBeAttached();
      await expect(page.locator('.dw-notice')).toHaveCount(0);

      const tabs = page.locator('#element-text [role="tab"]');
      await tabs.first().focus(); await page.keyboard.press('End');
      await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Home'); await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
      await page.locator('#element-text').getByRole('tab', { name: 'JSON', exact: true }).click();
      await expect(page.locator('#element-text pre')).toHaveAttribute('dir', 'ltr');
      expect(JSON.parse(await page.locator('#element-text pre code').innerText()).pages[0].elements[0].type).toBe('text');
      await tabs.first().click();
      await page.evaluate(async () => {
        const { useEditorStore } = await import('/src/store.ts');
        useEditorStore.getState().setCurrentTemplate({ id: 'local-docs-test', name: 'Keep this local document', category: 'test', description: '',
          pages: [{ id: 'local-page', elements: [{ id: 'local-text', type: 'text', x: 20, y: 20, width: 100, height: 20, content: 'Retain this text' }] }], sharedElements: [], data: {} });
      });
      await page.locator('#element-text').getByRole('button', { name: docs.examples.open, exact: true }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await page.getByRole('alertdialog').getByRole('button', { name: docs.examples.cancel, exact: true }).click();
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      await expect(page.locator('#element-text').getByRole('button', { name: docs.examples.open, exact: true })).toBeFocused();
      expect(await page.evaluate(async () => (await import('/src/store.ts')).useEditorStore.getState().currentTemplate?.id)).toBe('local-docs-test');
      await page.locator('.dw-reference summary').click();
      await expect(page.locator('.dw-contents a[href="/docs#elements--heading-1"]')).toBeAttached();
      expect(await overflow()).toBe(false);
      await page.locator('.dw-reference summary').click();
      await expect(page.locator('#element-text')).toBeAttached();
      await page.goto('http://127.0.0.1:5196/docs#editor-overview--guide-3');
      await expect(page.locator('.dw-guide-instructions li')).toHaveCount(0);
      await expect(page.locator('.dw-guide-part a[href*="handbook-"]')).toHaveCount(3);
      await expect(page.locator('#editor-overview--guide-3')).toHaveText(docs.articles['editor-overview'].parts[2].title);
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      expect(await overflow()).toBe(false);
      await page.screenshot({ path: test.info().outputPath(`docs-precision-${language}-${width}.png`), fullPage: false });
      const handbookCard = page.locator('.dw-handbook-card').last();
      await expect(handbookCard).toHaveAttribute('target', '_blank');
      await expect(handbookCard).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(handbookCard.locator('.dw-handbook-action')).toContainText(docs.article.handbookOpen);
      await expect(handbookCard).toHaveAttribute('aria-label', docs.article.handbookOpenNewTab.replace('{{title}}', docs.articles['editor-overview'].parts[2].title));
      expect(new URL((await handbookCard.getAttribute('href'))!).searchParams.get('lang')).toBe(language);
      await handbookCard.focus();
      await expect(handbookCard).toBeFocused();
      await handbookCard.screenshot({ path: test.info().outputPath(`handbook-card-${language}-${width}.png`) });

      await page.goto('http://127.0.0.1:5196/docs#document-ops--guide-1');
      await expect(page.locator('.dw-guide-instructions li')).toHaveCount(0);
      await expect(page.locator('.dw-guide-part a[href*="handbook-"]')).toHaveCount(3);
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      expect(await overflow()).toBe(false);
      await page.goto('http://127.0.0.1:5196/docs#json-to-csharp--guide-3');
      await expect(page.locator('.dw-guide-instructions li')).toHaveCount(0);
      await expect(page.locator('.dw-guide-part a[href*="handbook-"]')).toHaveCount(3);
      await expect(page.locator('h1')).toHaveText(docs.sections['json-to-csharp']);
      await expect(page.locator('h1 bdi')).toHaveText('C#');
      await expect(page.locator('h1 bdi')).toHaveAttribute('dir', 'ltr');
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      expect(await overflow()).toBe(false);
      await page.screenshot({ path: test.info().outputPath(`docs-code-workflow-${language}-${width}.png`), fullPage: false });
      await page.goto('http://127.0.0.1:5196/docs#import-export--guide-2');
      await expect(page.locator('.dw-guide-instructions li')).toHaveCount(0);
      await expect(page.locator('.dw-guide-part a[href*="handbook-"]')).toHaveCount(3);
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      expect(await overflow()).toBe(false);
      await page.goto('http://127.0.0.1:5196/docs#document-ops--guide-3');
      await expect(page.locator('.dw-workflow-links a[href="/pdf/viewer"]')).toHaveText(docs.workflowLinks.viewer);
      await expect(page.locator('.dw-workflow-links a[href="/pdf/e-invoice"]')).toHaveText(docs.workflowLinks.einvoice);
      await page.goto('http://127.0.0.1:5196/docs#migrations--guide-2');
      await expect(page.locator('.dw-workflow-links a')).toHaveAttribute('href', '/pdf/migrations');
      await page.goto('http://127.0.0.1:5196/docs#documentation-map--guide-3');
      await expect(page.locator('.dw-guide-instructions li')).toHaveCount(0);
      await expect(page.locator('.dw-guide-part a[href*="handbook-"]')).toHaveCount(2);
      await expect(page.locator('.dw-workflow-links a')).toHaveAttribute('href', /\/licenses$/);
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      expect(await overflow()).toBe(false);
      await page.screenshot({ path: test.info().outputPath(`docs-license-workflow-${language}-${width}.png`), fullPage: false });
      await page.goto('http://127.0.0.1:5196/docs#data-binding-render');
      await expect(page.locator('#data-binding-render')).toBeAttached();
      await expect(page.locator('.dw-reference')).toHaveAttribute('open', '');
      await expect(page.locator('.dw-notice')).toHaveCount(0);
      await page.goto('http://127.0.0.1:5196/docs#%E0%A4%A');
      await expect(page.locator('.dw-notice')).toBeVisible();
      await page.locator('.dw-notice a').click();
      await expect(page.locator('.dw-card')).toHaveCount(6);
      expect(errors).toEqual([]);
    });
  }
}
