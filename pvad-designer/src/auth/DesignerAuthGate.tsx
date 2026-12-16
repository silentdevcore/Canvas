import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  currentDesignerUser,
  describeDesignerAuthError,
  DesignerAuthError,
  type DesignerUser,
  exchangeCallback,
  isKnownDesignerAuthCode,
  redirectToAccount,
  shouldRedirectToAccount,
} from './designerAuth';
import { useTranslation } from 'react-i18next';
import StatusPage from '@/components/StatusPage';
import BrandLogo from '@/components/Brand/BrandLogo';
import DesignerDocumentScope from './DesignerDocumentScope';
import { readDesignerRuntimeConfig, RuntimeConfigurationError } from '@/config/runtimeConfig';
import type { PvadStatusKey } from '../../../websites/shared/statusPages';
import { recordBrowserUnknownDiagnosticMapping } from '../../../websites/shared/browserTelemetry.js';

type GateState =
  | { kind: 'loading' }
  | { kind: 'ready'; user: DesignerUser }
  | {
      kind: 'error';
      title: string;
      message: string;
      retry: boolean;
      openAccount: boolean;
      statusKey: PvadStatusKey;
      diagnosticCode?: string;
    };

interface DesignerAuthContextValue {
  user: DesignerUser;
  setUser: (user: DesignerUser) => void;
  refreshUser: () => Promise<DesignerUser>;
}

const DesignerAuthContext = createContext<DesignerAuthContextValue | null>(null);

function authStatusKey(error: DesignerAuthError): PvadStatusKey {
  if (error.offline) return 'offline';
  switch (error.code) {
    case 'PVAD_SUBSCRIPTION_CANCELLED':
    case 'PVAD_SUBSCRIPTION_INACTIVE':
    case 'PVAD_TRIAL_EXPIRED':
    case 'PVAD_GRACE_PERIOD_EXPIRED':
    case 'PVAD_ENTITLEMENT_EXPIRED':
      return 'trialExpired';
    case 'PVAD_ENTITLEMENT_MISSING':
    case 'PVAD_ENTITLEMENT_DENIED':
      return 'entitlementDenied';
    case 'PVAD_DESIGNER_ACCOUNT_DISABLED':
    case 'PVAD_DESIGNER_MEMBERSHIP_INACTIVE':
    case 'PVAD_ORGANIZATION_INACTIVE':
    case 'PVADAPI015':
    case 'PVADAPI016':
      return 'suspended';
    case 'PVAD_DESIGNER_SESSION_EXPIRED':
      return 'sessionExpired';
    case 'PVAD_API_VERSION_INCOMPATIBLE':
      return 'incompatibleVersion';
    default:
      return error.status === 403 ? 'forbidden' : 'unavailable';
  }
}

export const DesignerAuthContextProvider: React.FC<React.PropsWithChildren<{ user: DesignerUser }>> = ({
  user: initialUser,
  children,
}) => {
  const [user, setUser] = useState(initialUser);
  const value = useMemo<DesignerAuthContextValue>(() => ({
    user,
    setUser,
    refreshUser: async () => user,
  }), [user]);
  return <DesignerAuthContext.Provider value={value}>{children}</DesignerAuthContext.Provider>;
};

export function useDesignerAuth(): DesignerAuthContextValue {
  const value = useContext(DesignerAuthContext);
  if (!value)
    throw new Error('useDesignerAuth must be used inside DesignerAuthGate.');
  return value;
}

export function useOptionalDesignerAuth(): DesignerAuthContextValue | null {
  return useContext(DesignerAuthContext);
}

const DesignerAuthGate: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [state, setState] = useState<GateState>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      try {
        readDesignerRuntimeConfig();
        if (location.pathname === '/auth/callback') {
          const returnPath = await exchangeCallback();
          location.replace(returnPath);
          return;
        }
        const user = await currentDesignerUser();
        if (active) setState({ kind: 'ready', user });
      } catch (caught) {
        if (caught instanceof RuntimeConfigurationError) {
          if (location.pathname === '/auth/callback') history.replaceState({}, '', '/auth/callback');
          if (active) setState({
            kind: 'error', title: 'Designer configuration unavailable',
            message: caught.message, retry: true, openAccount: false, statusKey: 'unavailable',
          });
          return;
        }
        const error = caught as DesignerAuthError;
        if (shouldRedirectToAccount(location.pathname, error)) {
          await redirectToAccount();
          return;
        }
        if (!active) return;
        if (!isKnownDesignerAuthCode(error.code)) recordBrowserUnknownDiagnosticMapping();
        const presentation = describeDesignerAuthError(error);
        setState({
          kind: 'error',
          ...presentation,
          statusKey: authStatusKey(error),
          diagnosticCode: error.code,
        });
      }
    };
    void bootstrap();
    return () => { active = false; };
  }, []);

  const context = useMemo<DesignerAuthContextValue | null>(() => {
    if (state.kind !== 'ready') return null;
    return {
      user: state.user,
      setUser: user => setState({ kind: 'ready', user }),
      refreshUser: async () => {
        const user = await currentDesignerUser();
        setState({ kind: 'ready', user });
        return user;
      },
    };
  }, [state]);

  if (state.kind === 'ready' && context) {
    return (
      <DesignerAuthContext.Provider value={context}>
        <DesignerDocumentScope user={state.user}>{children}</DesignerDocumentScope>
      </DesignerAuthContext.Provider>
    );
  }
  if (state.kind === 'error') {
    return (
      <StatusPage
        statusKey={state.statusKey}
        title={state.title}
        message={state.message}
        diagnosticCode={state.diagnosticCode}
        primaryAction={state.retry ? 'retry' : state.openAccount ? 'account' : undefined}
      />
    );
  }
  return <DesignerAuthLoading completing={location.pathname === '/auth/callback'} />;
};

/** Slow sign-in checks offer a retry only after this delay, so fast checks never flash a button (decision S3). */
export const SLOW_SIGN_IN_MS = 10_000;

/**
 * Decision S3: the loading state already shows the header frame of the app, so the page does not jump when
 * the Designer appears. The header placeholders are decorative.
 */
export const DesignerAuthLoading: React.FC<{ completing: boolean }> = ({ completing }) => {
  const { t } = useTranslation('status');
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_SIGN_IN_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="designer-loading">
      <header className="pdf-nav ah-bar designer-status-bar">
        <span className="pdf-logo">
          <BrandLogo responsive decorative />
          <strong>Designer</strong>
        </span>
        <span className="designer-status-bar__spacer" />
        <span className="designer-loading__placeholder is-search" aria-hidden="true" />
        <span className="designer-loading__placeholder is-icon" aria-hidden="true" />
        <span className="designer-loading__placeholder is-user" aria-hidden="true" />
      </header>
      <main className="designer-loading__main" aria-busy="true">
        <section className="designer-loading__status" role="status">
          <span className="designer-loading__spinner" aria-hidden="true" />
          <h1>{completing ? t('loading.completing') : t('loading.checking')}</h1>
          <p>{t('loading.wait')}</p>
        </section>
      </main>
      <footer className="designer-loading__footer">
        {slow && (
          <p>
            {t('loading.slow')}{' '}
            <button type="button" onClick={() => location.reload()}>{t('actions.retry')}</button>
          </p>
        )}
      </footer>
    </div>
  );
};

export default DesignerAuthGate;
