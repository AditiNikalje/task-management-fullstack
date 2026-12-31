from django.db.models import Count, Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet

from .models import Task
from .permissions import CanManageTasks
from .serializers import TaskSerializer


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [CanManageTasks]
    filterset_fields = ["status", "priority", "assignee"]
    search_fields = ["title", "description", "assignee__username", "assignee__first_name", "assignee__last_name"]
    ordering_fields = ["created_at", "due_date", "priority", "status"]

    def get_queryset(self):
        user = self.request.user
        queryset = Task.objects.select_related("assignee", "created_by")
        if not user.is_authenticated:
            return queryset.none()
        if user.role == "ADMIN":
            return queryset
        if user.role == "MANAGER":
            return queryset.filter(assignee__department=user.department)
        return queryset.filter(assignee=user)

    def create(self, request, *args, **kwargs):
        if request.user.role == "EMPLOYEE":
            raise PermissionDenied("Employees cannot create tasks.")
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        assignee = serializer.validated_data["assignee"]
        if self.request.user.role == "MANAGER" and assignee.department != self.request.user.department:
            raise PermissionDenied("Managers can assign tasks only within their department.")
        serializer.save(created_by=self.request.user)

    def update(self, request, *args, **kwargs):
        task = self.get_object()
        if request.user.role == "EMPLOYEE":
            if set(request.data.keys()) != {"status"}:
                raise PermissionDenied("Employees may update only the task status.")
            if request.data.get("status") not in Task.Status.values:
                return Response({"status": ["Select a valid status."]}, status=status.HTTP_400_BAD_REQUEST)
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        task = self.get_object()
        if request.user.role == "EMPLOYEE":
            if set(request.data.keys()) != {"status"}:
                raise PermissionDenied("Employees may update only the task status.")
            if request.data.get("status") not in Task.Status.values:
                return Response({"status": ["Select a valid status."]}, status=status.HTTP_400_BAD_REQUEST)
        return super().partial_update(request, *args, **kwargs)


class DashboardView(ViewSet):
    permission_classes = [CanManageTasks]

    def list(self, request):
        if request.user.role == "ADMIN":
            tasks = Task.objects.all()
        elif request.user.role == "MANAGER":
            tasks = Task.objects.filter(assignee__department=request.user.department)
        else:
            tasks = Task.objects.filter(assignee=request.user)

        summary = tasks.aggregate(
            total=Count("id"),
            todo=Count("id", filter=Q(status=Task.Status.TODO)),
            in_progress=Count("id", filter=Q(status=Task.Status.IN_PROGRESS)),
            done=Count("id", filter=Q(status=Task.Status.DONE)),
        )
        return Response(summary)
