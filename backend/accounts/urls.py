from django.urls import path
from .views import RegisterView, MeView, TeamListView

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("me/", MeView.as_view(), name="me"),
    path("team/", TeamListView.as_view(), name="team"),
]
