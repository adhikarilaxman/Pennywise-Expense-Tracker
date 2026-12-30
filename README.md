# Pennywise Expense Tracker   
  
## Description

A MERN monorepo for tracking personal expenses and monthly category budgets.
The app is localized for Indian users, with INR amounts, Indian date formatting,
and summaries based on the `Asia/Kolkata` timezone.

## Features

- Register, log in, and manage an authenticated session. 
- Create, edit, filter, sort, and paginate expenses.
- Set and manage monthly category budgets.
- View spending summaries by month or Indian financial year (April–March).
- Compare category spending with budgets using charts.
- Format amounts in INR with Indian digit grouping and dates using `en-IN`.

## Tech stack

| Area | Technologies |
| --- | --- |
| Client | React, Vite, React Router, Axios, Recharts |
| Server | Node.js, Express, Mongoose, JWT, bcryptjs |
| Database | MongoDB |
| Testing | Node.js test runner, Jest, Supertest, mongodb-memory-server |

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Client[React client<br/>Vite]
  Client -->|HTTP + JWT| API[Express API]
  API --> Routes[Routes and middleware]
  Routes --> Controllers[Controllers]
  Controllers --> Models[Mongoose models]
  Models --> DB[(MongoDB)]
```

## Screenshots

| Login | Monthly dashboard |
| --- | --- |
| ![Login screen](docs/screenshots/01-login.jpg) | ![Monthly dashboard](docs/screenshots/02-dashboard-monthly.jpg) |

| Financial-year dashboard | Transactions |
| --- | --- |
| ![Financial-year dashboard](docs/screenshots/03-dashboard-financial-year.jpg) | ![Transactions](docs/screenshots/04-transactions.jpg) |

| Add expense | Monthly budgets |
| --- | --- |
| ![Add expense dialog](docs/screenshots/05-add-expense.jpg) | ![Monthly budgets](docs/screenshots/06-budgets.jpg) |

## Setup

### Requirements

- Node.js and npm
- MongoDB running locally or a MongoDB connection URI

### Install and configure

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a
   private, sufficiently long `JWT_SECRET`.
3. Copy `client/.env.example` to `client/.env`. Set `VITE_API_URL` if the API is
   not running at `http://localhost:5000`.

## Run instructions

Start the API and client in separate terminals from the repository root:

```sh
npm run dev:server
```

```sh
npm run dev:client
```

The client is available at `http://localhost:5173`; the API health endpoint is
`http://localhost:5000/api/health`.

To load sample Indian expenses and budgets, set `SEED_EMAIL` and `SEED_PASSWORD`
in `server/.env`, then run:

```sh
npm run seed --workspace server
```

The seed script upserts sample records and does not clear the database.

## Vercel deployment

The root `vercel.json` configures this repository as a Vercel Services project:

| Service | Root | Framework | Public path |
| --- | --- | --- | --- |
| `client` | `client/` | Vite | All paths not starting with `/api/` |
| `server` | `server/` | Express | `/api/*` |

The server entrypoint is `server.js`, which connects to MongoDB before starting
Express. The browser calls the API through the same deployment origin, so the
client uses relative `/api` requests in production and no service binding is
needed.

Import the **repository root** as the Vercel project; the service roots are
already set in `vercel.json`. Add these environment variables in the Vercel
project settings:

- `MONGODB_URI`: your production MongoDB connection string.
- `JWT_SECRET`: a private, long, randomly generated secret.
- `NODE_ENV`: `production`.

Do not commit production secrets or a production `.env` file. `VITE_API_URL`
is not required on Vercel; leave it unset so the client uses the `/api` rewrite.
For local development, `client/.env.example` still configures the API at
`http://localhost:5000`.

Run tests and build the client with:

```sh
npm test
npm run test:integration
npm run test:client
npm run build
```

## API

Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/api/health` | No | Check API status |
| `POST` | `/api/auth/register` | No | Register and receive a bearer token |
| `POST` | `/api/auth/login` | No | Log in and receive a bearer token |
| `GET` | `/api/auth/me` | Yes | Get the current user |
| `GET` | `/api/expenses` | Yes | List expenses; supports pagination, category, date-range, and sorting filters |
| `POST` | `/api/expenses` | Yes | Create an expense |
| `GET` | `/api/expenses/:id` | Yes | Get an expense |
| `PATCH` | `/api/expenses/:id` | Yes | Update an expense |
| `DELETE` | `/api/expenses/:id` | Yes | Delete an expense |
| `GET` | `/api/summary?month=YYYY-MM` | Yes | Get a monthly spending and budget summary |
| `GET` | `/api/summary?financialYear=YYYY-YY` | Yes | Get an April–March financial-year summary |
| `GET` | `/api/budgets?month=YYYY-MM` | Yes | List monthly budgets |
| `PUT` | `/api/budgets` | Yes | Create or update a category budget |
| `DELETE` | `/api/budgets/:id` | Yes | Delete a budget |

API errors use `{ "success": false, "message": "...", "errors": [] }`.

## Login credentials

There are no built-in credentials. Register through the app to create an
account, or use this local demo account:

| Field | Value |
| --- | --- |
| Email | `test@pennywise.com` |
| Password | `test@321` |

These are development/demo credentials only. Do not use them in production.

## Known limitations

- The app supports INR only; it does not convert currencies.
- Amounts are stored as numeric rupees, not integer paise. Amount inputs and
  validation are limited to two decimal places.
- Financial-year budget totals sum the monthly budgets configured for the
  selected April–March period; months without a budget contribute zero.
- Sample data is optional and is not created automatically.

## My AI notes

AI tool used: Copilot AI assistant in VS Code.

- **India localization:** AI assistance helped centralize INR formatting,
  Indian date display, IST month boundaries, and financial-year summaries.
  The formatter and date-range tests were run and passed.
- **Login and interface updates:** AI assistance helped refine the login page
  and add the animated Pennywise mark, sign-out confirmation, and favicon.
  The client production build and available client tests passed.
- **Documentation:** AI assistance helped organize the setup instructions,
  API overview, and demo information. The README content and screenshot links
  were checked.
- **Verification:** AI-suggested changes were reviewed, and available builds
  and tests were run. AI suggestions were treated as drafts rather than
  accepted without verification.
