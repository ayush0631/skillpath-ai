# SkillPath AI

SkillPath turns a learning goal, experience level and weekly study budget into a personalised roadmap. Learners can study each topic, take quizzes, ask an AI mentor questions and track progress across multiple goals.

[Open SkillPath AI](https://skillpathai-gold.vercel.app) · [API health](https://skillpath-backend-eh4k.onrender.com/api/health) · [Test guide](qa/README.md)

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Testing](#testing)
- [API Overview](#api-overview)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [Contributing](#contributing)
- [Authors](#authors)

## Features

**Learning**
- **Personalised roadmaps** – pick a goal, your level and weekly study hours; the AI builds an ordered step-by-step plan.
  New goals can use a built-in template when the AI provider is offline.
- **Multiple goals** – keep several roadmaps, switch between them, regenerate or delete them. Regeneration asks for confirmation. Only a valid replacement resets progress.
- **Progress tracking** – complete steps, see overall progress and keep a study streak.
- **Learn Now** – AI-written mini-lessons for any roadmap step.
- **Test Knowledge** – 5-question AI quizzes; pass with 60% to complete the step.
- **AI Doubt Assistant** – chat with an AI mentor for explanations, debugging help and guidance.
- **Project ideas** – AI-suggested projects matched to your goal and level, with a **Saved** view for bookmarks across goals.
- **Resource library** – curated learning resources, searchable and filterable.

**Accounts and administration**
- Registration with **email verification**, login/logout, **password reset by email** and password change.
- Secure sessions using JWT in an `httpOnly` cookie.
- **Admin panel** – platform statistics, user management (activate/deactivate) and resource management.

**Experience**
- Responsive layout for phones, tablets and desktops.
- Light and dark themes.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Axios, Framer Motion, Recharts, react-markdown, react-hot-toast |
| Backend | Node.js, Express 4, Mongoose 9, JSON Web Tokens, bcryptjs, Helmet, express-rate-limit, CORS, Morgan, Nodemailer |
| Database | MongoDB |
| AI | [Groq](https://console.groq.com) API (model set with `GROQ_MODEL`, default `openai/gpt-oss-120b`) |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Project Structure

```
Skillpath/
├── backend/
│   ├── config/         # Database connection
│   ├── controllers/    # Request handlers
│   ├── data/           # Fallback roadmap data
│   ├── middleware/     # Auth, rate limiting, error handling
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Express routers
│   ├── services/       # AI and fallback services
│   ├── tests/          # Isolated Node.js integration tests
│   ├── utils/          # Token, email and validation helpers
│   └── server.js       # Entry point
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/ # layout, learning, landing and UI components
│   │   ├── context/    # Auth, Goal and Theme providers
│   │   ├── hooks/      # Data hooks
│   │   ├── pages/      # Route pages (including admin/)
│   │   ├── routes/     # Route guards
│   │   └── utils/      # Axios instance and helpers
│   ├── vercel.json     # Vercel rewrites
│   └── vite.config.js
├── qa/                 # Test guide, baseline and browser checklist
└── README.md
```

## Getting Started

### Prerequisites

- [Node.js 24 LTS](https://nodejs.org/) with npm. This is the tested runtime.
- [MongoDB](https://www.mongodb.com/docs/manual/) locally or a [MongoDB Atlas](https://www.mongodb.com/atlas) database. For production, use a replica set or sharded cluster so goal creation and regeneration can use transactions.
- A [Groq API key](https://console.groq.com) for AI generation, lessons, quizzes and chat. The built-in roadmaps and project ideas work without a key.

### 1. Clone and install

```sh
git clone https://github.com/ayush0631/Skillpath.git
cd Skillpath
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure environment variables

Run all setup commands from the repository root unless specified. For a fresh checkout, copy the templates once. Keep any existing local configuration.

```sh
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set `MONGO_URI` and a randomly generated `JWT_SECRET` in `backend/.env`. For a local MongoDB server, an example URI is `mongodb://127.0.0.1:27017/skillpath`. Keep `NODE_ENV=development`, `PORT=5001` and `CLIENT_URL=http://localhost:5173`. See [Environment Variables](#environment-variables) for optional services.

### 3. Run the app

Run each command group in its own terminal from the repository root.

```bash
# Terminal 1 – API on http://localhost:5001
cd backend
npm run dev

# Terminal 2 – frontend on http://localhost:5173
cd frontend
npm run dev
```

Open <http://localhost:5173>. Check <http://localhost:5173/api/health> for a successful database connection through the Vite proxy.

**Development email**

If `SMTP_HOST` is empty and `NODE_ENV=development`, verification and password-reset emails are not sent. Their links are printed in the backend console instead.

### 4. Create an admin user

1. Register an account in the app and verify the email.
2. In `mongosh` (or MongoDB Compass), connect to your database and run the following command for your own verified account.

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

3. Log in again. The admin panel is available at `/admin`.

The resource library starts empty. Add resources from **Admin → Resources**.

### Testing on a phone over Wi-Fi

```bash
cd frontend
npm run dev -- --host
```

Use the computer’s LAN address on a trusted network. For example, if the address is `192.168.1.20`, set `CLIENT_URL=http://192.168.1.20:5173` in `backend/.env`, restart the API and visit that URL on the phone. Keep `VITE_API_URL` empty. Vite forwards `/api` to `127.0.0.1:5001` on the computer. Only the frontend port needs to be reachable from the phone. Restore the original `CLIENT_URL` when finished.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | No | API port (default `5001`) |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Long random string used to sign session tokens |
| `CLIENT_URL` | Yes | Exact frontend URL, no trailing slash (e.g. `http://localhost:5173`). Used for CORS and for links in emails |
| `GROQ_API_KEY` | For AI features | Groq API key |
| `GROQ_MODEL` | No | Groq model name (default `openai/gpt-oss-120b`) |
| `SMTP_HOST` | For email | SMTP server host |
| `SMTP_PORT` | For email | Use a port supported by the host and provider. The Brevo deployment uses 2525. The template defaults to 587. |
| `SMTP_USER` | For email | SMTP username |
| `SMTP_PASS` | For email | SMTP password or key |
| `EMAIL_FROM` | For email | Sender, e.g. `"SkillPath AI <no-reply@yourdomain.com>"`. Must be a sender verified with your email provider |

Generate a new signing secret locally and keep the result private.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | No | Defaults to the same-origin path. Leave empty locally. Use `/api` on Vercel (see [Deployment](#deployment)) |

> Everything prefixed with `VITE_` is embedded in the public JavaScript bundle. Never put secrets in the frontend `.env`.

## Available Scripts

**Backend** (`cd backend`)

| Command | Description |
|---|---|
| `npm run dev` | Start the API with auto-reload (nodemon) |
| `npm start` | Start the API (production) |

**Frontend** (`cd frontend`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Testing

The backend suite uses a disposable database on `127.0.0.1:27019` and local provider fixtures. The [test guide](qa/README.md) includes Docker setup, cleanup and single-case commands. Once the database responds to a ping, run these checks from the repository root.

```sh
node --test --test-reporter=spec backend/tests/skillpath.test.mjs
npm run lint --prefix frontend
npm run build --prefix frontend
```

Run the [browser release checklist](qa/manual-test-cases.md) on staging for email delivery, cross-device behaviour and hosting rewrites.

## API Overview

All routes are prefixed with `/api`. Routes marked 🔒 require a logged-in user and 🛡️ require an admin.

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` 🔒 · `POST /auth/verify-email/:token` · `POST /auth/resend-verification` · `POST /auth/forgot-password` · `POST /auth/reset-password/:token` |
| Users | `PUT /users/profile` 🔒 · `PUT /users/password` 🔒 |
| Profiles | `POST /profiles` 🔒 (creates the profile and generates a roadmap) · `GET /profiles` 🔒 · `GET /profiles/me` 🔒 |
| Roadmaps | `GET /roadmaps` 🔒 · `GET /roadmaps/me` 🔒 · `GET /roadmaps/:id` 🔒 · `POST /roadmaps/regenerate` 🔒 · `DELETE /roadmaps/:id` 🔒 |
| Progress | `GET /progress/me` 🔒 · `GET /progress/:roadmapId` 🔒 · `PUT /progress/step` 🔒 |
| Learning | `POST /learning/lesson` 🔒 · `POST /learning/quiz` 🔒 |
| Chat | `POST /chat` 🔒 · `GET /chat/history` 🔒 · `GET /chat/history/:id` 🔒 |
| Projects | `GET /projects/recommendations` 🔒 · `POST /projects/save` 🔒 · `GET /projects/saved` 🔒 |
| Resources | `GET /resources` 🔒 |
| Admin | `GET /admin/stats` 🛡️ · `GET /admin/users` 🛡️ · `PUT /admin/users/:id` 🛡️ · `POST /admin/resources` 🛡️ · `PUT /admin/resources/:id` 🛡️ · `DELETE /admin/resources/:id` 🛡️ |

For goal creation, send the same `Idempotency-Key` on retries of one submission. Use a new key for an intentional repeat. With no key, identical goal settings for the same account reuse the existing goal. Send the roadmap’s `__v` as `revision` when updating a step or regenerating. Reload after a conflict (HTTP 409).

## Deployment

The recommended setup is **MongoDB Atlas** + **Render** (API) + **Vercel** (frontend).

### 1. Database – MongoDB Atlas

Create a cluster, add a database user, and allow your API host's IP address under *Network Access*. Copy the connection string into `MONGO_URI`.

### 2. Backend – Render

Create a [Render web service](https://render.com/docs/web-services) from `backend`. Use `npm ci` for the build and `npm start` for the start command. Configure the backend variables with `NODE_ENV=production`, the exact Vercel origin in `CLIENT_URL` and a verified mail sender. Use the port Render provides.

Set the [health check path](https://render.com/docs/health-checks) to `/api/health`. It returns 503 while MongoDB is disconnected and 200 when ready. The API root returns service information. A sleeping instance can take time to start.

### 3. Frontend – Vercel

Import `frontend` as a [Vite project](https://vercel.com/docs/frameworks/frontend/vite). Use `npm run build`, output directory `dist` and `VITE_API_URL=/api`. In [vercel.json](frontend/vercel.json), keep the API rewrite to Render before the fallback to `index.html`. This keeps cookies on the frontend origin and lets verification and reset links open directly.

Deploy the API before the frontend. Redeploy Vite after changing build-time variables. Verify `/api/health` through both hosts and open a deep link in a new tab.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Registration reports a delivery error | The account already exists. Check the SMTP settings and sender, then use **Resend verification email** on Login. |
| Roadmap regeneration fails | The previous plan stays in place if a provider fails or returns incomplete steps. Check the configured Groq model before retrying. |
| "Login failed" or "Cannot reach the server" | The frontend cannot reach the API. Check that the backend is running, `VITE_API_URL` is correct (empty locally, `/api` on Vercel) and `CLIENT_URL` matches the frontend URL exactly |
| Works on desktop, fails on a phone | The phone cannot use your computer's `localhost`. Open the app through your computer's IP and leave `VITE_API_URL` empty (see *Testing on a phone*) |
| Lessons, quizzes or chat fail, Groq logs show `model_not_found` | The configured model was retired. Set `GROQ_MODEL` to a current model from Groq's [model list](https://console.groq.com/docs/models) |
| Email links point to `localhost` | `CLIENT_URL` on the backend is missing or wrong. Fix it, restart, and request a new email |
| Signed in on login but kicked out immediately | Cookie problem. In production make sure `NODE_ENV=production` and the Vercel `/api` rewrite are in place |
| Vite fails to start with a Node error | Use Node.js 24 and rerun the locked installs |

## Security

- Never commit `.env` files. Commit only the `.env.example` templates.
- Rotate `JWT_SECRET`, API keys and database passwords immediately if they are ever exposed.
- Sessions use `httpOnly` cookies. Authentication routes are rate-limited and the API sets security headers with Helmet.
- To report a vulnerability, contact the maintainer privately instead of opening a public issue.

## Contributing

1. Fork the repository and create a branch with `git switch -c feature/short-description`.
2. Include a regression test for a bug fix and run the [checks](#testing).
3. Commit with a clear message (for example `feat: add quiz caching`)
4. Push the branch and open a pull request describing what changed and why


## Authors

**Ayush Singh** · [GitHub](https://github.com/ayush0631)
**Pravesh Kumar Patel** . [GitHub](https://github.com/praveshpeter)
**Vinit Kumar Singh** . [GitHub](https://github.com/vinitksingh-it)
**Sanjana Kumari** . [GitHub](https://github.com/sanjanakrrai)
