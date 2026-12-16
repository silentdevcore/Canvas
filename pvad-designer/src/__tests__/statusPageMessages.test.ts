import { informativeServerMessage, resolveStatusAction } from '@/components/StatusPage';

// Review handoff 2026-12-16: short instructions reach the page; labels, repeats and generic phrases do not.
test.each([
  ['Contact your organization admin.', 'Access denied'],
  ['Ask an owner for the Templates permission.', 'You do not have access'],
  ['Your trial ended on 1 December 2026. Choose a plan to continue.', 'Designer subscription expired'],
])('shows the informative server message %p', (message, title) => {
  expect(informativeServerMessage(message, title)).toBe(message);
});

test.each([
  [undefined, 'Access denied'],
  ['   ', 'Access denied'],
  ['Forbidden', 'Access denied'],
  ['Trial expired', 'Designer subscription expired'],
  ['Designer subscription expired.', 'Designer subscription expired'],
  ['An unexpected error occurred.', 'Something went wrong'],
  ['One or more validation errors occurred.', 'Request could not be processed'],
])('keeps the catalog sentence instead of %p', (message, title) => {
  expect(informativeServerMessage(message, title)).toBeUndefined();
});

test('account actions are offered only with a configured account address', () => {
  const configured = (path: string) => `https://account.example.test${path}`;
  expect(resolveStatusAction('subscription', configured)).toEqual({ action: 'subscription', target: 'https://account.example.test/subscription' });
  expect(resolveStatusAction('signIn', configured)).toEqual({ action: 'signIn', target: 'https://account.example.test/login' });
  for (const action of ['subscription', 'support', 'signIn', 'account'] as const)
    expect(resolveStatusAction(action, () => null)).toEqual({ action: 'retry', target: null });
  expect(resolveStatusAction('back', () => null)).toEqual({ action: 'back', target: null });
});
