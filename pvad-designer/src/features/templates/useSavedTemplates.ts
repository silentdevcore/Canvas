import { useCallback, useEffect, useRef, useState } from 'react';
import {
  archiveDesignerTemplate,
  DesignerTemplateApiError,
  duplicateDesignerTemplate,
  listDesignerTemplates,
  publishDesignerTemplate,
  restoreDesignerTemplate,
  updateDesignerTemplateMetadata,
  type DesignerTemplateSummary,
} from '@/services/designerTemplateApi';

export type SavedTemplateAction = 'duplicate' | 'rename' | 'publish' | 'archive' | 'restore';

export interface SavedTemplatesState {
  items: DesignerTemplateSummary[];
  loading: boolean;
  /** Message key in the gallery namespace when the list could not be loaded. */
  error: 'offline' | 'failed' | null;
  /** Id of the template an action is running for. */
  busyId: string | null;
  reload: () => void;
  run: (action: SavedTemplateAction, template: DesignerTemplateSummary, name?: string) => Promise<ActionOutcome>;
}

export interface ActionOutcome {
  ok: boolean;
  /** Message key in the gallery namespace (`saved.notice.*` or `saved.errors.*`). */
  message: string;
  name: string;
}

export function errorKey(error: unknown): string {
  if (error instanceof DesignerTemplateApiError) {
    if (error.offline) return 'saved.errors.offline';
    if (error.status === 409) return 'saved.errors.conflict';
    if (error.status === 401 || error.status === 403) return 'saved.errors.forbidden';
    if (error.status === 404) return 'saved.errors.notFound';
  }
  return 'saved.errors.failed';
}

/** Saved templates of the account (active or archived) with the actions of the list. */
export function useSavedTemplates(archived: boolean): SavedTemplatesState {
  const [items, setItems] = useState<DesignerTemplateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<SavedTemplatesState['error']>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listDesignerTemplates('', archived, controller.signal)
      .then(result => { setItems(Array.isArray(result?.items) ? result.items : []); setError(null); })
      .catch(cause => {
        if (controller.signal.aborted) return;
        setItems([]);
        setError(cause instanceof DesignerTemplateApiError && cause.offline ? 'offline' : 'failed');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [archived, generation]);

  const reload = useCallback(() => setGeneration(value => value + 1), []);

  const run = useCallback(async (action: SavedTemplateAction, template: DesignerTemplateSummary, name?: string): Promise<ActionOutcome> => {
    setBusyId(template.id);
    try {
      let resultName = template.name;
      if (action === 'duplicate') resultName = (await duplicateDesignerTemplate(template.id, name ?? template.name)).name;
      if (action === 'rename') {
        resultName = (await updateDesignerTemplateMetadata(template.id, template.revision, {
          name: (name ?? template.name).trim(),
          description: template.description,
          tags: template.tags,
        })).name;
      }
      if (action === 'publish') await publishDesignerTemplate(template.id, template.revision);
      if (action === 'archive') await archiveDesignerTemplate(template.id, template.revision);
      if (action === 'restore') await restoreDesignerTemplate(template.id, template.revision);
      reload();
      return { ok: true, message: `saved.notice.${action}`, name: resultName };
    } catch (cause) {
      if (cause instanceof DesignerTemplateApiError && cause.status === 409) reload();
      return { ok: false, message: errorKey(cause), name: template.name };
    } finally {
      if (mounted.current) setBusyId(null);
    }
  }, [reload]);

  return { items, loading, error, busyId, reload, run };
}
