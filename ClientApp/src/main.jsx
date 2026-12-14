import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles/app.css'
import App from './App'

function mountGradeyApp() {
  const rootEl = document.getElementById('react-root')
  if (!rootEl) return

  let props = {}
  const propsScript = document.getElementById('gradey-props')
  if (propsScript?.textContent) {
    try {
      props = JSON.parse(propsScript.textContent)
    } catch (err) {
      console.error('Failed to parse Gradey MVC props JSON:', err)
    }
  }

  const bootstrap = {
    initialPage: rootEl.dataset.page || 'landing',
    ...props,
  }

  createRoot(rootEl).render(
    <React.StrictMode>
      <App bootstrap={bootstrap} />
    </React.StrictMode>,
  )
}

mountGradeyApp()
