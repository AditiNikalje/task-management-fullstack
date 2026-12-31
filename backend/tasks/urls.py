from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import TaskViewSet, DashboardView

router = DefaultRouter()
router.register("tasks", TaskViewSet, basename="task")
urlpatterns = [
    path("", include(router.urls)),
    path("dashboard/", DashboardView.as_view({"get": "list"}), name="dashboard"),
]
