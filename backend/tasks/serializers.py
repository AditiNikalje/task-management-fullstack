from rest_framework import serializers
from .models import Task

class TaskSerializer(serializers.ModelSerializer):
    assignee_name = serializers.CharField(source="assignee.get_full_name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.username", read_only=True)
    class Meta:
        model = Task
        fields = ("id", "title", "description", "status", "priority", "due_date",
                  "assignee", "assignee_name", "created_by", "created_by_name", "created_at", "updated_at")
        read_only_fields = ("created_by", "created_at", "updated_at")
