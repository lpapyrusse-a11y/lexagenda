from rest_framework import viewsets, permissions, filters, serializers
from django_filters.rest_framework import DjangoFilterBackend
from .models import Notification

class IsAvocatChef(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return getattr(request.user, "role", None) == "AVOCAT_CHEF"

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.select_related("cabinet", "audience", "destinataire").all()
    serializer_class = NotificationSerializer
    permission_classes = (permissions.IsAuthenticated, IsAvocatChef)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ("cabinet", "audience", "destinataire", "is_sent")
    search_fields = ("titre", "message")
    ordering_fields = ("scheduled_for", "created_at")
    ordering = ("-scheduled_for",)

    def get_queryset(self):
        user = getattr(self.request, "user", None)
        cabinet_id = getattr(user, "cabinet_id", None)
        qs = super().get_queryset()
        if cabinet_id:
            qs = qs.filter(cabinet_id=cabinet_id)
        return qs
