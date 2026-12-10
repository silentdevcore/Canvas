import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiCopy } from 'react-icons/fi';

export default function DocsCode({ lang, children }: { lang?: string; children: string }) {
  const { t } = useTranslation('docs');
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    setStatus('idle');
    return () => { generation.current++; };
  }, [children]);
  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);
  const copy = async () => {
    const current = ++generation.current;
    try {
      await navigator.clipboard.writeText(children.trim());
      if (current === generation.current) setStatus('copied');
    } catch {
      if (current === generation.current) setStatus('failed');
    }
  };
  return <div className="docs-code-wrap">
    {lang && <span className="docs-code-lang" dir="ltr">{lang}</span>}
    <button type="button" className="docs-copy-btn" onClick={copy} aria-label={t('copyAriaLabel')}>
      {status === 'copied' ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}{t(status === 'copied' ? 'copied' : 'copy')}
    </button>
    <pre className="docs-code-block" dir="ltr" tabIndex={0}><code>{children.trim()}</code></pre>
    {status !== 'idle' && <p className="dw-copy-status" role={status === 'failed' ? 'alert' : 'status'}>{t(status === 'failed' ? 'examples.copyFailed' : 'copied')}</p>}
  </div>;
}
