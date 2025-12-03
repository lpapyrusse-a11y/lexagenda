from django.db import models


class Document(models.Model):
    class TypeDocument(models.TextChoices):
        PIECE = "PIECE", "Pièce"
        PREUVE = "PREUVE", "Preuve"
        RECU = "RECU", "Reçu"
        COURRIER = "COURRIER", "Courriers"
        AUTRE = "AUTRE", "Autre"

    fichier = models.FileField(upload_to="documents/")
    titre = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    type_document = models.CharField(max_length=20, choices=TypeDocument.choices, default=TypeDocument.PIECE)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "titre")

    def __str__(self):
        return self.titre
