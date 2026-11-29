import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@/index.css'

const root = ReactDOM.createRoot(document.getElementById('root'))
root.render(<App />)

const splash = document.getElementById('splash-screen')
if (splash) {
  requestAnimationFrame(() => {
    splash.classList.add('hidden')
    splash.addEventListener('transitionend', () => splash.remove(), { once: true })
  })
}
