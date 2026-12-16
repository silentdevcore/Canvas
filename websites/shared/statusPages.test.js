import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.window = {
  location: {
    href: 'https://company.example.test/missing',
    origin: 'https://company.example.test',
  },
};

const {
  createStatusPageModel,
  getStatusCatalog,
  getStatusDefinition,
  getStatusPresentation,
  renderStatusPage,
  statusEyebrow,
} = await import('./statusPages.ts');

test('status catalog contains unique keys and valid HTTP statuses', () => {
  const catalog = getStatusCatalog();
  assert.equal(new Set(catalog.map((entry) => entry.statusKey)).size, catalog.length);
  assert.ok(catalog.some((entry) => entry.statusKey === 'notFound' && entry.httpStatus === 404));
  assert.ok(catalog.some((entry) => entry.statusKey === 'trialExpired' && entry.httpStatus === 403));
  assert.ok(catalog.every((entry) => entry.httpStatus === null || entry.httpStatus >= 400));
});

test('unknown status keys fail closed', () => {
  assert.throws(() => getStatusDefinition('madeUp'), /Unknown PVADE status key/);
});

for (const [generation, diagnosticCode] of [['current', 'PVADAPI018'], ['legacy', 'PVADAPI018']]) {
  test(`status model preserves ${generation} diagnostics and bounded recovery fields`, () => {
    const model = createStatusPageModel('upstreamUnavailable', {
      diagnosticCode,
      correlationId: 'trace-42',
      secondaryAction: 'support',
      supportHref: '/support',
    });

    assert.equal(model.retryPolicy, 'manual');
    assert.equal(model.primaryAction, 'retry');
    assert.equal(model.secondaryAction, 'support');
    assert.equal(model.diagnosticCode, diagnosticCode);
    assert.equal(model.correlationId, 'trace-42');
    assert.equal(model.supportHref, '/support');
  });
}

test('renderer escapes customer-controlled diagnostic values', () => {
  const html = renderStatusPage('unexpected', {
    diagnosticCode: '<script>alert(1)</script>',
    correlationId: 'trace-42',
  });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /trace-42/);
});

test('renderer replaces unsafe action protocols', () => {
  const html = renderStatusPage('notFound', { homeHref: 'javascript:alert(1)' });
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /href="\/"/);
});

test('every status has a category, a tone and an icon (decision S1)', () => {
  for (const { statusKey } of getStatusCatalog()) {
    const presentation = getStatusPresentation(statusKey);
    assert.ok(presentation.categoryLabel, statusKey);
    assert.ok(['wait', 'fix', 'stop'].includes(presentation.tone), statusKey);
    assert.ok(presentation.icon.length > 0, statusKey);
  }
  assert.equal(getStatusPresentation('notFound').tone, 'wait');
  assert.equal(getStatusPresentation('trialExpired').tone, 'fix');
  assert.equal(getStatusPresentation('offline').tone, 'stop');
  assert.equal(statusEyebrow('Page', 404), 'Page · 404');
  assert.equal(statusEyebrow('Connection', null), 'Connection');
});

test('renderer shows the logo, eyebrow and folded diagnostics instead of the old text badge (S1, S4)', () => {
  const html = renderStatusPage('trialExpired', {
    product: 'PVADE Account',
    diagnosticCode: 'PVAD_TRIAL_EXPIRED',
    logo: '<img class="pvade-logo pvad-status-header__logo" src="/logo.svg" alt="">',
  });
  assert.doesNotMatch(html, /pvad-status-page__mark/);
  assert.match(html, /class="pvade-logo pvad-status-header__logo"/);
  assert.match(html, /pvad-status-header__product">Account</);
  assert.match(html, /class="pvad-status-page__code">Subscription · 403</);
  assert.match(html, /pvad-status-page--fix/);
  assert.match(html, /<details class="pvad-status-page__diagnostic"><summary>Technical details for support<\/summary>/);
});

test('renderer uses the site chrome a caller passes and keeps legal links in the slim footer (S5)', () => {
  const chrome = renderStatusPage('notFound', { header: '<header class="co-header">H</header>', footer: '<footer class="co-footer">F</footer>' });
  assert.match(chrome, /<header class="co-header">H<\/header>/);
  assert.match(chrome, /<footer class="co-footer">F<\/footer>/);
  assert.doesNotMatch(chrome, /pvad-status-header/);

  const slim = renderStatusPage('notFound', {
    legalLinks: [{ label: 'Terms', href: 'https://company.example.test/terms.html' }, { label: '<b>x</b>', href: 'javascript:alert(1)' }],
  });
  assert.match(slim, /<nav class="pvad-status-footer__legal" aria-label="Legal"><a href="https:\/\/company.example.test\/terms.html">Terms<\/a>/);
  assert.doesNotMatch(slim, /javascript:|<b>x<\/b>/);
});

test('popular links are escaped and limited to allowed origins (S5)', () => {
  const html = renderStatusPage('notFound', {
    links: [
      { title: 'Docs <i>', text: 'Guides', href: 'https://docs.example.test/' },
      { title: 'Pricing', href: '/pricing.html' },
    ],
    allowedOrigins: 'https://docs.example.test',
  });
  assert.match(html, /pvad-status-page__content has-links/);
  assert.match(html, /<nav class="pvad-status-links" aria-label="Popular pages">/);
  assert.match(html, /Docs &lt;i&gt;/);
  assert.match(html, /href="https:\/\/docs.example.test\/"/);
  assert.match(html, /href="https:\/\/company.example.test\/pricing.html"/);
});
