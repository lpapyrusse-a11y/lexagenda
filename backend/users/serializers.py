from rest_framework import serializers
from django.contrib.auth import get_user_model
from cabinet.models import Cabinet, InvitationCollaborateur

User = get_user_model()

class CabinetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cabinet
        fields = ["id", "nom", "adresse", "telephone", "email", "date_creation", "slug", "logo"]

class InvitationSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvitationCollaborateur
        fields = ["id", "code", "cabinet", "email_invite", "utilise", "created_at"]
        read_only_fields = ["code", "utilise", "created_at"]

class UserSerializer(serializers.ModelSerializer):
    cabinet = CabinetSerializer(read_only=True)
    class Meta:
        model = User
        fields = ["id", "first_name", "last_name", "email", "phone", "role", "cabinet"]
        read_only_fields = ["role", "cabinet"]