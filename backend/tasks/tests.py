import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from .models import Task

User = get_user_model()


def make_user(username, role="EMPLOYEE", department="Engineering", **kwargs):
    return User.objects.create_user(
        username=username, password="StrongPass123", role=role,
        department=department, **kwargs
    )


@pytest.mark.django_db
def test_employee_sees_only_assigned_tasks():
    employee = make_user("worker")
    other = make_user("other", department="Sales")
    admin = make_user("admin", role="ADMIN")
    Task.objects.create(title="Mine", assignee=employee, created_by=admin)
    Task.objects.create(title="Other", assignee=other, created_by=admin)
    client = APIClient()
    client.force_authenticate(employee)
    response = client.get("/api/tasks/")
    assert response.status_code == 200
    assert response.data["count"] == 1
    assert response.data["results"][0]["title"] == "Mine"


@pytest.mark.django_db
def test_employee_cannot_create_task():
    employee = make_user("worker")
    client = APIClient()
    client.force_authenticate(employee)
    response = client.post("/api/tasks/", {"title": "No", "assignee": employee.id}, format="json")
    assert response.status_code == 403


@pytest.mark.django_db
def test_employee_can_update_only_task_status():
    employee = make_user("worker")
    admin = make_user("admin", role="ADMIN")
    task = Task.objects.create(title="Assigned", assignee=employee, created_by=admin)
    client = APIClient()
    client.force_authenticate(employee)
    response = client.patch(f"/api/tasks/{task.id}/", {"status": "DONE"}, format="json")
    assert response.status_code == 200
    task.refresh_from_db()
    assert task.status == "DONE"


@pytest.mark.django_db
def test_employee_cannot_change_task_details():
    employee = make_user("worker")
    admin = make_user("admin", role="ADMIN")
    task = Task.objects.create(title="Assigned", assignee=employee, created_by=admin)
    client = APIClient()
    client.force_authenticate(employee)
    response = client.patch(
        f"/api/tasks/{task.id}/", {"title": "Changed", "status": "DONE"}, format="json"
    )
    assert response.status_code == 403
    task.refresh_from_db()
    assert task.title == "Assigned"


@pytest.mark.django_db
def test_manager_sees_only_department_tasks():
    manager = make_user("manager", role="MANAGER", department="Engineering")
    engineer = make_user("engineer", department="Engineering")
    seller = make_user("seller", department="Sales")
    admin = make_user("admin", role="ADMIN")
    Task.objects.create(title="Engineering task", assignee=engineer, created_by=admin)
    Task.objects.create(title="Sales task", assignee=seller, created_by=admin)
    client = APIClient()
    client.force_authenticate(manager)
    response = client.get("/api/tasks/")
    assert response.status_code == 200
    assert response.data["count"] == 1
    assert response.data["results"][0]["title"] == "Engineering task"


@pytest.mark.django_db
def test_manager_cannot_assign_task_outside_department():
    manager = make_user("manager", role="MANAGER", department="Engineering")
    seller = make_user("seller", department="Sales")
    client = APIClient()
    client.force_authenticate(manager)
    response = client.post(
        "/api/tasks/", {"title": "Cross-team", "assignee": seller.id}, format="json"
    )
    assert response.status_code == 403


@pytest.mark.django_db
def test_admin_can_create_task_and_view_all_tasks():
    admin = make_user("admin", role="ADMIN")
    employee = make_user("employee")
    other = make_user("other", department="Sales")
    Task.objects.create(title="Existing", assignee=other, created_by=admin)
    client = APIClient()
    client.force_authenticate(admin)
    created = client.post(
        "/api/tasks/", {"title": "New task", "assignee": employee.id}, format="json"
    )
    listing = client.get("/api/tasks/")
    assert created.status_code == 201
    assert listing.data["count"] == 2


@pytest.mark.django_db
def test_dashboard_counts_are_scoped_to_employee():
    employee = make_user("worker")
    admin = make_user("admin", role="ADMIN")
    Task.objects.create(title="Todo", assignee=employee, created_by=admin, status="TODO")
    Task.objects.create(title="Done", assignee=employee, created_by=admin, status="DONE")
    other = make_user("other", department="Sales")
    Task.objects.create(title="Other", assignee=other, created_by=admin)
    client = APIClient()
    client.force_authenticate(employee)
    response = client.get("/api/dashboard/")
    assert response.status_code == 200
    assert response.data == {"total": 2, "todo": 1, "in_progress": 0, "done": 1}


@pytest.mark.django_db
def test_team_endpoint_is_for_managers_and_admins():
    manager = make_user("manager", role="MANAGER", department="Engineering")
    make_user("engineer", department="Engineering")
    make_user("seller", department="Sales")
    client = APIClient()
    client.force_authenticate(manager)
    response = client.get("/api/auth/team/")
    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["username"] == "engineer"


@pytest.mark.django_db
def test_django_superuser_receives_admin_role():
    root = User.objects.create_superuser(
        username="root", email="root@example.com", password="StrongPass123"
    )
    assert root.is_superuser is True
    assert root.is_staff is True
    assert root.role == "ADMIN"
