# MEAN Authentication App

Register, log in with a JSON Web Token and view a protected profile. Built with MongoDB, Express, Angular and Node.js (originally from Brad Traversy's MEAN auth tutorial, now updated to Express 5, Mongoose 9 and Angular 22).

## Requirements

- Node.js 20 or newer (the Angular client needs 22.22+)
- MongoDB running locally, or a connection string in `DATABASE_URL`

## Running it

```sh
npm install                       # server
npm --prefix angular-src install  # client

npm start                         # API on http://localhost:3000
npm --prefix angular-src start    # client on http://localhost:4200 (proxies /users to the API)
```

To serve everything from Express instead, run `npm run build` (writes the client to `public/`) and open http://localhost:3000.

## Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3000` | |
| `DATABASE_URL` | `mongodb://127.0.0.1:27017/meanauth` | |
| `JWT_SECRET` | random per start | **Required** when `NODE_ENV=production`. Without it every restart logs everyone out. |
| `JWT_EXPIRES_IN` | `7d` | Any [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) duration. |
| `CORS_ORIGINS` | none | Comma-separated origins allowed to call the API from another site. |

## API

| Method | Path | Body / header | Result |
| --- | --- | --- | --- |
| POST | `/users/register` | `{ name, email, username, password }` | `201 { success, msg }` |
| POST | `/users/authenticate` | `{ username, password }` | `{ success, token: "JWT …", user }` |
| GET | `/users/profile` | `Authorization: JWT <token>` (or `Bearer`) | `{ user }` |

Passwords are hashed with bcrypt and must be at least 8 characters. Tokens only contain the user id.

## Tests

```sh
npm test                               # API tests (Vitest, Supertest, in-memory MongoDB)
npm --prefix angular-src test -- --watch=false
```

CI runs both on every push.
