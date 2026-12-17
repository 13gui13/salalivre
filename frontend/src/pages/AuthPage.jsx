import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';

export default function AuthPage({ onDone }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      mode === 'login'
        ? await login(form.email, form.password)
        : await register(form.name, form.email, form.password);
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
      {mode === 'register' && (
        <label>Nome<input required value={form.name} onChange={set('name')} /></label>
      )}
      <label>Email<input required type="email" value={form.email} onChange={set('email')} /></label>
      <label>Password<input required type="password" minLength={8} value={form.password} onChange={set('password')} /></label>
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'A processar…' : mode === 'login' ? 'Entrar' : 'Registar'}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Ainda não tens conta? Regista-te' : 'Já tens conta? Entra'}
      </button>
    </form>
  );
}
