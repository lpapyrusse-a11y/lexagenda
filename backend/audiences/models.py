from django.db import models
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.conf import settings

class Audience(models.Model):
    class Statut(models.TextChoices):
        PROGRAMMEE = "PROGRAMMEE", "Programmée"
        EN_COURS = "EN_COURS", "En cours"
        TERMINEE = "TERMINEE", "Terminée"
        REPORTEE = "REPORTEE", "Reportée"
        ANNULEE = "ANNULEE", "Annulée"

    class TypeAudience(models.TextChoices):
        PREMIERE_COMPARUTION = "PREMIERE_COMPARUTION", "Première comparution"
        MISE_EN_ETAT = "MISE_EN_ETAT", "Mise en état"
        DELIBERE = "DELIBERE", "Délibéré"
        PLAIDOIRIE = "PLAIDOIRIE", "Plaidoirie"
        FIXATION = "FIXATION", "Fixation"
        RENVOI = "RENVOI", "Renvoi"
        AUTRE = "AUTRE", "Autre"

    cabinet = models.ForeignKey("cabinet.Cabinet", on_delete=models.CASCADE, related_name="audiences", editable=False)
    dossier = models.ForeignKey("dossiers.Dossier", on_delete=models.CASCADE, related_name="audiences")
    avocat_responsable = models.ForeignKey("users.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="audiences_responsables")

    reference = models.CharField(max_length=50, unique=True, editable=False)

    date_audience = models.DateField()
    heure = models.TimeField()
    date_heure = models.DateTimeField(editable=False)

    lieu = models.CharField(max_length=255)
    type_audience = models.CharField(max_length=50, choices=TypeAudience.choices, default=TypeAudience.AUTRE)
    juges = models.JSONField(default=list, blank=True)

    parties_presentes = models.JSONField(default=list, blank=True)
    parties_absentes = models.JSONField(default=list, blank=True)

    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.PROGRAMMEE)
    motif_report = models.TextField(blank=True)
    nouvelle_date = models.DateField(null=True, blank=True)

    compte_rendu = models.TextField(blank=True)
    decision = models.TextField(blank=True)

    documents = models.ManyToManyField("documents.Document", blank=True, related_name="audiences")

    duree_minutes = models.PositiveIntegerField(default=60)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-date_heure", "-created_at")

    def clean(self):
        if not self.dossier_id:
            raise ValidationError({"dossier": "Le dossier est requis."})
        if not self.lieu or not self.lieu.strip():
            raise ValidationError({"lieu": "Le lieu est requis."})
        if self.statut == self.Statut.REPORTEE and not self.nouvelle_date:
            raise ValidationError({"nouvelle_date": "La nouvelle date est requise en cas de report."})
        if self.cabinet_id and self.dossier and self.dossier.cabinet_id != self.cabinet_id:
            raise ValidationError({"cabinet": "Le cabinet de l'audience doit correspondre à celui du dossier."})

    def save(self, *args, **kwargs):
        if not self.cabinet_id and self.dossier_id:
            self.cabinet_id = self.dossier.cabinet_id

        if self.date_audience and self.heure:
            self.date_heure = timezone.make_aware(
                timezone.datetime.combine(self.date_audience, self.heure),
                timezone.get_current_timezone(),
            )

        if not self.reference:
            year = (self.date_audience or timezone.now().date()).year
            count = Audience.objects.filter(cabinet_id=self.cabinet_id, date_heure__year=year).count() + 1
            self.reference = f"AUD-{year}-{count:05d}"

        if not self.duree_minutes:
            self.duree_minutes = getattr(settings, "AUDIENCES_DEFAULT_DURATION_MINUTES", 60)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Audience {self.reference} - {self.dossier}"
