# Sweety – Blood Glucose Tracker

A small web app for recording up to 4 blood glucose readings a day and viewing daily and monthly reports.

- **Backend:** Node.js, Express, MongoDB, bcrypt, JWT
- **Frontend:** React (Vite), React Router, Recharts

## Running it locally

You need Node.js 22 or newer and MongoDB. If you don't have MongoDB installed, `docker compose up -d db` starts one.

For a local MongoDB instance, set the connection URI and database names in `server/.env`:

```env
MONGODB_URI=mongodb://sweety:sweety@localhost:27017/?authSource=admin
MONGODB_DATABASE=sweety
MONGODB_TEST_DATABASE=sweety_test
```

Start the API:

```bash
cd server
cp .env.example .env     # then set MongoDB credentials and change JWT_SECRET
npm install
npm run db:setup         # creates the indexes
npm run dev              # http://localhost:5000
```

Start the frontend in a second terminal:

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

### Everything in Docker

```bash
docker compose up --build
```

Then open http://localhost:8081.

## Tests

```bash
cd server && npm test    # API tests, uses the separate sweety_test database
cd client && npm test    # reading form tests
```

The API tests clear collections in `MONGODB_TEST_DATABASE`, so keep it separate from production data.

## API

Everything except register and login needs an `Authorization: Bearer <token>` header.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | `name`, `email`, `password` |
| POST | `/api/auth/login` | `email`, `password` |
| GET | `/api/auth/me` | current user |
| GET | `/api/readings?page=1&limit=20` | newest day first, optional `date` filter |
| GET | `/api/readings/:id` | |
| POST | `/api/readings` | `date`, `slot`, `value` |
| PUT | `/api/readings/:id` | `date`, `slot`, `value` |
| DELETE | `/api/readings/:id` | |
| GET | `/api/reports/daily?date=2026-10-15` | the selected date |
| GET | `/api/reports/month-to-date?date=2026-10-15` | 1 Oct – 15 Oct |
| GET | `/api/reports/monthly?date=2026-10-15` | 1 Sep – 30 Sep |

Slots are `morning`, `after_breakfast`, `after_lunch` and `after_dinner`.

Errors look like `{ "message": "Date cannot be in the future.", "field": "date" }`, where `field` tells the form which input to show the message under.

## Notes

- **One reading per slot** is checked in the API for a clear message and also enforced by a unique MongoDB index, so two requests at the same time can't create a duplicate.
- **When a day is full**, adding another reading shows "You can add only 4 readings per day." rather than the duplicate slot message.
- **Future dates** depend on where the user is. The frontend sends its timezone in an `X-Timezone` header and the API uses that to work out today's date (UTC if it's missing).
- **Monthly** always means the whole month before the selected date.
- The login token is kept in `localStorage`, which keeps the setup simple. For production I would move it to an httpOnly cookie and add rate limiting on login.

## Bonus tasks done

Pagination, chart of readings over the month, Docker and frontend tests for the reading form.
