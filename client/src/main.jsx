import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { PaymentLifecycle } from './features/payment/index.js'
import { store } from './store/index.js'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <AuthProvider>
        <App />
        <PaymentLifecycle />
      </AuthProvider>
    </Provider>
  </React.StrictMode>
)
