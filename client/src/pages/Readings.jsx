import { useCallback, useEffect, useState } from 'react';
import * as api from '../api';
import Pagination from '../components/Pagination';
import ReadingForm from '../components/ReadingForm';
import { formatDate } from '../utils/dates';
import { slotLabel } from '../utils/slots';

function groupByDate(readings) {
  const days = [];
  for (const reading of readings) {
    const lastDay = days[days.length - 1];
    if (lastDay?.date === reading.date) lastDay.readings.push(reading);
    else days.push({ date: reading.date, readings: [reading] });
  }
  return days;
}

export default function Readings() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await api.getReadings(page);
      // happens after deleting the only reading on the last page
      if (page > 1 && page > result.totalPages) {
        setPage(Math.max(result.totalPages, 1));
        return;
      }
      setData(result);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(values) {
    if (editing) {
      await api.updateReading(editing.id, values);
      setEditing(null);
    } else {
      await api.createReading(values);
    }
    await load();
  }

  async function handleDelete(reading) {
    const name = `${slotLabel(reading.slot)}, ${formatDate(reading.date)}`;
    if (!window.confirm(`Delete this reading?\n${name}: ${reading.value} mg/dl`)) return;
    try {
      await api.deleteReading(reading.id);
      if (editing?.id === reading.id) setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="readings-page">
      <ReadingForm
        key={editing?.id ?? 'new'}
        reading={editing}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />

      <section>
        <h1>Your readings</h1>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {!data && !error && <p className="muted">Loading…</p>}
        {data?.total === 0 && (
          <div className="empty">
            <h2>No readings yet</h2>
            <p>Add your first one with the form and it will show up here.</p>
          </div>
        )}

        {data &&
          groupByDate(data.readings).map((day) => (
            <div className="day" key={day.date}>
              <h2>
                {formatDate(day.date, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </h2>
              <ul className="reading-list">
                {day.readings.map((reading) => {
                  const name = `${slotLabel(reading.slot)} reading, ${formatDate(reading.date)}`;
                  return (
                    <li key={reading.id} className={editing?.id === reading.id ? 'editing' : ''}>
                      <span>{slotLabel(reading.slot)}</span>
                      <span className="reading-value">
                        {reading.value} <small>mg/dl</small>
                      </span>
                      <span className="reading-actions">
                        <button
                          type="button"
                          className="link"
                          aria-label={`Edit ${name}`}
                          onClick={() => setEditing(reading)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="link"
                          aria-label={`Delete ${name}`}
                          onClick={() => handleDelete(reading)}
                        >
                          Delete
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

        {data && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
      </section>
    </div>
  );
}
