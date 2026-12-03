import { PropsWithChildren } from 'react';

/** Native disclosure keeps controls mounted and provides keyboard operation. */
export function InspectorGroup({ enabled, title, initiallyOpen = false, children }: PropsWithChildren<{
  enabled: boolean;
  title: string;
  initiallyOpen?: boolean;
}>) {
  if (!enabled) return <>{children}</>;
  return <details className="editor-inspector-group" open={initiallyOpen || undefined}>
    <summary>{title}</summary>
    <div className="editor-inspector-group-content">{children}</div>
  </details>;
}
