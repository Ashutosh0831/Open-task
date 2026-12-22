import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate } from '../utils/dates';
import { SLOTS } from '../utils/slots';

const shortDate = (date) => formatDate(date, { day: 'numeric', month: 'short' });

// One row per day of the range, e.g. { date: '2026-10-01', morning: 95, after_lunch: 140 }.
// Days without readings are kept so that the spacing on the x axis is right.
function buildDays({ from, to, readings }) {
  const prefix = from.slice(0, 8);
  const days = [];
  for (let day = 1; day <= Number(to.slice(8)); day += 1) {
    days.push({ date: `${prefix}${String(day).padStart(2, '0')}` });
  }
  for (const { date, slot, value } of readings) {
    days[Number(date.slice(8)) - 1][slot] = value;
  }
  return days;
}

export default function MonthDetails({ report }) {
  const days = buildDays(report);
  const daysWithReadings = days.filter((day) => SLOTS.some((slot) => day[slot.id]));

  return (
    <>
      <h3>Readings by time of day (mg/dl)</h3>
      <div className="chart">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={days} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="#ebe7ea" />
            <XAxis
              dataKey="date"
              tickFormatter={shortDate}
              tick={{ fill: '#6b6270', fontSize: 13 }}
              tickLine={false}
              axisLine={{ stroke: '#d8d2d7' }}
              minTickGap={24}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fill: '#6b6270', fontSize: 13 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              itemSorter={null}
              labelFormatter={shortDate}
              formatter={(value, name) => [`${value} mg/dl`, name]}
              itemStyle={{ color: '#2b2230' }}
            />
            <Legend
              itemSorter={null}
              formatter={(label) => <span className="legend-label">{label}</span>}
            />
            {SLOTS.map((slot) => (
              <Line
                key={slot.id}
                dataKey={slot.id}
                name={slot.label}
                stroke={slot.color}
                strokeWidth={2}
                dot={{ r: 3, fill: slot.color, strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <details>
        <summary>Show as a table</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                {SLOTS.map((slot) => (
                  <th key={slot.id}>{slot.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daysWithReadings.map((day) => (
                <tr key={day.date}>
                  <td>{shortDate(day.date)}</td>
                  {SLOTS.map((slot) => (
                    <td key={slot.id}>{day[slot.id] ?? '–'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
