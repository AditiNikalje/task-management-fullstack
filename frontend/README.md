# Angular Frontend

## Requirements

- Node.js 20 or newer
- npm

## Setup

From the `frontend` directory:

```bash
npm install
npm start
```

Open `http://localhost:4200`. The frontend expects the Django API at `http://127.0.0.1:8000/api`.

## Included screens and workflows

- Employee registration and JWT sign-in
- Automatic access-token refresh using the stored refresh token
- Role-aware task creation for Admin and Manager
- Task list with search, status filter, and pagination
- Task creation, editing, deletion, and status updates
- Dashboard summaries
- Logout and token cleanup

The backend remains the source of truth for authorization. Employees cannot gain manager/admin access by changing the browser UI.

## Production configuration

Before deployment, replace the local API URL in `src/main.ts` with the HTTPS API origin for the deployed backend. Configure the backend's CORS allowlist to include the frontend origin.
