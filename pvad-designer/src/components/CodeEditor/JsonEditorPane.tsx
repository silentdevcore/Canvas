import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import type { EditorLanguage } from './LiveCodeEditor';
import type { CodeDiagnostic } from '@/services/codeWorkspaceApi';

/** What the surrounding workspace can ask of the editor. */
export interface CodeEditorHandle {
  format: () => void;
  getValue: () => string;
  /**
   * Identifies the editor content within its undo history (Monaco's alternative version id): any edit
   * changes it, undoing back to an earlier state returns that state's id. Null before Monaco is ready.
   */
  getVersion: () => number | null;
  /** Moves the cursor to a line (and column) and scrolls it into view. */
  revealLine: (line: number, column?: number) => void;
  focus: () => void;
  /**
   * Replaces the whole content as one undoable edit. Returns false when the editor is not
   * ready, so the caller can fall back to replacing the value another way.
   */
  replaceContent: (text: string) => boolean;
}

interface Props {
  value: string;
  language: EditorLanguage;
  onChange: (value: string) => void;
  /** Cmd/Ctrl+Enter: runs C# sources; for JSON it applies the edit immediately. */
  onCsharpConvert?: (code: string) => Promise<void>;
  /** Server and local findings with a line, shown in the gutter and as squiggles. */
  markers?: readonly CodeDiagnostic[];
  readOnly?: boolean;
  onCursor?: (line: number, column: number) => void;
  /** Accessible name of the editing area. */
  label?: string;
}

const DEBOUNCE_MS = 400;

export interface JsonSyntaxDiagnostic {
  message: string;
  line: number;
  column: number;
}

function positionToLocation(raw: string, position: number) {
  const beforeError = raw.slice(0, Math.max(0, position));
  const lines = beforeError.split(/\r?\n/);
  return { line: lines.length, column: (lines[lines.length - 1]?.length ?? 0) + 1 };
}

function findUnexpectedToken(raw: string, token: string) {
  let inString = false;
  let escaped = false;
  for (let index = 0; index < raw.length; index++) {
    const character = raw[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
    } else if (character === '"') inString = true;
    else if (character === token) return index;
  }
  return 0;
}

