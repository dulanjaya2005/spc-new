import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Apply saved theme before first render to avoid flash
const savedUI = localStorage.getItem('manuflow_ui')
if (savedUI) {
  try {
    const { state } = JSON.parse(savedUI)
    document.documentElement.classList.toggle('dark', state?.isDark ?? true)
  } catch {
    document.documentElement.classList.add('dark')
  }
} else {
  document.documentElement.classList.add('dark')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
