import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import LocaleProvider from '@/components/Layout/LocaleProvider';
import DesignerAuthGate from '@/auth/DesignerAuthGate';
import RequireDesignerPermission from '@/auth/RequireDesignerPermission';
import { designerPermissions } from '@/auth/designerPermissions';
import { installDesignerApiFetch } from '@/auth/designerAuth';
import ComparePage from './ComparePage';
import '@/styles/index.css';
import './compare.css';

if (!import.meta.env.DEV) throw new Error('Diese Vergleichsseite ist nur lokal im Entwicklungsserver verfügbar.');
installDesignerApiFetch();
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <LocaleProvider>
      <DesignerAuthGate>
        <RequireDesignerPermission permission={designerPermissions.pdfImport}>
          <ComparePage />
        </RequireDesignerPermission>
      </DesignerAuthGate>
    </LocaleProvider>
  </BrowserRouter>,
);