export function getJsonSyntaxDiagnostic(raw: string): JsonSyntaxDiagnostic | null {
  try {
    JSON.parse(raw);
    return null;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    const explicitLocation = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    if (explicitLocation) {
      return { message, line: Number(explicitLocation[1]), column: Number(explicitLocation[2]) };
    }
    const positionMatch = message.match(/position\s+(\d+)/i);
    const unexpectedToken = message.match(/Unexpected token ['"](.{1})['"]/i)?.[1];
    const position = positionMatch
      ? Number(positionMatch[1])
      : unexpectedToken
        ? findUnexpectedToken(raw, unexpectedToken)
        : 0;
    return { message, ...positionToLocation(raw, position) };
  }
}

function updateJsonMarker(monaco: Monaco, model: any, raw: string) {
  const diagnostic = getJsonSyntaxDiagnostic(raw);
  monaco.editor.setModelMarkers(model, 'pvad-json', diagnostic ? [{
    startLineNumber: diagnostic.line,
    startColumn: diagnostic.column,
    endLineNumber: diagnostic.line,
    endColumn: diagnostic.column + 1,
    message: diagnostic.message,
    severity: monaco.MarkerSeverity.Error,
  }] : []);
}

const JsonEditorPane = forwardRef<CodeEditorHandle, Props>(function JsonEditorPane(
  { value, language, onChange, onCsharpConvert, markers = [], readOnly = false, onCursor, label }, ref,
) {
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingReveal = useRef<{ line: number; column: number } | null>(null);
  const onCursorRef = useRef(onCursor);
  onCursorRef.current = onCursor;
  const markersRef = useRef(markers);
  markersRef.current = markers;

  const reveal = (editor: any, line: number, column: number) => {
    editor.revealLineInCenter(line);
    editor.setPosition({ lineNumber: line, column });
    editor.focus();
    onCursorRef.current?.(line, column);
  };

  useImperativeHandle(ref, () => ({
    format: () => { editorRef.current?.getAction('editor.action.formatDocument')?.run(); },
    getValue: () => editorRef.current?.getValue() ?? value,
    getVersion: () => editorRef.current?.getModel()?.getAlternativeVersionId() ?? null,
    revealLine: (line: number, column = 1) => {
      // Monaco loads asynchronously; a jump requested before it is ready runs on mount.
      if (!editorRef.current) { pendingReveal.current = { line, column }; return; }
      reveal(editorRef.current, line, column);
    },
    focus: () => editorRef.current?.focus(),
    replaceContent: (text: string) => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (!editor || !model) return false;
      editor.pushUndoStop();
      editor.executeEdits('pvad-insert-example', [{ range: model.getFullModelRange(), text, forceMoveMarkers: true }]);
      editor.pushUndoStop();
      editor.setPosition({ lineNumber: 1, column: 1 });
      editor.focus();
      return true;
    },
  }), [value]);

  const applyMarkers = useCallback(() => {
    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (!monaco || !model) return;
    monaco.editor.setModelMarkers(model, 'pvad-workspace', markersRef.current
      .filter(item => item.line && item.line > 0)
      .map(item => ({
        startLineNumber: item.line!,
        startColumn: item.column ?? 1,
        endLineNumber: item.line!,
        endColumn: item.column ? item.column + 1 : model.getLineMaxColumn(Math.min(item.line!, model.getLineCount())),
        message: item.message,
        code: item.code,
        severity: item.severity === 'error' ? monaco.MarkerSeverity.Error
          : item.severity === 'warning' ? monaco.MarkerSeverity.Warning : monaco.MarkerSeverity.Info,
      })));
  }, [markers]);

  useEffect(() => { applyMarkers(); }, [applyMarkers]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    if (language === 'json') configureSchema(monaco); // JSON schema only in JSON mode
    if (language === 'json') updateJsonMarker(monaco, editor.getModel(), editor.getValue());
    applyMarkers();
    editor.onDidChangeCursorPosition((event: { position: { lineNumber: number; column: number } }) =>
      onCursorRef.current?.(event.position.lineNumber, event.position.column));
    if (pendingReveal.current) {
      const { line, column } = pendingReveal.current;
      pendingReveal.current = null;
      reveal(editor, line, column);
    }

    // Cmd/Ctrl+Enter → apply the edit now; for C# also run it.
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, async () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const v = editor.getValue();
      onChange(v);
      if (language !== 'json' && onCsharpConvert) await onCsharpConvert(v);
    });
  };

  const handleChange = useCallback(
    (raw: string | undefined) => {
      const v = raw ?? '';
      if (language === 'json' && monacoRef.current && editorRef.current?.getModel())
        updateJsonMarker(monacoRef.current, editorRef.current.getModel(), v);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onChange(v), DEBOUNCE_MS);
    },
    [language, onChange],
  );

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return (
    <div className="code-editor-pane">
      <div className="code-editor-monaco-wrap">
        <Editor
          defaultValue={value}
          language={language === 'json' ? 'json' : 'csharp'}
          theme="vs-dark"
          onMount={handleMount}
          onChange={handleChange}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineHeight: 20,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            tabSize: 2,
            formatOnPaste: true,
            automaticLayout: true,
            bracketPairColorization: { enabled: true },
            guides: { bracketPairs: true },
            readOnly,
            ariaLabel: label,
          }}
        />
      </div>
    </div>
  );
});

export default JsonEditorPane;

