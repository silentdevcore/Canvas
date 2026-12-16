import assert from 'node:assert/strict';
import test from 'node:test';
import { renderStaticStatusPage } from './vitePvadVersion.js';

for (const [fileName, expectedCode] of [['404.html', '404'], ['500.html', '500'], ['maintenance.html', '503']]) {
  test(`${fileName} is a standalone, script-free status document`, () => {
    const html = renderStaticStatusPage(fileName, 'PVADE Test');
    assert.match(html, /<!doctype html>/i);
    assert.match(html, new RegExp(`class="code">(Page|Service) · ${expectedCode}<`));
    assert.match(html, /<svg class="logo"[^>]*role="img" aria-label="PVADE"/);
    assert.match(html, /PVADE Test/);
    assert.doesNotMatch(html, /<script|https?:\/\//i);
    assert.match(html, /href="\/"/);
  });
}

test('static status page product names are escaped', () => {
  const html = renderStaticStatusPage('404.html', '<script>bad</script>');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('static status pages show the inlined wordmark instead of a clipped text badge', () => {
  const html = renderStaticStatusPage('500.html', 'PVADE Designer');
  assert.doesNotMatch(html, /<b aria-hidden="true">PVADE<\/b>/);
  assert.match(html, /class="product">Designer</);
  assert.doesNotMatch(html, /xmlns=/);
});
