import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App'
import { installDesignerApiFetch } from './auth/designerAuth'
import { initializeBrowserTelemetry } from '../../websites/shared/browserTelemetry.js'
import './styles/index.css'
import { installNativeProjectLaunch } from './native/nativeProjectLaunch'

installDesignerApiFetch()
installNativeProjectLaunch()
if (import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/native-project-worker.js').catch(() => {})
}
initializeBrowserTelemetry({ application: 'designer' })

// A data router, so open documents can hold navigation while they have unsaved changes (useBlocker).
// App keeps its own <Routes>; this single route only hands every address to it.
const router = createBrowserRouter([{ path: '*', element: <App /> }])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
)
