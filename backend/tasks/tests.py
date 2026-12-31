import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from .models import Task

User = get_user_model()

@pytest.mark.django_db
def test_employee_sees_only_assigned_tasks():
    employee = User.objects.create_user(username="worker", password="StrongPass123", role="EMPLOYEE")
    other = User.objects.create_user(username="other", password="StrongPass123", role="EMPLOYEE")
    admin = User.objects.create_user(username="admin", password="StrongPass123", role="ADMIN")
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
    employee = User.objects.create_user(username="worker", password="StrongPass123", role="EMPLOYEE")
    client = APIClient()
    client.force_authenticate(employee)
    response = client.post("/api/tasks/", {"title": "No", "assignee": employee.id}, format="json")
    assert response.status_code == 403
