import { PropsWithChildren } from 'react';

/**
 * Native disclosure keeps controls mounted and provides keyboard operation. A collapsed group
 * shows `summary` beside its title so the most important values stay visible.
 */
export function InspectorGroup({ enabled, title, initiallyOpen = false, summary, children }: PropsWithChildren<{
  enabled: boolean;
  title: string;
  initiallyOpen?: boolean;
  summary?: string;
}>) {
  if (!enabled) return <>{children}</>;
  return <details className="editor-inspector-group" open={initiallyOpen || undefined}>
    <summary><span>{title}</span>{summary && <span className="editor-inspector-group-summary">{summary}</span>}</summary>
    <div className="editor-inspector-group-content">{children}</div>
  </details>;
}
