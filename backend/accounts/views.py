from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied
from .models import User
from .serializers import RegisterSerializer, MeSerializer

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

class MeView(APIView):
    def get(self, request):
        return Response(MeSerializer(request.user).data)

class TeamListView(APIView):
    def get(self, request):
        if request.user.role == User.Role.EMPLOYEE:
            raise PermissionDenied("Only administrators and managers can view team members.")
        users = User.objects.filter(is_active=True).exclude(id=request.user.id).order_by("first_name", "username")
        if request.user.role == User.Role.MANAGER:
            users = users.filter(department=request.user.department)
        return Response([
            {"id": user.id, "username": user.username, "name": user.get_full_name() or user.username,
             "department": user.department, "role": user.role}
            for user in users
        ])
