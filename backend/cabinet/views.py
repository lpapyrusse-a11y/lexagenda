from rest_framework import viewsets, permissions, filters
from rest_framework.response import Response
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend
from .models import Cabinet, InvitationCollaborateur
from users.views import IsAvocatChef
from users.serializers import CabinetSerializer, InvitationSerializer

class CabinetViewSet(viewsets.ModelViewSet):
    queryset = Cabinet.objects.all()
    serializer_class = CabinetSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["nom", "email"]
    ordering_fields = ["date_creation", "nom"]

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAvocatChef()]
        return [permissions.IsAuthenticated()]

class InvitationViewSet(viewsets.ModelViewSet):
    queryset = InvitationCollaborateur.objects.select_related("cabinet").all()
    serializer_class = InvitationSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["email_invite"]
    ordering_fields = ["created_at"]

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy"]:
            return [IsAvocatChef()]
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=["post"], permission_classes=[permissions.AllowAny])
    def redeem(self, request, pk=None):
        invitation = self.get_object()
        if invitation.utilise:
            return Response({"detail": "Invitation déjà utilisée."}, status=400)
        invitation.utilise = True
        invitation.save()
        return Response({"detail": "Invitation validée."})
