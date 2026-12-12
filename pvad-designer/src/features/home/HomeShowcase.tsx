import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight, FiCheck, FiCheckCircle, FiShield } from 'react-icons/fi';
import { TEMPLATES } from '@/data/templates';

// Formats as offered by the import and export paths of the Designer.
// Which ones a person can use depends on the account (see account capabilities).
const IMPORT_FORMATS = ['PDF', 'DOCX', 'DOC', 'PPTX', 'ODT', 'Markdown', 'SVG', 'PNG', 'JPG', 'WebP', 'BMP', 'GIF', 'TIFF', 'XLSX', 'XLS', 'CSV'];
const EXPORT_FORMATS = ['PDF', 'DOCX', 'ODT', 'XLSX', 'HTML', 'XML', 'CSV', 'PNG', 'JPEG', 'TIFF', 'SVG', 'Markdown', 'JSON'];
const REPORT_DESIGNERS = ['RDL / SSRS', 'DevExpress', 'Syncfusion', 'ActiveReports', 'Jasper', 'Telerik', 'FastReport', 'Stimulsoft'];
const UI_LANGUAGES = 6;

const Lines: React.FC<{ widths: string[] }> = ({ widths }) => (
  <>{widths.map((width, index) => <i key={index} style={{ width }} />)}</>
);

const IllustrationEditor: React.FC<{ label: string }> = ({ label }) => (
  <div className="hs-ill hs-ill-editor" aria-hidden="true">
    <div className="hs-ill-page"><i className="is-head" /><Lines widths={['100%', '70%']} /><b>{'{{ customer.name }}'}</b><b>{'{{ total | currency }}'}</b></div>
    <div className="hs-ill-fields"><strong>{label}</strong><span>customer.name</span><span>items[ ]</span><span>total</span></div>
  </div>
);

const IllustrationWord: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="hs-ill hs-ill-word" aria-hidden="true">
    <div className="hs-ill-page"><i className="is-head is-blue" /><Lines widths={['100%', '100%', '70%', '100%']} /><sup>¹</sup></div>
    <ul>{items.map(item => <li key={item}><FiCheck />{item}</li>)}</ul>
  </div>
);

const IllustrationTrust: React.FC<{ valid: string; detail: string }> = ({ valid, detail }) => (
  <div className="hs-ill hs-ill-trust" aria-hidden="true">
    <div className="hs-ill-page"><Lines widths={['100%', '80%', '100%']} /><em>M. Muster</em></div>
    <div className="hs-ill-badge"><strong><FiCheckCircle />{valid}</strong><small>{detail}</small></div>
  </div>
);

const IllustrationMigration: React.FC = () => (
  <div className="hs-ill hs-ill-migration" aria-hidden="true">
    <div className="hs-ill-chips">{REPORT_DESIGNERS.map(name => <span key={name}>{name}</span>)}</div>
    <FiArrowRight className="hs-ill-arrow" />
    <div className="hs-ill-target">PVADE</div>
  </div>
);

const IllustrationSheet: React.FC = () => (
  <div className="hs-ill hs-ill-sheet" aria-hidden="true">
    <div className="hs-ill-formula"><b>fx</b><code>=SUMIF(B2:B9,"North",C2:C9)</code></div>
    <div className="hs-ill-grid">{Array.from({ length: 24 }, (_, index) => <i key={index} className={index < 6 ? 'is-head' : ''} />)}</div>
  </div>
);

const IllustrationLanguages: React.FC = () => (
  <div className="hs-ill hs-ill-lang" aria-hidden="true">
    <span><b>Rechnung</b> · Invoice · Facture</span>
    <span dir="rtl"><b>فاتورة</b> · العربية</span>
    <span>请求书 · Ελληνικά · हिन्दी</span>
  </div>
);

