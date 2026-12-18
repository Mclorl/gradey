import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles/app.css'
import App from './App'

const root = document.getElementById('react-root')
if (root) {
  const bootstrap = JSON.parse(document.getElementById('gradey-props').textContent)
  createRoot(root).render(
    <React.StrictMode>
      <App bootstrap={bootstrap} />
    </React.StrictMode>,
  )
}
