import { useEffect, useRef, useState } from 'react';
import PdfPreview from './PdfPreview';
import { useDesignerAuth } from '@/auth/DesignerAuthGate';
import { designerPermissions, hasDesignerPermission, hasAccountCapability } from '@/auth/designerPermissions';
import { allElements, engines, errorMessage, importImage, labels, recognizedText, type Engine, type ImportResult } from './model';

type Tab = 'pdf' | 'overlay' | 'text' | 'json';
type Run = { status: 'idle' | 'running' | 'success' | 'error' | 'cancelled'; result?: ImportResult; error?: string; pdf?: string; pdfError?: string; previewing?: boolean };
const empty = (): Record<Engine, Run> => ({ image: { status: 'idle' }, ocr: { status: 'idle' } });
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const statusLabels = { idle: 'Noch nicht getestet', running: 'Import läuft …', success: 'Import erfolgreich', error: 'Import fehlgeschlagen', cancelled: 'Abgebrochen' };

function ResultCard({ engine, run, fileName }: { engine: Engine; run: Run; fileName: string }) {
  const [tab, setTab] = useState<Tab>('pdf');
  const elements = run.result ? allElements(run.result.design) : [];
  const counts = elements.reduce<Record<string, number>>((result, e) => { const type = e.type ?? 'unbekannt'; result[type] = (result[type] ?? 0) + 1; return result; }, {});
  const text = run.result ? recognizedText(run.result) : '';
  const warnings = [...new Set([...(run.result?.warnings ?? []), ...((run.result?.diagnostics.warnings ?? []) as string[])])];
  return <section className="ic-card" aria-label={labels[engine]}>
    <header className="ic-card-head">
      <div className="ic-title"><span className={`ic-number ${engine}`}>{engine === 'image' ? '1' : '2'}</span><div><h2>{labels[engine]}</h2><p>{engine === 'image' ? 'Originalbild ohne Texterkennung, in nativer Bildgröße' : 'Texterkennung und Dokumentrekonstruktion (Beta)'}</p></div></div>
      <span className={`ic-status ${run.status}`} role="status">{statusLabels[run.status]}</span>
    </header>
    {run.result && <>
      <div className="ic-stats">
        <div><strong>{elements.length}</strong><span>Elemente</span></div>
        <div><strong>{(counts.text ?? 0) + (counts.richtext ?? 0)}</strong><span>Textobjekte</span></div>
        <div><strong>{counts.table ?? 0}</strong><span>Tabellen</span></div>
        <div><strong>{(run.result.elapsedMs / 1000).toFixed(1)} s</strong><span>Import inkl. Übertragung</span></div>
      </div>
      <div className="ic-tabs" role="tablist" aria-label={`${labels[engine]} Ansicht`}>
        {([['pdf', 'Ergebnis'], ['overlay', 'Erkennung'], ['text', 'Erkannter Text'], ['json', 'JSON / Diagnose']] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls={`${engine}-panel`} id={`${engine}-${id}-tab`} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      <div className="ic-panel" id={`${engine}-panel`} role="tabpanel" aria-labelledby={`${engine}-${tab}-tab`}>
        {tab === 'pdf' && (run.pdf ? <PdfPreview key={run.pdf} url={run.pdf} label={labels[engine]} /> : <div className="ic-empty"><strong>{run.previewing ? 'PDF-Vorschau wird erzeugt …' : 'PDF-Vorschau nicht verfügbar'}</strong><p>{run.pdfError ?? 'Das Import-Ergebnis bleibt in den anderen Ansichten verfügbar.'}</p></div>)}
        {tab === 'overlay' && (run.result.overlay ? <img src={run.result.overlay} alt={`${labels[engine]} – erkannte Bereiche und Begrenzungen`} /> : <div className="ic-empty">Keine Erkennungsansicht zurückgegeben.</div>)}
        {tab === 'text' && <pre className="ic-text">{text || 'Keine Textinhalte erkannt.'}</pre>}
        {tab === 'json' && <pre>{JSON.stringify({ elementTypes: counts, diagnostics: run.result.diagnostics, warnings, design: run.result.design }, null, 2)}</pre>}
      </div>
      {warnings.length > 0 && <div className="ic-warning"><strong>Hinweise des Importers</strong><ul>{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></div>}
      <footer className="ic-card-actions">
        {run.pdf && <a href={run.pdf} download={`${fileName}-${engine}.pdf`}>PDF herunterladen</a>}
        <button type="button" onClick={() => download(new Blob([JSON.stringify(run.result!.design, null, 2)], { type: 'application/json' }), `${fileName}-${engine}.json`)}>Design-JSON speichern</button>
      </footer>
    </>}
    {!run.result && <div className={`ic-empty ${run.status === 'error' ? 'ic-error' : ''}`} role={run.error ? 'alert' : undefined}>
      <span className="ic-empty-symbol">{run.status === 'error' ? '!' : run.status === 'running' ? '…' : '↥'}</span>
      <strong>{run.status === 'error' ? 'Dieser Import konnte nicht abgeschlossen werden.' : run.status === 'running' ? 'Das Bild wird verarbeitet.' : 'Bereit für dein Bild'}</strong>
      <p>{run.error ?? 'Nach dem Test erscheinen hier die rekonstruierten Inhalte.'}</p>
    </div>}
  </section>;
}

export default function ComparePage() {
  const { user } = useDesignerAuth();
  const allowed = hasAccountCapability(user, 'import.image');
  const canOcr = allowed && hasAccountCapability(user, 'image.ocr') && hasDesignerPermission(user, designerPermissions.pdfConvert);
  const [file, setFile] = useState<File | null>(null);
  const [original, setOriginal] = useState('');
  const [runs, setRuns] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('deu+eng');
  const [mode, setMode] = useState('structured');
  const [background, setBackground] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const urls = useRef<string[]>([]);
  const resetUrls = () => { urls.current.forEach(URL.revokeObjectURL); urls.current = []; };
  useEffect(() => { if (!file) { setOriginal(''); return; } const url = URL.createObjectURL(file); setOriginal(url); return () => URL.revokeObjectURL(url); }, [file]);
  useEffect(() => () => { abort.current?.abort(); resetUrls(); }, []);
  const accept = (candidate?: File) => {
    if (!candidate || busy || !allowed) return;
    if (!/\.(png|jpe?g)$/i.test(candidate.name)) { setError('Bitte ein PNG- oder JPG-Bild auswählen.'); return; }
    if (candidate.size > 25 * 1024 * 1024) { setError('Das Bild darf höchstens 25 MB groß sein.'); return; }
    resetUrls(); setFile(candidate); setRuns(empty()); setError('');
  };
  const run = async (selected: Engine[]) => {
    if (!file || busy || !allowed || selected.includes('ocr') && !canOcr) return;
    for (const engine of selected) {
      const oldPdf = runs[engine].pdf;
      if (oldPdf) { URL.revokeObjectURL(oldPdf); urls.current = urls.current.filter(url => url !== oldPdf); }
    }
    setRuns(previous => ({ ...previous, ...Object.fromEntries(selected.map(engine => [engine, { status: 'idle' }])) }));
    setError(''); setBusy(true);
    const controller = new AbortController(); abort.current = controller;
    const settings = { language, mode, background };
    for (const engine of selected) {
      if (controller.signal.aborted) break;
      setRuns(previous => ({ ...previous, [engine]: { status: 'running' } }));
      try {
        const result = await importImage(engine, file, settings, controller.signal);
        if (controller.signal.aborted) break;
        setRuns(previous => ({ ...previous, [engine]: { status: 'success', result, previewing: true } }));
        try {
          const response = await fetch('/api/templates/render-design', { method: 'POST', signal: controller.signal,
            headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result.design) });
          if (!response.ok) throw new Error(await errorMessage(response));
          const blob = await response.blob();
          if (controller.signal.aborted) break;
          if (!blob.type.includes('pdf')) throw new Error('Der Vorschau-Endpunkt hat keine PDF-Datei zurückgegeben.');
          const pdf = URL.createObjectURL(blob); urls.current.push(pdf);
          setRuns(previous => ({ ...previous, [engine]: { ...previous[engine], pdf, previewing: false } }));
        } catch (caught) {
          if (controller.signal.aborted) break;
          setRuns(previous => ({ ...previous, [engine]: { ...previous[engine], previewing: false, pdfError: caught instanceof Error ? caught.message : 'Vorschau fehlgeschlagen.' } }));
        }
      } catch (caught) {
        if (controller.signal.aborted) break;
        setRuns(previous => ({ ...previous, [engine]: { status: 'error', error: caught instanceof Error ? caught.message : 'Import fehlgeschlagen.' } }));
      }
    }
    if (controller.signal.aborted) setRuns(previous => Object.fromEntries(engines.map(engine => [engine, previous[engine].status === 'running' ? { status: 'cancelled' } : { ...previous[engine], previewing: false }])) as Record<Engine, Run>);
    setBusy(false);
  };
  return <main className="ic-app">
    <header className="ic-header"><a href="/pdf/create" aria-label="Zurück zum Designer"><img src="/brand/pvade-farbe-transparent.svg" alt="PVAD" onError={e => { e.currentTarget.style.display = 'none'; }} /></a><div><span className="ic-kicker">LOKALER VERGLEICH · ORIGINALBILD & OCR</span><h1>Welcher Bildimport passt besser?</h1><p>Vergleiche das unveränderte Bild mit der OCR-Rekonstruktion. Die frühere eigene Bildanalyse wurde entfernt.</p></div><a className="ic-back" href="/pdf/create">Zum Designer ↗</a></header>
    {!allowed && <p className="ic-error" role="alert">Dein Konto erlaubt keinen Bildimport. Bitte ein Firmenkonto mit Bildimport-Berechtigung verwenden.</p>}
    {allowed && !canOcr && <p className="ic-warning" role="status">OCR benötigt zusätzlich die Kontofunktion image.ocr und die Berechtigung zur PDF-Konvertierung. Das Einbetten bleibt verfügbar.</p>}
    <section className="ic-controls" aria-label="Bild und Testeinstellungen">
      <label className={`ic-upload ${busy ? 'disabled' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); accept(e.dataTransfer.files[0]); }}>
        <input aria-label="Bild auswählen" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" disabled={busy || !allowed} onChange={e => { accept(e.target.files?.[0]); e.target.value = ''; }} />
        {original ? <img src={original} alt="Originalbild" /> : <span className="ic-upload-icon">＋</span>}
        <div><strong>{file?.name ?? 'Bild auswählen oder hier ablegen'}</strong><span>{file ? `${(file.size / 1024).toFixed(0)} KB · Klicken zum Wechseln` : 'PNG oder JPG · maximal 25 MB'}</span></div>
      </label>
      <div className="ic-options"><label>OCR-Sprache<select disabled={busy || !canOcr} value={language} onChange={e => setLanguage(e.target.value)}><option value="deu+eng">Deutsch + Englisch</option><option value="deu">Deutsch</option><option value="eng">Englisch</option></select></label><label>OCR-Verfahren<select disabled={busy || !canOcr} value={mode} onChange={e => setMode(e.target.value)}><option value="structured">Strukturiertes Dokument</option><option value="text-background">Text + Farbflächen</option><option value="text-only">Nur Text</option></select></label><label className="ic-checkbox"><input type="checkbox" checked={background} disabled={busy || !canOcr} onChange={e => setBackground(e.target.checked)} />Originalbild als OCR-Hintergrund</label></div>
      <div className="ic-run"><button className="ic-primary" disabled={!file || busy || !canOcr} onClick={() => void run(engines)}>{busy ? 'Vergleich läuft …' : 'Beide testen'}</button><div><button disabled={!file || busy || !allowed} onClick={() => void run(['image'])}>Nur Bild einbetten</button><button disabled={!file || busy || !canOcr} onClick={() => void run(['ocr'])}>Nur OCR</button></div>{busy && <button className="ic-cancel" onClick={() => abort.current?.abort()}>Abbrechen</button>}</div>
    </section>
    {error && <p className="ic-error" role="alert">{error}</p>}
    <p className="ic-context">Beide erhalten dieselben Bilddatei-Bytes. Einbetten erhält die native Bildgröße; OCR verwendet A4 hoch als Zielgröße. Tests laufen nacheinander. Ohne Originalbild-Hintergrund siehst du die OCR-Rekonstruktion. Die OCR-Modi „Nur Text“ und „Text + Farbflächen“ passen die Seite an das Bildformat an.</p>
    {original && <details className="ic-original"><summary>Originalbild in voller Größe ansehen</summary><img src={original} alt="Hochgeladenes Original zum Vergleich" /></details>}
    <div className="ic-results">{engines.map(engine => <ResultCard key={engine} engine={engine} run={runs[engine]} fileName={file?.name.replace(/\.[^.]+$/, '') ?? 'vergleich'} />)}</div>
    <footer className="ic-footer">Die Seite verwendet die Importer der aktuell laufenden lokalen API. Kein Projekt wird gespeichert oder überschrieben. Anmeldung, Berechtigungen und Lizenzprüfung bleiben aktiv.</footer>
  </main>;
}
