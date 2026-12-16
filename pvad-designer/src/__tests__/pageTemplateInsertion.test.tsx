/** @jest-environment jsdom */
import '@testing-library/jest-dom';
import { fireEvent, render } from '@testing-library/react';
import { PageTemplateInsertion } from '@/components/Editor/PageTemplateInsertion';
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
it('highlights and inserts at the chosen boundary, ignoring unrelated drag data', () => {
  const onInsert = jest.fn();
  const { container } = render(<PageTemplateInsertion pages={[{ id: 'one', elements: [] }, { id: 'two', elements: [] }]} onInsert={onInsert} />);
  const slots = container.querySelectorAll('[data-insertion-index]');
  expect(slots).toHaveLength(3);
  fireEvent.drop(slots[0], { dataTransfer: { types: ['text/plain'] } });
  expect(onInsert).not.toHaveBeenCalled();
  const dataTransfer = { types: ['application/x-pvad-content-block'], dropEffect: '' };
  fireEvent.dragOver(slots[2], { dataTransfer });
  expect(slots[2]).toHaveClass('is-over'); expect(dataTransfer.dropEffect).toBe('copy');
  fireEvent.drop(slots[2], { dataTransfer }); expect(onInsert).toHaveBeenCalledWith(2);
});
