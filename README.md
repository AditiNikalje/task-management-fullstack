# Task Management System

A full-stack task management application built with **Django REST Framework**, **Angular 19**, and **PostgreSQL-compatible data access**.

## Features

- JWT login, refresh-token rotation, and employee self-registration
- Role-based access for Admin, Manager, and Employee
- Task creation, assignment, priority, due dates, and status updates
- Department-scoped manager access and employee-owned task visibility
- Dashboard counts, task search, status filtering, and pagination
- Django API tests and GitHub Actions CI for backend and frontend

## Repository structure

- `backend/` — Django REST API, authentication, task management, migrations, and tests
- `frontend/` — Angular single-page application
- `.github/workflows/` — backend and frontend CI workflows

## Quick start

Follow the setup guides:
- [Backend setup](backend/README.md)
- [Frontend setup](frontend/README.md)

The Angular app uses a development API URL locally and a separate production environment setting for hosting. See [deployment.md](deployment.md) for the free deployment workflow.

## Verification

GitHub Actions runs Django checks, migration consistency checks, migrations, and pytest; the frontend workflow installs dependencies and runs the Angular production build.

## Project status

The application source and CI workflows are committed. Deployment configuration is being prepared; the application is **not yet deployed**. A successful CI build does not replace end-to-end testing against a locally running API and database.
