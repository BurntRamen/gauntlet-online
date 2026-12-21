import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root'));
const App = React.lazy(() => import('./App'));
const AbilityPreview = React.lazy(() => import('./babylon/AbilityPreview'));
const AutoBattler = React.lazy(() => import('./autobattler/AutoBattler'));
const AutoBattlerTables = React.lazy(() => import('./autobattler/TableHub'));
const showAutoBattler = ['/autobattler', '/autobattler-cards'].includes(window.location.pathname);
const showAutoBattlerTables = window.location.pathname === '/autobattler-tables';
const showAbilityPreview = process.env.REACT_APP_ABILITY_PREVIEW === 'true' && window.location.pathname === '/ability-preview';
root.render(
  <React.StrictMode>
    <React.Suspense fallback={<p>Loading EGGS…</p>}>
      {showAutoBattlerTables ? <AutoBattlerTables /> : showAutoBattler ? <AutoBattler variant={window.location.pathname === '/autobattler-cards' ? 'cards' : 'arena'} /> : showAbilityPreview ? <AbilityPreview /> : <App />}
    </React.Suspense>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
