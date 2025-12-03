from django.contrib import admin
from .models import Dossier

@admin.register(Dossier)
class DossierAdmin(admin.ModelAdmin):
    list_display = ("reference", "titre", "cabinet", "statut", "avocat_en_charge", "date_derniere_mise_a_jour")
    search_fields = ("reference", "titre", "type_affaire", "nature_procedure", "description")
    list_filter = ("cabinet", "statut", "annee")
    autocomplete_fields = ("cabinet", "client_physique", "client_moral", "collaborateur_responsable", "avocat_en_charge")

# Register your models here.
