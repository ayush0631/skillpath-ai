# Run the SkillPath tests

Start in the repository root. The API tests and their local server are in `backend/tests/`. Use the [browser checklist](manual-test-cases.md) for release checks.

## Automated tests

1. Install Node.js 24 and start Docker Desktop or Docker Engine. Open a terminal in the repository root.
2. Start a disposable MongoDB instance. Wait for the ping command below to return "ok" with value 1. If it is still starting, repeat the ping.

```sh
docker run --rm -d --name skillpath-test-mongo -p 127.0.0.1:27019:27017 mongo:8.0
docker exec skillpath-test-mongo mongosh --quiet --eval 'db.runCommand({ping:1})'
```

3. Install the backend dependencies and run the suite.

```sh
cd backend
npm ci
node --test --test-reporter=spec tests/skillpath.test.mjs
```

The suite starts the actual SkillPath API on a temporary local port. Each run creates a unique test database on 127.0.0.1:27019, creates its own accounts, and drops the database at teardown. It reads email links from the application's development mail output and exercises the built-in AI fallback. A second local API uses simulated Groq responses and an unavailable SMTP endpoint to exercise recovery. Your deployed service, mailbox and cloud database are separate from this run.

4. Check the summary for `tests 30`, `pass 30`, `fail 0` and `skipped 0`. If a case fails, compare its expected and actual values. See the [test baseline](baseline.md) for the history of the original 16 tests.
5. To rerun one case after a fix, use its ID. Then run the full suite to check for regressions.

```sh
node --test --test-name-pattern="PROG-03" tests/skillpath.test.mjs
```

6. When finished, stop the disposable database.

```sh
docker stop skillpath-test-mongo
```

For another session, repeat step 2. If you already run MongoDB locally, you can use a dedicated test instance listening on 127.0.0.1:27019 instead of Docker. A MongoServerSelectionError at setup usually means the suite could not reach this address. Check the ping and port before investigating individual failures.

## Run the browser cases

Open the [manual test cases](manual-test-cases.md). Use a staging deployment connected to test data and a test inbox you control. Start with the five release checks. Record the observed result, case ID and commit for each run. The checklist exercises the browser, hosting rewrites and real mail delivery.

## Official references

- [Node.js test runner](https://nodejs.org/api/test.html)
- [Official MongoDB Docker image](https://hub.docker.com/_/mongo)
- [npm ci](https://docs.npmjs.com/cli/commands/npm-ci/)
- [Vercel Vite deployments](https://vercel.com/docs/frameworks/frontend/vite)
