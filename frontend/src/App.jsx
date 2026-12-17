import { useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import Spaces from './pages/Spaces.jsx';
import Sessions from './pages/Sessions.jsx';
import AuthPage from './pages/AuthPage.jsx';

export default function App() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('spaces');

  return (
    <div className="app">
      <header className="topbar">
        <h1>📚 SalaLivre <span>ESTG</span></h1>
        <nav>
          <button className={tab === 'spaces' ? 'active' : ''} onClick={() => setTab('spaces')}>Espaços</button>
          <button className={tab === 'sessions' ? 'active' : ''} onClick={() => setTab('sessions')}>Sessões de estudo</button>
        </nav>
        <div className="user">
          {user ? (
            <>
              <span>Olá, {user.name.split(' ')[0]}</span>
              <button className="ghost" onClick={logout}>Sair</button>
            </>
          ) : (
            <button className={tab === 'auth' ? 'active' : ''} onClick={() => setTab('auth')}>Entrar</button>
          )}
        </div>
      </header>

      <main>
        {tab === 'spaces' && <Spaces goLogin={() => setTab('auth')} />}
        {tab === 'sessions' && <Sessions goLogin={() => setTab('auth')} />}
        {tab === 'auth' && (user ? <p className="empty">Já tens sessão iniciada.</p> : <AuthPage onDone={() => setTab('spaces')} />)}
      </main>
    </div>
  );
}
