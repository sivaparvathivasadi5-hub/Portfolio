import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/App.jsx'
import '@/i18n/index.js'
import '@/styles.css'
import { initializeErrorMonitoring } from '@/services/errorMonitoring.js'

void initializeErrorMonitoring().catch((error) => {
  console.error('Error monitoring initialization failed.', error)
})
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
