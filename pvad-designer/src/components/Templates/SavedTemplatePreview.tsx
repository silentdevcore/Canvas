import React, { useEffect, useRef, useState } from 'react';
import { FiFileText } from 'react-icons/fi';
import { PageMiniature } from '@/components/Gallery/TemplateMiniPreview';
import { getDesignerTemplate } from '@/services/designerTemplateApi';
import type { SimpleElement } from '@/types';

interface FirstPage {
  elements: SimpleElement[];
  width?: number;
  height?: number;
}

const cache = new Map<string, Promise<FirstPage | null>>();

function firstPageOf(id: string, revision: number): Promise<FirstPage | null> {
  const key = `${id}@${revision}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = getDesignerTemplate(id)
      .then(document => {
        const template = document.designDocument?.template as { pages?: Array<{ elements?: SimpleElement[] }> } | undefined;
        const settings = document.designDocument?.pageSettings;
        return {
          elements: Array.isArray(template?.pages?.[0]?.elements) ? template.pages[0].elements : [],
          width: settings?.width,
          height: settings?.height,
        };
      })
      .catch(() => {
        cache.delete(key);
        return null;
      });
    cache.set(key, pending);
  }
  return pending;
}

interface Props {
  id: string;
  revision: number;
  width: number;
}

/** First page of a saved template, loaded once it scrolls into view. */
const SavedTemplatePreview: React.FC<Props> = ({ id, revision, width }) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<FirstPage | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const holder = holderRef.current;
    const load = () => { void firstPageOf(id, revision).then(result => { if (active) setPage(result); }); };
    if (!holder || typeof IntersectionObserver === 'undefined') {
      load();
      return () => { active = false; };
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '200px' });
    observer.observe(holder);
    return () => { active = false; observer.disconnect(); };
  }, [id, revision]);

  if (page) {
    return <PageMiniature elements={page.elements} width={width} pageWidth={page.width} pageHeight={page.height} />;
  }
  return (
    <div ref={holderRef} className={`tv-page tv-page--placeholder${page === undefined ? ' is-loading' : ''}`} style={{ width, height: Math.round(width * 1.414) }} aria-hidden="true">
      <FiFileText />
    </div>
  );
};

export default SavedTemplatePreview;
