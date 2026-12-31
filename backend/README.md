# Django REST API

## Requirements

- Python 3.11+
- pip
- SQLite for local development (default) or PostgreSQL

## Windows setup

Run these commands from the `backend` directory:

```bat
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py check
python manage.py makemigrations --check --dry-run
pytest -v
python manage.py runserver
```

The superuser is automatically assigned the application `ADMIN` role. Sign in to Django admin at `http://127.0.0.1:8000/admin/` to create manager accounts and set each user's `role` and `department`.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register/` | Register an Employee account |
| POST | `/api/auth/token/` | Obtain access and refresh JWTs |
| POST | `/api/auth/token/refresh/` | Refresh an access token |
| GET | `/api/auth/me/` | Current user's profile and role |
| GET | `/api/auth/team/` | Team members visible to Admin/Manager |
| GET, POST | `/api/tasks/` | List tasks or create a task (Admin/Manager) |
| GET, PUT, PATCH, DELETE | `/api/tasks/{id}/` | Retrieve or manage a task |
| GET | `/api/dashboard/` | Role-scoped task counts |

Task list supports `search`, `status`, `priority`, `assignee`, `ordering`, and page-number pagination.

## Access rules

| Capability | Admin | Manager | Employee |
|---|---:|---:|---:|
| View all tasks | Yes | No — own department | No — assigned tasks |
| Create and manage tasks | Yes | Own department | No |
| Update task status | Yes | Own department | Assigned tasks only |
| View dashboard | All tasks | Own department | Assigned tasks |
| View team list | All active users | Own department | No |

Managers may assign tasks only to users in their own department. Employees can update only the status field of tasks assigned to them. These rules are enforced by the API, not only by the frontend.

## PostgreSQL

SQLite is the default. To use PostgreSQL, set `DATABASE_URL` to a valid PostgreSQL connection string before starting Django. For example:

```text
DATABASE_URL=postgresql://username:password@localhost:5432/task_management
```

## Tests

```bash
pytest -v
python manage.py check
python manage.py makemigrations --check --dry-run
```

The backend CI runs these checks on pushes and pull requests that change backend files.

## Security and deployment notes

- Set a strong `SECRET_KEY`, `DEBUG=0`, `ALLOWED_HOSTS`, and `CORS_ALLOWED_ORIGINS` for any hosted environment.
- Never commit real secrets or production credentials.
- This repository has not been deployed to production.