function configureSchema(monaco: Monaco) {
  monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
    validate: true,
    schemas: [
      {
        uri: 'pvad://design-schema',
        fileMatch: ['*'],
        schema: {
          type: 'object',
          required: ['pages'],
          properties: {
            id:   { type: 'string', description: 'Design ID' },
            name: { type: 'string', description: 'Document name' },
            pageSettings: {
              type: 'object',
              properties: {
                width:       { type: 'number', description: 'Page width in pt (default 595 = A4)' },
                height:      { type: 'number', description: 'Page height in pt (default 842 = A4)' },
                orientation: { type: 'string', enum: ['portrait', 'landscape'] },
                backgroundColor: { type: 'string', description: 'Hex color e.g. #ffffff' },
                margins: {
                  type: 'object',
                  properties: {
                    top: { type: 'number' }, right: { type: 'number' },
                    bottom: { type: 'number' }, left: { type: 'number' },
                  },
                },
              },
            },
            pages: {
              type: 'array',
              description: 'Array of pages',
              items: {
                type: 'object',
                required: ['id', 'elements'],
                properties: {
                  id:       { type: 'string' },
                  elements: { type: 'array', items: { $ref: '#/definitions/element' } },
                },
              },
            },
            sharedElements: {
              type: 'array',
              description: 'Elements rendered on every page',
              items: { $ref: '#/definitions/element' },
            },
          },
          definitions: {
            element: {
              type: 'object',
              required: ['id', 'type', 'x', 'y', 'width', 'height'],
              properties: {
                id:     { type: 'string' },
                type:   { type: 'string', enum: ['text','richtext','image','rect','shape','circle','line','arrow','table','chart','qrcode','barcode','signature','field','checkbox','checkmark','button','dropdown','optionlist','radio','watermark','note','draw','date','highlight','pageboundary','pagenumber','subsection','area'] },
                x:      { type: 'number', description: 'X position from page left (pt)' },
                y:      { type: 'number', description: 'Y position from page top (pt)' },
                width:  { type: 'number' },
                height: { type: 'number' },
                content:     { type: 'string' },
                htmlContent: { type: 'string', description: 'HTML for richtext elements' },
                style: {
                  type: 'object',
                  properties: {
                    fontSize:        { type: 'number' },
                    fontWeight:      { type: 'string', enum: ['normal','bold','600','700'] },
                    fontStyle:       { type: 'string', enum: ['normal','italic'] },
                    textDecoration:  { type: 'string', enum: ['none','underline','line-through'] },
                    textAlign:       { type: 'string', enum: ['left','center','right','justify'] },
                    color:           { type: 'string' },
                    backgroundColor: { type: 'string' },
                    lineHeight:      { type: 'number', description: 'CSS multiplier e.g. 1.4' },
                    letterSpacing:   { type: 'number' },
                    borderWidth:     { type: 'number' },
                    borderColor:     { type: 'string' },
                    borderStyle:     { type: 'string', enum: ['solid','dashed','dotted','none'] },
                    borderTopWidth:    { type: 'number' },
                    borderTopColor:    { type: 'string' },
                    borderTopStyle:    { type: 'string', enum: ['solid','dashed','dotted','none'] },
                    borderRightWidth:  { type: 'number' },
                    borderRightColor:  { type: 'string' },
                    borderRightStyle:  { type: 'string', enum: ['solid','dashed','dotted','none'] },
                    borderBottomWidth: { type: 'number' },
                    borderBottomColor: { type: 'string' },
                    borderBottomStyle: { type: 'string', enum: ['solid','dashed','dotted','none'] },
                    borderLeftWidth:   { type: 'number' },
                    borderLeftColor:   { type: 'string' },
                    borderLeftStyle:   { type: 'string', enum: ['solid','dashed','dotted','none'] },
                    borderRadius:    { type: 'number' },
                    rotation:        { type: 'number', description: 'Degrees' },
                    strokeWidth:     { type: 'number' },
                    opacity:         { type: 'number', minimum: 0, maximum: 1 },
                  },
                },
                hidden:   { type: 'boolean' },
                locked:   { type: 'boolean' },
                visibleExpression: { type: 'string' },
                pageScope: { type: 'string', enum: ['current','all','first','last','odd','even','range'] },
              },
            },
          },
        },
      },
    ],
  });
}
