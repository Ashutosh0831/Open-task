import { useEffect, useState } from 'react';
import * as api from '../api';
import Field from '../components/Field';
import MonthDetails from '../components/MonthDetails';
import { formatRange, today } from '../utils/dates';
import { slotLabel } from '../utils/slots';

const TYPES = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-date' },
  { id: 'monthly', label: 'Monthly' },
];

export default function Reports() {
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (!date) {
      setReport(null);
      return;
    }
    // ignore the answer if the user has already picked something else
    let ignore = false;
    api
      .getReport(type, date)
      .then((data) => !ignore && setReport(data))
      .catch((err) => {
        if (ignore) return;
        setReport(null);
        setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, [type, date]);

  return (
    <>
      <h1>Reports</h1>
      <div className="report-controls">
        <Field
          label="Date"
          type="date"
          max={today()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          error={date ? null : 'Please choose a date.'}
        />
        <div className="tabs" role="group" aria-label="Report type">
          {TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={type === item.id}
              onClick={() => setType(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {report && (
        <section className="card report">
          <h2>{formatRange(report.from, report.to)}</h2>
          {report.count === 0 ? (
            <div className="empty">
              <h3>Nothing recorded here</h3>
              <p>There are no readings for these dates. Try another date or report.</p>
            </div>
          ) : (
            <>
              <dl className="stats">
                <Stat label="Average" value={report.average.toFixed(1)} unit="mg/dl" />
                <Stat label="Highest" value={report.highest} unit="mg/dl" />
                <Stat label="Lowest" value={report.lowest} unit="mg/dl" />
                <Stat label="Readings" value={report.count} />
              </dl>
              {report.type === 'daily' ? (
                <ul className="reading-list">
                  {report.readings.map((reading) => (
                    <li key={reading.id}>
                      <span>{slotLabel(reading.slot)}</span>
                      <span className="reading-value">
                        {reading.value} <small>mg/dl</small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <MonthDetails report={report} />
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}

function Stat({ label, value, unit }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {value} {unit && <small>{unit}</small>}
      </dd>
    </div>
  );
}
