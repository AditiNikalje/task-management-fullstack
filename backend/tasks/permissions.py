from rest_framework.permissions import BasePermission
class CanManageTasks(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)
    def has_object_permission(self, request, view, obj):
        if request.user.role in ("ADMIN", "MANAGER"):
            return True
        return obj.assignee_id == request.user.id and request.method in ("GET", "HEAD", "OPTIONS", "PATCH")
