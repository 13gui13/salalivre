import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import SpaceCard from '../components/SpaceCard.jsx';

const EMPTY = { q: '', status: '', noiseLevel: '', suitableFor: '', hasOutlets: false };

export default function Spaces({ goLogin }) {
  const [filters, setFilters] = useState(EMPTY);
  const [spaces, setSpaces] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v === '' || v === false) return;
      params.set(k, v);
    });
    try {
      setSpaces(await api(`/spaces?${params}`));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [filters]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // atualização automática a cada minuto
    return () => clearInterval(t);
  }, [load]);

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <section className="card filters">
        <input placeholder="Pesquisar espaço…" value={filters.q} onChange={set('q')} />
        <select value={filters.status} onChange={set('status')}>
          <option value="">Qualquer estado</option>
          <option value="livre">Livre</option>
          <option value="parcialmente-ocupada">Parcialmente ocupada</option>
          <option value="cheia">Cheia</option>
          <option value="desconhecido">Sem informação</option>
        </select>
        <select value={filters.noiseLevel} onChange={set('noiseLevel')}>
          <option value="">Qualquer ruído</option>
          <option value="silencioso">Silencioso</option>
          <option value="moderado">Moderado</option>
          <option value="ruidoso">Ruidoso</option>
        </select>
        <select value={filters.suitableFor} onChange={set('suitableFor')}>
          <option value="">Individual ou grupo</option>
          <option value="individual">Individual</option>
          <option value="grupo">Grupo</option>
        </select>
        <label className="check"><input type="checkbox" checked={filters.hasOutlets} onChange={set('hasOutlets')} /> Com tomadas</label>
        {JSON.stringify(filters) !== JSON.stringify(EMPTY) && (
          <button className="ghost" onClick={() => setFilters(EMPTY)}>Limpar</button>
        )}
      </section>

      {error && <p className="error">{error}</p>}
      {!spaces && !error && <p className="muted">A carregar…</p>}
      {spaces?.length === 0 && <p className="empty">Nenhum espaço corresponde aos filtros.</p>}
      <div className="grid">
        {spaces?.map((s) => <SpaceCard key={s._id} space={s} onChange={load} goLogin={goLogin} />)}
      </div>
    </>
  );
}
