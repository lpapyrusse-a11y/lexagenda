from django.db import models
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.db.models import Max

class Dossier(models.Model):
    class Statut(models.TextChoices):
        EN_COURS = "EN_COURS", "En cours"
        SUSPENDU = "SUSPENDU", "Suspendu"
        CLOTURE = "CLOTURE", "Clos"
        ARCHIVE = "ARCHIVE", "Archivé"

    cabinet = models.ForeignKey("cabinet.Cabinet", on_delete=models.CASCADE, related_name="dossiers")
    client_physique = models.ForeignKey("clients.ClientPhysique", on_delete=models.SET_NULL, null=True, blank=True, related_name="dossiers")
    client_moral = models.ForeignKey("clients.ClientMoral", on_delete=models.SET_NULL, null=True, blank=True, related_name="dossiers")
    collaborateur_responsable = models.ForeignKey("users.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="dossiers_responsables")
    avocat_en_charge = models.ForeignKey("users.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="dossiers_en_charge")

    type_affaire = models.CharField(max_length=255)
    nature_procedure = models.CharField(max_length=255, blank=True)
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.EN_COURS)
    titre = models.CharField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    notes_internes = models.TextField(blank=True)
    adversaires = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            "Liste JSON d'objets adversaires: {""nom"": ""Entreprise ABC"", ""qualite"": ""Défendeur"", ""avocat"": ""Me Dupont"", ""contact"": ""+237 699 00 00 00""}"
        ),
    )
    intervenants = models.JSONField(
        default=list,
        blank=True,
        help_text=(
            "Liste JSON d'objets intervenants: {""nom"": ""Mathieu Fouda"", ""type"": ""volontaire"", ""avocat"": ""—"", ""contact"": ""—""}"
        ),
    )

    annee = models.IntegerField(editable=False)
    index = models.IntegerField(editable=False)
    numero_dossier = models.CharField(max_length=50, unique=True, editable=False)
    reference = models.CharField(max_length=50, unique=True, null=True, editable=False)

    date_creation = models.DateTimeField(auto_now_add=True)
    date_derniere_mise_a_jour = models.DateTimeField(auto_now=True)
    date_cloture = models.DateField(null=True, blank=True)
    motif_cloture = models.TextField(blank=True)
    collaborateurs_assignes = models.ManyToManyField("users.User", blank=True, related_name="dossiers_assignes")
    documents = models.ManyToManyField("documents.Document", blank=True, related_name="dossiers")

    class Meta:
        ordering = ("-date_derniere_mise_a_jour", "numero_dossier")
        constraints = [
            models.UniqueConstraint(fields=("cabinet", "annee", "index"), name="uniq_dossier_cabinet_annee_index"),
        ]

    def clean(self):
        # Exactly one client must be set
        has_physique = bool(self.client_physique)
        has_moral = bool(self.client_moral)
        if has_physique == has_moral:
            raise ValidationError({"client_physique": "Fournir exactement un type de client.", "client_moral": "Fournir exactement un type de client."})
        # Ensure type_affaire not empty
        if not self.type_affaire or not self.type_affaire.strip():
            raise ValidationError({"type_affaire": "Le type d'affaire est requis."})
        # Ensure clients and collaborateur belong to same cabinet
        if self.client_physique and self.client_physique.cabinet_id != self.cabinet_id:
            raise ValidationError({"client_physique": "Le client physique doit appartenir au même cabinet."})
        if self.client_moral and self.client_moral.cabinet_id != self.cabinet_id:
            raise ValidationError({"client_moral": "Le client moral doit appartenir au même cabinet."})
        if self.collaborateur_responsable and getattr(self.collaborateur_responsable, "cabinet_id", None) != self.cabinet_id:
            raise ValidationError({"collaborateur_responsable": "Le collaborateur doit appartenir au même cabinet."})

    def save(self, *args, **kwargs):
        creating = self.pk is None
        if creating:
            self.annee = self.annee or timezone.now().year
            # compute next index for cabinet/year
            max_idx = Dossier.objects.filter(cabinet=self.cabinet, annee=self.annee).aggregate(Max("index")).get("index__max") or 0
            self.index = max_idx + 1
            # numero format: SLUG-YYYY-NNNN using cabinet.slug upper
            prefix = (self.cabinet.slug or "CAB").upper()
            self.numero_dossier = f"{prefix}-{self.annee}-{str(self.index).zfill(4)}"
            self.reference = self.numero_dossier
        # validations
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return self.reference
