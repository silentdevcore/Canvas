import { useTranslation } from 'react-i18next';
import type { CompatibilityIssue, CompatibilityReport } from '@/utils/outputCompatibility';

const LEVELS = ['simplified', 'placeholder', 'missing'] as const;

/** How the elements on the canvas end up in the chosen output (Word .docx or PDF). */
export function OutputCompatibilityPanel({ report, onSelect, selectedId }: {
  report: CompatibilityReport; selectedId: string | null; onSelect: (issue: CompatibilityIssue) => void;
}) {
  const { t } = useTranslation('editor');
  const format = report.mode === 'word' ? 'Word' : 'PDF';
  return <div className="editor-inspector-content editor-output-panel">
    <p className="editor-output-summary" role="status">
      <b>{report.native}</b>
      <span>{t('outputCompat.native', { count: report.native, format })}</span>
    </p>
    {report.issues.length === 0 && <p className="editor-output-empty">{t('outputCompat.noIssues', { format })}</p>}
    {LEVELS.map(level => {
      const issues = report.issues.filter(issue => issue.level === level);
      if (!issues.length) return null;
      return <section key={level} className={`editor-output-group is-${level}`}>
        <h4>{t(`outputCompat.levels.${level}`, { count: issues.length, format })}</h4>
        <ul>
          {issues.map(issue => <li key={issue.element.id}>
            <button type="button" aria-current={issue.element.id === selectedId ? 'true' : undefined} onClick={() => onSelect(issue)}>
              <span>{issue.element.name || issue.element.type}</span>
              <small>{issue.level === 'simplified' ? t(`outputCompat.notes.${issue.element.type}`, { defaultValue: t('outputCompat.notes.default') })
                : issue.level === 'placeholder' ? t('outputCompat.placeholderNote', { type: issue.element.type })
                : t('outputCompat.missingNote')}</small>
            </button>
          </li>)}
        </ul>
      </section>;
    })}
    <p className="editor-output-hint">{t('outputCompat.selectHint')}</p>
    {report.mode === 'word' && report.issues.length > 0 && <p className="editor-output-hint">{t('outputCompat.docxWarnings')}</p>}
  </div>;
}
