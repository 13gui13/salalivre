import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const fmt = (d) =>
  new Date(d).toLocaleString('pt-PT', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function NewSession({ spaces, token, onCreated }) {
  const [f, setF] = useState({ space: '', title: '', subject: '', startTime: '', endTime: '', maxParticipants: 6 });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/sessions', {
        method: 'POST',
        token,
        body: {
          ...f,
          maxParticipants: Number(f.maxParticipants),
          startTime: new Date(f.startTime).toISOString(),
          endTime: new Date(f.endTime).toISOString(),
        },
      });
      setF({ space: '', title: '', subject: '', startTime: '', endTime: '', maxParticipants: 6 });
      onCreated();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card newsession" onSubmit={submit}>
      <h3>Criar sessão de estudo</h3>
      <select required value={f.space} onChange={set('space')}>
        <option value="">Escolhe o espaço…</option>
        {spaces.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
      </select>
      <input required placeholder="Título (ex.: Revisão de Análise Matemática)" value={f.title} onChange={set('title')} />
      <input placeholder="Unidade curricular / assunto" value={f.subject} onChange={set('subject')} />
      <div className="row">
        <label>Início<input required type="datetime-local" value={f.startTime} onChange={set('startTime')} /></label>
        <label>Fim<input required type="datetime-local" value={f.endTime} onChange={set('endTime')} /></label>
        <label>Lugares<input type="number" min="2" max="50" value={f.maxParticipants} onChange={set('maxParticipants')} /></label>
      </div>
      {error && <p className="error">{error}</p>}
      <button className="primary">Criar sessão</button>
    </form>
  );
}

export default function Sessions({ goLogin }) {
  const { token, user } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [s, sp] = await Promise.all([api('/sessions'), api('/spaces')]);
      setSessions(s);
      setSpaces(sp);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(id, action) {
    try {
      action === 'delete'
        ? await api(`/sessions/${id}`, { method: 'DELETE', token })
        : await api(`/sessions/${id}/${action}`, { method: 'POST', token });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      {token ? <NewSession spaces={spaces} token={token} onCreated={load} /> : (
        <p className="empty"><button className="link" onClick={goLogin}>Entra</button> para criar ou juntar-te a sessões.</p>
      )}
      {error && <p className="error">{error}</p>}
      {!sessions && !error && <p className="muted">A carregar…</p>}
      {sessions?.length === 0 && <p className="empty">Ainda não há sessões marcadas.</p>}
      <div className="grid">
        {sessions?.map((s) => {
          const mine = user && s.createdBy?._id === user.id;
          const joined = user && s.participants.some((p) => p._id === user.id);
          const full = s.participants.length >= s.maxParticipants;
          return (
            <article className="card" key={s._id}>
              <h3>{s.title}</h3>
              <p className="muted small">{s.space?.name} · {fmt(s.startTime)} → {fmt(s.endTime).split(', ').pop()}</p>
              {s.subject && <p className="tags"><span>{s.subject}</span></p>}
              <p className="small">
                👥 {s.participants.length}/{s.maxParticipants} · {s.participants.map((p) => p.name.split(' ')[0]).join(', ')}
              </p>
              {token && (
                <div className="report">
                  {mine ? (
                    <button onClick={() => act(s._id, 'delete')}>Apagar</button>
                  ) : joined ? (
                    <button onClick={() => act(s._id, 'leave')}>Sair</button>
                  ) : (
                    <button className="primary" disabled={full} onClick={() => act(s._id, 'join')}>{full ? 'Cheia' : 'Juntar-me'}</button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
