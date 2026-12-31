# Backend

## Setup
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py makemigrations accounts tasks
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The first `makemigrations` command generates the initial migration files for this starter scaffold. Commit those generated files before treating the schema as a stable release.

## Tests
```bash
pytest -v
```

Set `DATABASE_URL` to a PostgreSQL connection URL to use PostgreSQL. SQLite is the default for local development.


## Current implementation notes
Initial migrations are included for the custom User and Task models. Run `python manage.py makemigrations --check --dry-run` after installing dependencies to verify that model state and migrations remain aligned.
