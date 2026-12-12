/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import HubSidebar from '@/components/Layout/HubSidebar';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');

test('installed app frame uses the logo navy in both the page and the manifest', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest'));
  expect(manifest.theme_color).toBe('#062D55');
  expect(read('index.html')).toContain('<meta name="theme-color" content="#062D55" />');
});

const sidebar = (props: { brand?: 'pdf' | 'spreadsheet'; title?: string }) => render(
  <MemoryRouter><HubSidebar items={[]} collapsed={false} onToggle={() => {}} {...props} /></MemoryRouter>,
);

test.each([['pdf', 'PVADP'], ['spreadsheet', 'PVADS']] as const)(
  'the phone menu head shows the %s logo from an explicit brand, not from its text title', (brand, name) => {
    const { container } = sidebar({ brand, title: 'Anything translated' });
    const head = container.querySelector('.hub-sidebar-head')!;
    expect(head.querySelector('img')).toHaveAttribute('alt', name);
    expect(head).not.toHaveTextContent('Anything translated');
  });

test('a plain title stays text, even when it reads like a product code', () => {
  const { container } = sidebar({ title: 'PVADP' });
  const head = container.querySelector('.hub-sidebar-head')!;
  expect(head.querySelector('img')).toBeNull();
  expect(head).toHaveTextContent('PVADP');
  expect(screen.queryByAltText('PVADP')).toBeNull();
});
