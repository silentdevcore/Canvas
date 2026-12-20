import assert from 'node:assert/strict';
import { test } from 'node:test';
import { signedFeedConfig } from './sdk-signing-rehearsal.mjs';

test('synthetic signing rehearsal requires signatures and separate mapped feeds', () => {
  const fingerprint = 'A'.repeat(64);
  const config = signedFeedConfig(fingerprint);
  assert.match(config, /signatureValidationMode" value="require"/);
  assert.match(config, /packageSource key="sdk"><package pattern="PVAD\.\*"/);
  assert.match(config, /value="\/signed"/);
  assert.match(config, new RegExp(fingerprint + '" hashAlgorithm="SHA256" allowUntrustedRoot="false"'));
  assert.doesNotMatch(config, /allowUntrustedRoot="true"/);
  assert.throws(() => signedFeedConfig('invalid'));
  assert.throws(() => signedFeedConfig(fingerprint, 'https://external.example'));
  assert.match(signedFeedConfig(fingerprint, '/unsigned'), /value="\/unsigned"/);
});
