from rest_framework import serializers
from .models import ClientPhysique, ClientMoral

class ClientPhysiqueSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientPhysique
        fields = "__all__"
        read_only_fields = ("type_client", "date_creation")

class ClientMoralSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientMoral
        fields = "__all__"
        read_only_fields = ("type_client", "date_creation")