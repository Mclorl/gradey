import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';

import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ClassSelectionPage from './pages/ClassSelectionPage';
import LoadingPage from './pages/LoadingPage';
import DashboardPage from './pages/DashboardPage';
import SettingsPage from './pages/SettingsPage';

const PAGES = {
  landing: LandingPage,
  auth: AuthPage,
  'class-selection': ClassSelectionPage,
  loading: LoadingPage,
  dashboard: DashboardPage,
  settings: SettingsPage,
};

function mountReactIsland() {
  const rootEl = document.getElementById('react-root');
  if (!rootEl) return;

  const pageName = rootEl.dataset.page || 'landing';
  const PageComponent = PAGES[pageName] || LandingPage;

  let initialProps = {};
  const propsScript = document.getElementById('gradey-props');
  if (propsScript?.textContent) {
    try {
      initialProps = JSON.parse(propsScript.textContent);
    } catch (err) {
      console.error('Failed to parse Gradey MVC props JSON:', err);
    }
  }

  createRoot(rootEl).render(
    <React.StrictMode>
      <PageComponent {...initialProps} />
    </React.StrictMode>
  );
}

mountReactIsland();
