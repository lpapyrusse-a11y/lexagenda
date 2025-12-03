from django.db import models
from django.utils.text import slugify
from django.core.validators import RegexValidator
import uuid

class Cabinet(models.Model):
    nom = models.CharField(max_length=255)
    adresse = models.CharField(max_length=255, blank=True)
    telephone = models.CharField(max_length=20, blank=True, validators=[RegexValidator(r"^[\d+\-\s]+$")])
    email = models.EmailField(blank=True)
    date_creation = models.DateField(auto_now_add=True)
    slug = models.SlugField(unique=True, max_length=255)
    logo = models.ImageField(upload_to="logos/", blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.nom)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nom

class InvitationCollaborateur(models.Model):
    code = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    cabinet = models.ForeignKey(Cabinet, related_name="invitations", on_delete=models.CASCADE)
    email_invite = models.EmailField()
    utilise = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Invitation {self.email_invite} ({self.cabinet})"
