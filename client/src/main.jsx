import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { PaymentLifecycle } from './features/payment/index.js'
import { store } from './store/index.js'
import { isVerifyCertificatePath } from './config/paths.js'
import './index.css'

const VerifyCertificatePage = lazy(() => import('./verify/VerifyCertificatePage.jsx'))

// The public certificate page stands alone: no sign-in or session is started for it.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isVerifyCertificatePath() ? (
      <Suspense fallback={null}>
        <VerifyCertificatePage />
      </Suspense>
    ) : (
      <Provider store={store}>
        <AuthProvider>
          <App />
          <PaymentLifecycle />
        </AuthProvider>
      </Provider>
    )}
  </React.StrictMode>
)
