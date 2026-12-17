import { useEffect, useState } from 'react';
import { api } from '../api.js';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']; // índice = dayOfWeek - 1
const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08h–22h

export default function HistoryChart({ spaceId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState(new Date().getDay() + 1); // hoje (1=domingo)

  useEffect(() => {
    api(`/spaces/${spaceId}/occupancy-history?days=30`)
      .then((r) => setData(r.data))
      .catch((e) => setError(e.message));
  }, [spaceId]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">A carregar histórico…</p>;
  if (data.length === 0) return <p className="muted">Ainda sem dados suficientes. Reporta o estado do espaço para ajudar!</p>;

  const byHour = Object.fromEntries(data.filter((d) => d.dayOfWeek === day).map((d) => [d.hour, d]));

  return (
    <div className="history">
      <div className="daytabs">
        {DAYS.map((d, i) => (
          <button key={d} className={day === i + 1 ? 'active' : ''} onClick={() => setDay(i + 1)}>{d}</button>
        ))}
      </div>
      <div className="bars">
        {HOURS.map((h) => {
          const v = byHour[h];
          return (
            <div key={h} className="bar-col" title={v ? `${h}h · ${v.avgOccupancy}% (${v.samples} reportes)` : `${h}h · sem dados`}>
              <div className="bar-track">
                <div
                  className={`bar ${v ? (v.avgOccupancy >= 75 ? 'high' : v.avgOccupancy >= 35 ? 'mid' : 'low') : 'none'}`}
                  style={{ height: v ? `${Math.max(v.avgOccupancy, 6)}%` : '4%' }}
                />
              </div>
              <span>{h}</span>
            </div>
          );
        })}
      </div>
      <p className="muted small">Ocupação média por hora nos últimos 30 dias, com base nos reportes dos estudantes.</p>
    </div>
  );
}
