from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django_filters.rest_framework import DjangoFilterBackend
from .serializers import UserSerializer

User = get_user_model()

class IsAvocatChef(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and getattr(request.user, 'role', None) == 'AVOCAT_CHEF')

class AuthViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        user = request.user
        return Response({
            'id': user.id,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': getattr(user, 'role', None),
            'cabinet_id': getattr(user, 'cabinet_id', None),
        })


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related('cabinet').all()
    serializer_class = UserSerializer
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ('cabinet', 'role')
    search_fields = ('first_name', 'last_name', 'email', 'phone')
    ordering_fields = ('last_name', 'first_name', 'email')
    ordering = ('last_name', 'first_name')

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAvocatChef()]
        return [permissions.IsAuthenticated()]
