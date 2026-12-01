import { useCallback, useEffect, useState } from 'react';
import {
  cancelMigrationApproval, listMigrationApprovals, requestMigrationApproval, type MigrationApproval,
} from '@/services/migrationApprovalsApi';

export interface MigrationApprovalsState {
  /** Newest request per framework. */
  approvals: MigrationApproval[];
  loading: boolean;
  error: string | null;
  /** `${capability}/${provider}` of the request being sent or withdrawn. */
  busyKey: string | null;
  forArea: (capability: string) => MigrationApproval[];
  request: (capability: string, provider: string, message: string) => Promise<boolean>;
  cancel: (approval: MigrationApproval) => Promise<boolean>;
}

export const approvalKey = (capability: string, provider: string) => `${capability}/${provider}`;

export function useMigrationApprovals(enabled = true): MigrationApprovalsState {
  const [approvals, setApprovals] = useState<MigrationApproval[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) { setLoading(false); return undefined; }
    let active = true;
    listMigrationApprovals()
      .then(items => { if (active) setApprovals(items); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [enabled]);

  const run = useCallback(async (key: string, operation: () => Promise<MigrationApproval>) => {
    setBusyKey(key);
    setError(null);
    try {
      const result = await operation();
      const resultKey = approvalKey(result.capability, result.provider);
      setApprovals(current => [...current.filter(item => approvalKey(item.capability, item.provider) !== resultKey), result]);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      return false;
    } finally {
      setBusyKey(null);
    }
  }, []);

  const forArea = useCallback((capability: string) =>
    approvals.filter(item => item.capability === capability), [approvals]);
  const request = useCallback((capability: string, provider: string, message: string) =>
    run(approvalKey(capability, provider), () => requestMigrationApproval(capability, provider, message)), [run]);
  const cancel = useCallback((approval: MigrationApproval) =>
    run(approvalKey(approval.capability, approval.provider), () => cancelMigrationApproval(approval.id)), [run]);

  return { approvals, loading, error, busyKey, forArea, request, cancel };
}
