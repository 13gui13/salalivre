import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import HistoryChart from './HistoryChart.jsx';

export const STATUS_LABEL = {
  livre: 'Livre',
  'parcialmente-ocupada': 'Parcialmente ocupada',
  cheia: 'Cheia',
  desconhecido: 'Sem informação recente',
};
const NOISE = { silencioso: '🤫 Silencioso', moderado: '🔉 Moderado', ruidoso: '🔊 Ruidoso' };

function ago(date) {
  if (!date) return '';
  const min = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  return min < 1 ? 'agora mesmo' : min < 60 ? `há ${min} min` : `há ${Math.round(min / 60)} h`;
}

export default function SpaceCard({ space, onChange, goLogin }) {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function report(status) {
    setBusy(true);
    setMsg('');
    try {
      await api(`/spaces/${space._id}/reports`, { method: 'POST', token, body: { status } });
      setMsg('Obrigado pelo reporte! ✅');
      onChange();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card space">
      <div className="space-head">
        <div>
          <h3>{space.name}</h3>
          <p className="muted small">
            {[space.building, space.floor != null ? `Piso ${space.floor}` : null, space.capacity ? `${space.capacity} lugares` : null]
              .filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className={`badge ${space.status}`}>{STATUS_LABEL[space.status]}</span>
      </div>

      <div className="tags">
        <span>{NOISE[space.noiseLevel]}</span>
        <span>{space.hasOutlets ? '🔌 Tomadas' : '🚫 Sem tomadas'}</span>
        {space.suitableFor?.includes('individual') && <span>👤 Individual</span>}
        {space.suitableFor?.includes('grupo') && <span>👥 Grupo</span>}
      </div>
      {space.statusUpdatedAt && space.status !== 'desconhecido' && (
        <p className="muted small">Atualizado {ago(space.statusUpdatedAt)}</p>
      )}

      <div className="report">
        <span>Estás aqui? Reporta:</span>
        {token ? (
          <>
            <button disabled={busy} onClick={() => report('livre')}>Livre</button>
            <button disabled={busy} onClick={() => report('parcialmente-ocupada')}>Parcial</button>
            <button disabled={busy} onClick={() => report('cheia')}>Cheia</button>
          </>
        ) : (
          <button className="link" onClick={goLogin}>Entra para reportar</button>
        )}
      </div>
      {msg && <p className="small">{msg}</p>}

      <button className="link" onClick={() => setOpen(!open)}>
        {open ? 'Esconder histórico ▲' : 'Ver horas de maior afluência ▼'}
      </button>
      {open && <HistoryChart spaceId={space._id} />}
    </article>
  );
}
