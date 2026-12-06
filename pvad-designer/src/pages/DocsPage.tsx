import DocsWorkspace from '@/features/docs/DocsWorkspace';
import DocumentationReference from '@/features/docs/DocumentationReference';
import GuideArticle from '@/features/docs/GuideArticle';
import { DOC_GROUPS } from '@/features/docs/navigation';

export default function DocsPage() {
  return <DocsWorkspace>{DOC_GROUPS.flatMap(group => [...group.articles]).map(id => (
    <section id={id} className="docs-section" key={id}>
      <GuideArticle id={id}><DocumentationReference id={id} /></GuideArticle>
    </section>
  ))}</DocsWorkspace>;
}