/** Product overview below the work area: what PVADE does, formats, functions, news and security. */
const HomeShowcase: React.FC = () => {
  const { t } = useTranslation('home');
  const points = (['styles', 'notes', 'changes', 'protection'] as const).map(key => t(`showcase.features.word.points.${key}`));

  const features = [
    { key: 'editor', ill: <IllustrationEditor label={t('showcase.features.editor.fields')} />, href: '/pdf/create' },
    { key: 'word', ill: <IllustrationWord items={points} />, href: '/docs' },
    { key: 'trust', ill: <IllustrationTrust valid={t('showcase.features.trust.valid')} detail={t('showcase.features.trust.detail')} />, href: '/pdf/viewer' },
    { key: 'migration', ill: <IllustrationMigration />, href: '/pdf/migrations' },
    { key: 'sheets', ill: <IllustrationSheet />, href: '/spreadsheet/create' },
    { key: 'languages', ill: <IllustrationLanguages />, href: '/docs' },
  ];

  return (
    <section className="hs-showcase" aria-labelledby="hs-showcase-title">
      <h2 className="hs-divider" id="hs-showcase-title"><span>{t('showcase.title')}</span></h2>

      <div className="hs-hero">
        <div>
          <span className="hs-eyebrow"><FiCheckCircle aria-hidden="true" />{t('showcase.eyebrow')}</span>
          <h3>{t('showcase.headline')}</h3>
          <p>{t('showcase.text')}</p>
          <div className="hs-hero-actions">
            <Link className="hs-btn is-primary" to="/pdf/template?view=catalog">{t('showcase.chooseTemplate')}</Link>
            <Link className="hs-btn" to="/docs">{t('showcase.readDocs')}</Link>
          </div>
        </div>
        <dl className="hs-stats">
          <div><dt>{TEMPLATES.length}</dt><dd>{t('showcase.stats.templates')}</dd></div>
          <div><dt>{EXPORT_FORMATS.length}</dt><dd>{t('showcase.stats.export')}</dd></div>
          <div><dt>{IMPORT_FORMATS.length}</dt><dd>{t('showcase.stats.import')}</dd></div>
          <div><dt>{UI_LANGUAGES}</dt><dd>{t('showcase.stats.languages')}</dd></div>
        </dl>
      </div>

      <div className="hs-flow">
        <div>
          <strong>{t('showcase.in')}</strong>
          <small>{t('showcase.inNote', { designers: REPORT_DESIGNERS.length })}</small>
          <ul aria-label={t('showcase.in')}>{IMPORT_FORMATS.map(format => <li key={format}>{format}</li>)}</ul>
        </div>
        <div className="hs-flow-core" aria-hidden="true"><span>PVADE</span><small>{t('showcase.core')}</small></div>
        <div>
          <strong>{t('showcase.out')}</strong>
          <ul aria-label={t('showcase.out')}>{EXPORT_FORMATS.map(format => <li key={format}>{format}</li>)}</ul>
          <small>{t('showcase.outNote')}</small>
        </div>
      </div>

      <div className="hs-features">
        {features.map(feature => (
          <article key={feature.key} className="hs-feature">
            {feature.ill}
            <div>
              <h3>{t(`showcase.features.${feature.key}.title`)}</h3>
              <p>{feature.key === 'migration' ? t('showcase.features.migration.text', { designers: REPORT_DESIGNERS.length }) : t(`showcase.features.${feature.key}.text`)}</p>
              <Link to={feature.href}>{t(`showcase.features.${feature.key}.action`)} <FiArrowRight aria-hidden="true" /></Link>
            </div>
          </article>
        ))}
      </div>

      <h2 className="hs-divider"><span>{t('showcase.news.title')}</span></h2>
      <div className="hs-news">
        {(['images', 'viewer', 'templates', 'sidebar'] as const).map(key => (
          <article key={key}>
            <span className="hs-new">{t('showcase.news.tag')}</span>
            <h3>{t(`showcase.news.${key}.title`)}</h3>
            <p>{t(`showcase.news.${key}.text`)}</p>
          </article>
        ))}
      </div>

      <div className="hs-security">
        <FiShield aria-hidden="true" />
        <div>
          <h3>{t('showcase.security.title')}</h3>
          <p>{t('showcase.security.text')}</p>
          <ul>
            {(['rights', 'approvals', 'signatures'] as const).map(key => <li key={key}><FiCheck aria-hidden="true" />{t(`showcase.security.${key}`)}</li>)}
          </ul>
        </div>
        <Link className="hs-btn is-dark" to="/docs">{t('showcase.security.action')}</Link>
      </div>
    </section>
  );
};

export default HomeShowcase;
