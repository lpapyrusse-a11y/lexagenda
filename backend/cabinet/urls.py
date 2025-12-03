from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CabinetViewSet, InvitationViewSet

router = DefaultRouter()
router.register(r'cabinets', CabinetViewSet, basename='cabinets')
router.register(r'invitations', InvitationViewSet, basename='invitations')

urlpatterns = [
    path('', include(router.urls)),
]