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
5. When prompted, set `DATABASE_URL` to the Neon connection string.
6. Keep the generated `SECRET_KEY` private. Do not commit credentials to GitHub.

The backend runs migrations at startup and serves Django static files through WhiteNoise.

## 3. Create the first administrator safely

The app does not expose a public admin-registration endpoint. Render's free service does not provide shell access, so the repository includes a one-time environment-based bootstrap command.

1. In the Render API service, open **Environment** and add:
   - `DJANGO_SUPERUSER_USERNAME`
   - `DJANGO_SUPERUSER_EMAIL`
   - `DJANGO_SUPERUSER_PASSWORD` (use a strong, unique password)
2. Save changes and redeploy the API. The startup command creates the superuser only if that username does not already exist.
3. After the successful deploy, remove those three environment variables and save. The created administrator account remains in Neon.
4. Sign in at `https://YOUR-API-SERVICE.onrender.com/admin/` and create Manager accounts, assign roles and departments.

The bootstrap command never changes the password or privileges of an existing account.

## 4. Connect the frontend to the API

After Render creates both services:

1. Copy the API URL and update `frontend/src/environments/environment.production.ts`:
   ```ts
   apiUrl: 'https://YOUR-ACTUAL-API-SERVICE.onrender.com/api',
   ```
2. In the Render API service's Environment settings, set `CORS_ALLOWED_ORIGINS` to the exact frontend origin, for example `https://YOUR-FRONTEND.onrender.com` (no trailing slash).
3. Commit the frontend URL change. Render will rebuild the static frontend.

## 5. Verify the deployment

- Open the frontend URL and register an employee account.
- Sign in as the administrator and create a department and Manager account; assign the Manager to that department.
- Test login, token refresh, dashboard loading, task creation, editing, deletion, filtering, pagination, and role-based access.
- Check Render logs if the API does not start; check CORS settings if browser requests are blocked.

## Free-tier limitations to understand

- Render free web services sleep after 15 minutes without traffic and may take about a minute to wake. The local filesystem is ephemeral, so SQLite is not suitable for persistent hosted data; use Neon PostgreSQL.
- Neon Free includes 100 compute-hours per project per month, 1 GB storage per project, and 5 GB public data transfer per project. Its compute suspends after 5 minutes of inactivity.
- Render usage limits apply to bandwidth and build minutes. Monitor the dashboard. Do not upgrade to a paid plan or add billing details for this portfolio deployment.

Official details:
- https://render.com/docs/free
- https://neon.com/docs/introduction/plans
- https://render.com/docs/blueprint-spec
