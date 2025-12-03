from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from django.conf import settings

from audiences.models import Audience
from .models import Notification

@receiver(post_save, sender=Audience)
def create_j_minus_1_notification(sender, instance: Audience, created, **kwargs):
    """
    Create a J-1 reminder notification when a new Audience is created.
    - Scheduled one day before the audience at the same hour.
    - Scoped by cabinet.
    - If a collaborateur_responsable exists on the dossier, set as destinataire.
    - Skip creation if the scheduled time would be in the past.
    """
    if not created:
        return
    if not getattr(settings, "AUDIENCES_CREATE_J_MINUS_1_NOTIFICATION", True):
        return

    dt = instance.date_heure
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    scheduled_for = dt - timezone.timedelta(days=1)

    now = timezone.now()
    if scheduled_for <= now:
        # Do not create notifications scheduled in the past
        return

    destinataire = getattr(instance.dossier, "collaborateur_responsable", None)

    Notification.objects.create(
        cabinet_id=instance.cabinet_id,
        audience=instance,
        destinataire=destinataire if destinataire else None,
        titre=f"Rappel Audience - {instance.dossier.numero_dossier}",
        message=(
            f"Audience prévue le {dt.strftime('%d/%m/%Y %H:%M')}\n"
            f"Lieu: {instance.lieu}\n"
            f"Juridiction: {instance.juridiction}"
        ),
        scheduled_for=scheduled_for,
    )