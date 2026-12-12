/** @jest-environment jsdom */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { serialize, deserialize } from 'node:v8';
import { useEditorStore, DEFAULT_PAGE_SETTINGS } from '@/store';
import { WorkspaceHistory } from '@/components/Editor/WorkspaceHistory';
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
globalThis.structuredClone = <T,>(value: T): T => deserialize(serialize(value));
let id = 0;
beforeEach(() => {
 Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { randomUUID: () => `history-${++id}` } });
 useEditorStore.setState({ currentTemplate: { id: 'doc', name: 'Test', category: '', description: '', data: {}, sharedElements: [], pages: [{ id:'page', elements: [{id:'a',type:'text',x:10,y:10,width:20,height:20,content:'Before'}] }] },currentPageIndex:0, undoStack:[],redoStack:[],pageSettings:{...DEFAULT_PAGE_SETTINGS} });
});
const state = () => useEditorStore.getState();
it('jumps multiple steps in one state update and preserves action labels through undo/redo', () => {
 state().updateElement('a',{content:'After'});state().addPage();state().updatePageSettings({width:400});
 expect(state().undoStack.map(e=>e.label)).toEqual(['historyActions.editElement','historyActions.addPage','historyActions.pageSettings']);
 const listener=jest.fn();const unsubscribe=useEditorStore.subscribe(listener);
 state().goToHistory(0);expect(listener).toHaveBeenCalledTimes(1);unsubscribe();
 expect(state().currentPageIndex).toBe(0);expect(state().currentTemplate!.pages).toHaveLength(1);
 expect(state().currentTemplate!.pages[0].elements[0].content).toBe('Before');expect(state().redoStack).toHaveLength(3);
 state().goToHistory(3);expect(state().currentTemplate!.pages).toHaveLength(2);
 expect(state().currentTemplate!.pages[1].layout!.width).toBe(400);
 expect(state().undoStack.map(e=>e.label)).toEqual(['historyActions.editElement','historyActions.addPage','historyActions.pageSettings']);
 state().undo();state().redo();expect(state().undoStack.at(-1)!.label).toBe('historyActions.pageSettings');
});
it('discards the redo branch for a new element edit and does not record identical values', () => {
 state().updateElement('a',{content:'After'});state().undo();
 expect(state().redoStack).toHaveLength(1);state().updateElement('a',{content:'New branch'});
 expect(state().redoStack).toHaveLength(0);expect(state().undoStack).toHaveLength(1);
 state().updateElement('a',{content:'New branch'});expect(state().undoStack).toHaveLength(1);
 state().redo();expect(state().currentTemplate!.pages[0].elements[0].content).toBe('New branch');
});
it('keeps live pointer updates in a single named transaction', () => {
 state().snapshotHistory('historyActions.move');
 for(let x=20;x<40;x++)state().updateElement('a',{x},false);
 expect(state().undoStack).toHaveLength(1);state().undo();expect(state().currentTemplate!.pages[0].elements[0].x).toBe(10);
 state().redo();expect(state().currentTemplate!.pages[0].elements[0].x).toBe(39);
});
it('limits the complete retained timeline to 50 changes and rejects invalid jumps', () => {
 for(let x=20;x<90;x++)state().updateElement('a',{x});
 expect(state().undoStack).toHaveLength(50);state().goToHistory(0);expect(state().redoStack).toHaveLength(50);
 const current=state().currentTemplate;for(const target of [-1,51,1.5,NaN])state().goToHistory(target);
 expect(state().currentTemplate).toBe(current);state().goToHistory(50);expect(state().undoStack).toHaveLength(50);
});
it('records grouped actions once and keeps document setting changes reversible after a jump', () => {
 state().addElement({id:'b',type:'text',x:50,y:10,width:20,height:20});
 state().applyLayerAction('page',{type:'group',ids:['a','b'],name:'Offer'});
 expect(state().undoStack.at(-1)!.label).toBe('historyActions.group_group');
 expect(state().undoStack).toHaveLength(2);state().undo();
 state().updatePageSettings({metadata:{...state().pageSettings.metadata,title:'New title'}});
 expect(state().redoStack).toHaveLength(0);state().undo();expect(state().pageSettings.metadata?.title).not.toBe('New title');
});
it('renders current and future steps, jumps from the list and clears history at a document switch', () => {
 state().updateElement('a',{content:'After'});state().addPage();state().undo();
 const {container}=render(<WorkspaceHistory/>);
 expect(screen.getByText('workspaceHistory.localOnly')).toBeInTheDocument();
 expect(container.querySelector('[aria-current="step"]')!.textContent).toContain('historyActions.editElement');
 fireEvent.click(screen.getByRole('button',{name:/0\. workspaceHistory.start/}));expect(state().undoStack).toHaveLength(0);
 fireEvent.click(screen.getByRole('button',{name:/2\. historyActions.addPage/}));expect(state().currentTemplate!.pages).toHaveLength(2);
 act(()=>state().setCurrentTemplate({...state().currentTemplate!,id:'another'}));
 expect(state().undoStack).toHaveLength(0);expect(state().redoStack).toHaveLength(0);
});
it('retains live server revision and status across jumps rather than restoring old transport metadata', () => {
 const initial=state().currentTemplate!;
 useEditorStore.setState({currentTemplate:{...initial,persistence:{id:'server',revision:7,status:'Draft'}}});
 state().updateElement('a',{content:'After'});
 useEditorStore.setState({currentTemplate:{...state().currentTemplate!,persistence:{id:'server',revision:8,status:'Published'}}});
 state().undo();expect(state().currentTemplate!.persistence).toEqual({id:'server',revision:8,status:'Published'});
 useEditorStore.setState({currentTemplate:{...state().currentTemplate!,persistence:{id:'server',revision:9,status:'Published'}}});
 state().redo();expect(state().currentTemplate!.persistence!.revision).toBe(9);
 expect(state().currentTemplate!.pages[0].elements[0].content).toBe('After');
});
it('clears old history when a project opens a new server document context', () => {
 const template=state().currentTemplate!;
 useEditorStore.setState({currentTemplate:{...template,persistence:{id:'old-server',revision:2,status:'Draft'}}});
 state().updateElement('a',{content:'Edited'});
 state().openProject({...template,id:'imported'},DEFAULT_PAGE_SETTINGS);
 expect(state().undoStack).toHaveLength(0);expect(state().redoStack).toHaveLength(0);
});
