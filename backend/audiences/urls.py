from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AudienceViewSet

router = DefaultRouter()
router.register(r"audiences", AudienceViewSet, basename="audiences")

urlpatterns = [
    path("", include(router.urls)),
]