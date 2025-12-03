from django.contrib import admin
from .models import Notification

# Register your models here.

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("titre", "cabinet", "destinataire", "scheduled_for", "is_sent", "created_at")
    search_fields = ("titre", "message")
    list_filter = ("cabinet", "is_sent")
    autocomplete_fields = ("audience", "destinataire")
