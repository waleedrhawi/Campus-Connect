# CampusConnect

CampusConnect brings every campus event into one place. Students discover events, register
online and keep their confirmation codes in a personal dashboard. Organisers manage events,
attendees, users and messages from an admin dashboard.

CSCI426 Advanced Web Programming project, Lebanese International University.

| Part      | Technology                                                | Hosting      |
| --------- | --------------------------------------------------------- | ------------ |
| Front-end | React 18, React Router, Vite                              | GitHub Pages |
| Back-end  | Node.js, Express 5, JSON Web Tokens, bcrypt, zod          | Railway      |
| Database  | MySQL (`mysql2`, parameterised queries)                   | Railway      |

Documents: [project report (PDF)](docs/CampusConnect_Report.pdf) and
[presentation (PowerPoint)](docs/CampusConnect_Presentation.pptx).

## Features

**Visitors** browse and filter events, see the schedule and remaining places, and send messages.

**Students** sign up and log in, register for events and get a confirmation code, cancel a place,
and edit their profile.

**Admins** create, edit and delete events; check attendees in or remove them; change roles and
delete accounts; and read the contact inbox.

## Screenshots

| Home | Events |
| --- | --- |
| ![Home page](docs/screenshots/home.png) | ![Events page](docs/screenshots/events.png) |

| Event details | Sign up |
| --- | --- |
| ![Event details with confirmation code](docs/screenshots/event-details.png) | ![Sign-up form](docs/screenshots/signup.png) |

| User dashboard | Admin overview |
| --- | --- |
| ![User dashboard](docs/screenshots/user-dashboard.png) | ![Admin overview](docs/screenshots/admin-overview.png) |

| Admin: events | Admin: event form |
| --- | --- |
| ![Event management](docs/screenshots/admin-events.png) | ![Event form](docs/screenshots/admin-event-form.png) |

| Admin: attendees | Admin: users |
| --- | --- |
| ![Attendee list](docs/screenshots/admin-attendees.png) | ![User management](docs/screenshots/admin-users.png) |

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer and a MySQL server. XAMPP works: start
**MySQL** in its control panel.

**1. Back-end** (first terminal)

```bash
cd server
npm install
cp .env.example .env     # then edit .env: set JWT_SECRET, and DB_PASSWORD if you have one
npm run dev
```

The first start creates the `campusconnect` database, its tables, sample events and the admin
account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`.

Optional: `npm run seed:demo` adds example students and registrations and prints a login.

**2. Front-end** (second terminal, in the project root)

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Vite forwards `/api` requests to the back-end on port 5000.

**Tests** (in `server/`, with MySQL running): `npm test`. They use a separate
`campusconnect_test` database that is recreated on every run.

## Database

The full definition is in [`server/schema.sql`](server/schema.sql).

```mermaid
erDiagram
  users ||--o{ registrations : makes
  events ||--o{ registrations : receives
  categories ||--o{ events : groups
  events ||--o{ event_schedule : "is planned by"
  users |o--o{ events : creates
  users |o--o{ contact_messages : sends
```

- `registrations` links users and events (many-to-many). A unique key on `(user_id, event_id)`
  prevents double registration.
- The number of places taken is counted from `registrations`, never stored twice.
- Registering locks the event row in a transaction, so simultaneous requests cannot overbook it.
- Deleting an event or a user also removes their registrations (`ON DELETE CASCADE`).

## API

All routes start with `/api`. Protected routes expect an `Authorization: Bearer <token>` header.

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /auth/signup`, `POST /auth/login` | Public | Create an account, log in |
| `GET /auth/me`, `PATCH /auth/me` | Logged in | Read or edit own profile |
| `GET /events`, `GET /events/:id`, `GET /categories` | Public | Browse events |
| `POST /events`, `PUT /events/:id`, `DELETE /events/:id` | Admin | Manage events |
| `GET /events/:id/registrations` | Admin | Attendee list |
| `POST /registrations`, `GET /registrations/mine` | Logged in | Register, list own registrations |
| `DELETE /registrations/:id` | Owner or admin | Cancel a registration |
| `PATCH /registrations/:id` | Admin | Check an attendee in or out |
| `POST /contact` | Public | Send a message |
| `GET /admin/stats`, `GET /admin/events` | Admin | Dashboard totals, all events including past |
| `GET /admin/users`, `PATCH /admin/users/:id`, `DELETE /admin/users/:id` | Admin | Manage users and roles |
| `GET /admin/messages`, `PATCH /admin/messages/:id`, `DELETE /admin/messages/:id` | Admin | Contact inbox |
| `GET /health` | Public | Check that the API and database respond |

## Deployment

**Back-end and database (Railway)**

1. Create a project on [Railway](https://railway.com) and add a **MySQL** database.
2. Add a service from this GitHub repository and set its **Root Directory** to `/server`.
3. Add these variables to that service:

   | Variable | Value |
   | --- | --- |
   | `MYSQL_URL` | `${{MySQL.MYSQL_URL}}` |
   | `JWT_SECRET` | a long random string |
   | `CLIENT_ORIGINS` | `https://waleedrhawi.github.io` |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | the first admin's login (choose a strong password) |

4. Under **Settings > Networking**, generate a public domain, then open
   `https://<domain>/api/health`. It should answer `{"status":"ok"}`.

**Front-end (GitHub Pages)**

1. In the repository, set **Settings > Pages > Source** to **GitHub Actions**.
2. Under **Settings > Secrets and variables > Actions > Variables**, add `VITE_API_URL` with the
   value `https://<railway-domain>/api`.
3. Push to `main`, or run the "Deploy front-end to GitHub Pages" workflow by hand.

## Project structure

```
src/                 React front-end
  api.js             every request to the back-end
  context/           logged-in user
  components/        shared UI
  pages/, pages/admin/
server/              Node.js back-end
  schema.sql         database tables
  src/routes/        endpoints and access rules
  src/models/        SQL queries
  src/middleware/    authentication, validation, errors
  tests/             API tests
docs/                report, presentation and screenshots
```
