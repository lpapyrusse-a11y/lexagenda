from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Dossier
from documents.models import Document
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.decorators import action

class IsAvocatChef(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return getattr(request.user, "role", None) == "AVOCAT_CHEF"

class DossierSerializer(serializers.ModelSerializer):
    def validate_adversaires(self, value):
        if value is None:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError("Doit être une liste d'objets adversaires.")
        for item in value:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Chaque adversaire doit être un objet.")
            nom = item.get("nom", "").strip()
            if not nom:
                raise serializers.ValidationError("Chaque adversaire doit contenir 'nom'.")
        return value

    def validate_intervenants(self, value):
        if value is None:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError("Doit être une liste d'objets intervenants.")
        for item in value:
            if not isinstance(item, dict):
                raise serializers.ValidationError("Chaque intervenant doit être un objet.")
            nom = item.get("nom", "").strip()
            typ = item.get("type", "").strip()
            if not nom:
                raise serializers.ValidationError("Chaque intervenant doit contenir 'nom'.")
            if typ and typ not in ("volontaire", "forcé"):
                raise serializers.ValidationError("Le champ 'type' doit être 'volontaire' ou 'forcé'.")
        return value
    class Meta:
        model = Dossier
        fields = "__all__"
        read_only_fields = ("annee", "index", "numero_dossier", "reference", "date_creation", "date_derniere_mise_a_jour")

class DossierViewSet(viewsets.ModelViewSet):
    queryset = Dossier.objects.select_related("cabinet", "client_physique", "client_moral", "collaborateur_responsable", "avocat_en_charge").all()
    serializer_class = DossierSerializer
    permission_classes = (permissions.IsAuthenticated, IsAvocatChef)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ("cabinet", "statut", "collaborateur_responsable", "avocat_en_charge", "annee")
    search_fields = ("reference", "numero_dossier", "titre", "type_affaire", "nature_procedure", "description", "client_physique__nom", "client_moral__raison_sociale")
    ordering_fields = ("date_creation", "date_derniere_mise_a_jour", "numero_dossier", "reference")
    ordering = ("-date_derniere_mise_a_jour",)

    @action(detail=True, methods=["post"], url_path="attach-document")
    def attach_document(self, request, pk=None):
        dossier = self.get_object()
        doc_id = request.data.get("document_id")
        doc_ids = request.data.get("document_ids")
        added = []
        if doc_ids and isinstance(doc_ids, list):
            for did in doc_ids:
                try:
                    doc = Document.objects.get(pk=did)
                    dossier.documents.add(doc)
                    added.append(doc.id)
                except Document.DoesNotExist:
                    continue
        elif doc_id:
            try:
                doc = Document.objects.get(pk=doc_id)
                dossier.documents.add(doc)
                added.append(doc.id)
            except Document.DoesNotExist:
                return Response({"detail": "Document introuvable."}, status=404)
        else:
            return Response({"detail": "Fournir 'document_id' ou 'document_ids'."}, status=400)
        return Response({"added": added})

    @action(detail=True, methods=["post"], url_path="detach-document")
    def detach_document(self, request, pk=None):
        dossier = self.get_object()
        doc_id = request.data.get("document_id")
        doc_ids = request.data.get("document_ids")
        removed = []
        if doc_ids and isinstance(doc_ids, list):
            for did in doc_ids:
                try:
                    doc = Document.objects.get(pk=did)
                    dossier.documents.remove(doc)
                    removed.append(doc.id)
                except Document.DoesNotExist:
                    continue
        elif doc_id:
            try:
                doc = Document.objects.get(pk=doc_id)
                dossier.documents.remove(doc)
                removed.append(doc.id)
            except Document.DoesNotExist:
                return Response({"detail": "Document introuvable."}, status=404)
        else:
            return Response({"detail": "Fournir 'document_id' ou 'document_ids'."}, status=400)
        return Response({"removed": removed})

    @action(detail=False, methods=["get"], url_path="examples")
    def examples(self, request):
        return Response({
            "adversaires_example": [
                {
                    "nom": "Entreprise ABC",
                    "qualite": "Défendeur",
                    "avocat": "Me Dupont",
                    "contact": "+237 699 00 00 00",
                }
            ],
            "intervenants_example": [
                {
                    "nom": "Mathieu Fouda",
                    "type": "volontaire",
                    "avocat": "—",
                    "contact": "—",
                }
            ],
        })
