from django.db import models

class Notification(models.Model):
    """
    Simple notification/reminder model for audiences.
    Optionally addressed to a specific user (destinataire), scoped by cabinet.
    """
    cabinet = models.ForeignKey("cabinet.Cabinet", on_delete=models.CASCADE, related_name="notifications")
    audience = models.ForeignKey("audiences.Audience", on_delete=models.CASCADE, related_name="notifications")
    destinataire = models.ForeignKey("users.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="notifications")

    titre = models.CharField(max_length=255)
    message = models.TextField()

    scheduled_for = models.DateTimeField()
    is_sent = models.BooleanField(default=False)
    sent_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-scheduled_for", "-created_at")

    def __str__(self):
        return f"Notif: {self.titre} ({self.cabinet})"
