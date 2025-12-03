from django.contrib import admin
from .models import Audience

@admin.register(Audience)
class AudienceAdmin(admin.ModelAdmin):
    list_display = ("reference", "dossier", "date_heure", "lieu", "type_audience", "statut", "created_at")
    search_fields = ("reference", "lieu", "compte_rendu", "decision", "dossier__reference", "dossier__numero_dossier")
    list_filter = ("statut", "type_audience")
    autocomplete_fields = ("dossier", "avocat_responsable")

# Register your models here.
