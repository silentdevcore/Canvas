import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LeaveDialog } from '@/components/Editor/LeaveGuard';
import { registerSessionLeaveGuard } from '@/components/Editor/sessionLeave';
import { leftCodeDrafts } from './leftCodeDrafts';

/**
 * Code kept from "With code" workspaces left earlier in this tab (see leftCodeDrafts) belongs to the session.
 * Before signing out or switching the organization, saves still running in the background finish first; code that
 * is still not stored (a failed save, a conflict, a template not saved yet) is asked about: Stay keeps it and the
 * session, Discard goes on. Nothing is thrown away here: it goes only when the session really changes.
 */
export function KeptCodeSessionGuard() {
  const { t } = useTranslation('codeEditor');
  const [pending, setPending] = useState<{ resolve: (outcome: 'discarded' | null) => void } | null>(null);

  useEffect(() => registerSessionLeaveGuard(async () => {
    await leftCodeDrafts.settle();
    if (!leftCodeDrafts.hasUnsaved()) return 'clean';
    return new Promise<'discarded' | null>(resolve => setPending({ resolve }));
  }, 'kept'), []);

  if (!pending) return null;
  const finish = (outcome: 'discarded' | null) => {
    pending.resolve(outcome);
    setPending(null);
  };
  return createPortal(<LeaveDialog busy={false} error="" body={t('sessionLeave.keptBody')}
    discardLabel={t('sessionLeave.discardKept')} onDiscard={() => finish('discarded')} onCancel={() => finish(null)} />,
  document.body);
}
