from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import ClientPhysique, ClientMoral
from .serializers import ClientPhysiqueSerializer, ClientMoralSerializer

# Permissions
class IsAvocatChef(permissions.BasePermission):
    """Only allow AVOCAT_CHEF to create/update/delete."""
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return getattr(request.user, "role", None) == "AVOCAT_CHEF"

# ViewSets
class ClientPhysiqueViewSet(viewsets.ModelViewSet):
    queryset = ClientPhysique.objects.select_related("cabinet").all()
    serializer_class = ClientPhysiqueSerializer
    permission_classes = (permissions.IsAuthenticated, IsAvocatChef)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ("cabinet", "email", "telephone")
    search_fields = ("nom", "prenom", "email", "telephone", "cni_numero")
    ordering_fields = ("date_creation", "nom")
    ordering = ("-date_creation",)

class ClientMoralViewSet(viewsets.ModelViewSet):
    queryset = ClientMoral.objects.select_related("cabinet").all()
    serializer_class = ClientMoralSerializer
    permission_classes = (permissions.IsAuthenticated, IsAvocatChef)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ("cabinet", "email", "telephone", "rccm", "nif")
    search_fields = ("raison_sociale", "email", "telephone", "rccm", "nif")
    ordering_fields = ("date_creation", "raison_sociale")
    ordering = ("-date_creation",)
