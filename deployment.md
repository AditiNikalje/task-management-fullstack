# Free deployment guide

This repository is configured for a no-cost portfolio deployment using:

- **Neon Free** for managed PostgreSQL.
- **Render Free Web Service** for the Django REST API.
- **Render Free Static Site** for the Angular frontend.

No paid service is required for this setup. Free services have usage limits and are suitable for a portfolio/demo, not an uptime-critical production system.

## 1. Create the PostgreSQL database

1. Create a free account at https://neon.com/.
2. Create a project and database.
3. Copy the connection string from the Neon dashboard. Keep it private.
4. Use the pooled connection string if Neon offers one for your project.

## 2. Deploy both Render services

1. Create a free account at https://render.com/ and connect GitHub.
2. In Render, choose **New → Blueprint** and select this repository.
3. Render reads the root `render.yaml` and proposes the Django API and Angular static site.
4. Confirm that the API service is on the **Free** plan and the frontend is a **Static Site**.
5. When prompted for environment values, set:
   - `DATABASE_URL`: the Neon connection string.
   - `CORS_ALLOWED_ORIGINS`: the final frontend URL, e.g. `https://task-management-frontend.onrender.com`.
   - `CSRF_TRUSTED_ORIGINS`: the same frontend origin.
6. Keep the generated `SECRET_KEY` private. Do not commit credentials to GitHub.

The backend runs migrations at startup and serves Django static files through WhiteNoise.

## 3. Set the production frontend API URL

After Render creates the backend, copy its public URL. Update
`frontend/src/environments/environment.production.ts` so `apiUrl` is:

```ts
apiUrl: 'https://YOUR-ACTUAL-API-SERVICE.onrender.com/api',
```

Commit the change. Render will rebuild the static frontend.

## 4. Verify the deployment

- Open the frontend URL and register an employee account.
- Create an Admin account through the Django management command only if you have a secure shell/one-off execution path; otherwise use the documented local setup to create the initial superuser and then migrate securely. Do not expose an admin-creation endpoint publicly.
- Test sign-in, token refresh, dashboard loading, task creation, editing, deletion, filtering, pagination, and role-based access.
- Check Render logs if the API does not start; check CORS settings if browser requests are blocked.

## Free-tier limitations to understand

- Render free web services sleep after 15 minutes without traffic and may take about a minute to wake. The local filesystem is ephemeral, so SQLite is not suitable for persistent hosted data; use Neon PostgreSQL.
- Neon Free includes 100 compute-hours per project per month, 1 GB storage per project, and 5 GB public data transfer per project. Its compute suspends after 5 minutes of inactivity.
- Render usage limits apply to bandwidth and build minutes. Monitor the dashboard and do not add a paid plan or payment method for this portfolio deployment.

Official details:
- https://render.com/docs/free
- https://neon.com/docs/introduction/plans
- https://render.com/docs/blueprint-spec
