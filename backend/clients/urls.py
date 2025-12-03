from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ClientPhysiqueViewSet, ClientMoralViewSet

router = DefaultRouter()
router.register(r"clients-physiques", ClientPhysiqueViewSet, basename="clients-physiques")
router.register(r"clients-moraux", ClientMoralViewSet, basename="clients-moraux")

urlpatterns = [
    path("", include(router.urls)),
]