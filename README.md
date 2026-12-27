# habit-tracker
Next generation of habit tracking

The project setup is in place. Features are still being planned.

## Run it locally

You need [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io/installation) 12.

```sh
git clone https://github.com/ATLASofcl/habit-tracker.git
cd habit-tracker
pnpm install
pnpm dev
```

Open http://localhost:5173. The API runs at http://localhost:3000/api, and the site forwards anything under `/api` to it.

### Connect a database

The site and the API start without one. To connect your own, install [PostgreSQL](https://www.postgresql.org/download/) 18 and copy the example settings:

```sh
cp apps/api/.env.example apps/api/.env
```

Put your Postgres password and port in `apps/api/.env`, then create the database:

```sh
pnpm db:migrate
```

Restart `pnpm dev` and open http://localhost:5173/api/health/database to check the connection.

## Folders

| Folder | What goes there |
|---|---|
| `apps/web` | The website: React, React Router and Tailwind CSS |
| `apps/api` | The API: Hono on Node.js |
| `packages/shared` | Code used by more than one app, explained in [shared logic](docs/shared-logic.md) |
| [`docs`](docs) | The [glossary](docs/glossary.md), and [big decisions](docs/adr) with the reasons behind them |

## Commands

Run these from the main folder.

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the website and the API, and reloads them when files change |
| `pnpm db:migrate` | Creates your local database, or updates it after the tables change |
| `pnpm check` | Runs the type check, linter, tests and build. Run it before opening a pull request. |
| `pnpm test` | Runs the tests only |
| `pnpm lint` | Runs the linter only |

To add a library to one part of the project, name that part: `pnpm --filter @habit-tracker/web add <library>`.

## License

[Apache 2.0](LICENSE)
