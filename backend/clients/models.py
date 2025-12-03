from django.db import models
from django.core.validators import RegexValidator
from django.utils.translation import gettext_lazy as _

# Create your models here.

class Client(models.Model):
    """
    Abstract base model for clients with common fields.
    Two concrete models inherit from this: ClientPhysique and ClientMoral.
    """

    class TypeClient(models.TextChoices):
        PHYSIQUE = "PHYSIQUE", _("Physique")
        MORALE = "MORALE", _("Morale")

    type_client = models.CharField(max_length=10, choices=TypeClient.choices)
    email = models.EmailField(blank=True)
    telephone = models.CharField(
        max_length=20,
        blank=True,
        validators=[RegexValidator(r"^[\d+\-\s]+$", _("Téléphone invalide"))],
    )
    adresse = models.CharField(max_length=255, blank=True)
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        abstract = True


class ClientPhysique(Client):
    """
    Physical person client.
    """

    cabinet = models.ForeignKey(
        "cabinet.Cabinet",
        on_delete=models.CASCADE,
        related_name="clients_physiques",
    )
    nom = models.CharField(max_length=150)
    prenom = models.CharField(max_length=150)
    date_naissance = models.DateField(blank=True, null=True)
    profession = models.CharField(max_length=150, blank=True)
    cni_numero = models.CharField(max_length=50, blank=True)
    contact_urgence = models.CharField(max_length=255, blank=True)

    def save(self, *args, **kwargs):
        # Ensure type_client is set correctly
        self.type_client = Client.TypeClient.PHYSIQUE
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.nom} {self.prenom}"

    class Meta:
        ordering = ("-date_creation", "nom", "prenom")
        constraints = [
            # Avoid duplicate emails in the same cabinet for physical clients
            models.UniqueConstraint(
                fields=["cabinet", "email"],
                name="uniq_clientphysique_cabinet_email",
                condition=~models.Q(email=""),
            ),
        ]


class ClientMoral(Client):
    """
    Legal entity client.
    """

    cabinet = models.ForeignKey(
        "cabinet.Cabinet",
        on_delete=models.CASCADE,
        related_name="clients_moraux",
    )
    raison_sociale = models.CharField(max_length=255)
    rccm = models.CharField(max_length=100, blank=True)
    nif = models.CharField(max_length=100, blank=True)
    secteur_activite = models.CharField(max_length=255, blank=True)
    representant_nom = models.CharField(max_length=150, blank=True)
    representant_fonction = models.CharField(max_length=150, blank=True)

    def save(self, *args, **kwargs):
        # Ensure type_client is set correctly
        self.type_client = Client.TypeClient.MORALE
        super().save(*args, **kwargs)

    def __str__(self):
        return self.raison_sociale

    class Meta:
        ordering = ("-date_creation", "raison_sociale")
        constraints = [
            # Avoid duplicate "raison_sociale" within the same cabinet for legal entities
            models.UniqueConstraint(
                fields=["cabinet", "raison_sociale"],
                name="uniq_clientmoral_cabinet_raison_sociale",
            ),
        ]
