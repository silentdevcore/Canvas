/** @jest-environment jsdom */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MultiSelectionInspector } from '@/components/Editor/MultiSelectionInspector';
import type { SimpleElement } from '@/types';
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, params?: {count?: number; total?: number}) => params?.total ? `${key}:${params.count}/${params.total}` : key }) }));
const elements: SimpleElement[] = [
 {id:'a',type:'text',x:0,y:0,width:20,height:20,style:{fontSize:14}},
 {id:'b',type:'text',x:40,y:0,width:20,height:20,style:{fontSize:18}},
 {id:'c',type:'text',x:80,y:0,width:20,height:20,style:{fontSize:22}},
 {id:'d',type:'image',x:100,y:0,width:20,height:20},
];
const props = { elements, locked: new Set(['c']), sharedIds: new Set<string>(), fonts: ['Arial'], language: 'de', multilingual: true };
it('shows mixed values, editable subset counts and commits a complete draft only on blur', () => {
 const onAction=jest.fn();render(<MultiSelectionInspector {...props} onAction={onAction}/>);
 const size=screen.getByLabelText('multiSelection.fontSize');
 expect(size).toHaveAttribute('placeholder','multiSelection.mixed');
 expect(screen.getAllByText('multiSelection.eligible:2/4').length).toBeGreaterThan(0);
 fireEvent.change(size,{target:{value:'28'}});expect(onAction).not.toHaveBeenCalled();
 fireEvent.blur(size);expect(onAction).toHaveBeenCalledTimes(1);
 expect(onAction).toHaveBeenCalledWith({type:'property',property:'fontSize',value:28});
 expect(screen.getByText('multiSelection.distribute_x')).toBeDisabled();
});
it('cancels drafts on Escape and scopes geometry explicitly to language and page', () => {
 const onAction=jest.fn();render(<MultiSelectionInspector {...props} onAction={onAction}/>);
 const size=screen.getByLabelText('multiSelection.fontSize');fireEvent.focus(size);fireEvent.change(size,{target:{value:'32'}});
 fireEvent.keyDown(size,{key:'Escape'});fireEvent.blur(size);expect(onAction).not.toHaveBeenCalled();
 fireEvent.change(screen.getByLabelText('multiSelection.reference'),{target:{value:'page'}});
 fireEvent.click(screen.getByText('multiSelection.align_x_end'));
 expect(onAction).toHaveBeenLastCalledWith({type:'align',axis:'x',position:'end',reference:'page',language:'de'});
 fireEvent.change(screen.getByLabelText('multiSelection.positionScope'),{target:{value:'all'}});
 fireEvent.click(screen.getByText('multiSelection.align_y_start'));
 expect(onAction).toHaveBeenLastCalledWith({type:'align',axis:'y',position:'start',reference:'page',language:undefined});
});
it('disables geometry for mixed shared/page selection and hides fields when all are locked', () => {
 const {rerender}=render(<MultiSelectionInspector {...props} sharedIds={new Set(['a'])} onAction={jest.fn()}/>);
 expect(screen.getByText('multiSelection.align_x_start')).toBeDisabled();
 rerender(<MultiSelectionInspector {...props} locked={new Set(elements.map(e=>e.id))} onAction={jest.fn()}/>);
 expect(screen.queryByLabelText('multiSelection.fontSize')).not.toBeInTheDocument();
 expect(screen.getByText('multiSelection.noEditable')).toBeVisible();
});
