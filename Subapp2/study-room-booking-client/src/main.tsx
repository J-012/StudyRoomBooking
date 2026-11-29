import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

import './index.css'
import './styles/components.css'
import './styles/layout.css'
import './styles/shared.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'

// BrowserRouter and AuthProvider supply navigation and session state to all pages.
createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>,
)
