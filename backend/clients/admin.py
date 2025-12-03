from django.contrib import admin
from .models import ClientPhysique, ClientMoral

# Register your models here.

@admin.register(ClientPhysique)
class ClientPhysiqueAdmin(admin.ModelAdmin):
    list_display = ("nom", "prenom", "email", "telephone", "cabinet", "date_creation")
    search_fields = ("nom", "prenom", "email", "telephone")
    list_filter = ("cabinet",)

@admin.register(ClientMoral)
class ClientMoralAdmin(admin.ModelAdmin):
    list_display = ("raison_sociale", "email", "telephone", "cabinet", "date_creation")
    search_fields = ("raison_sociale", "email", "telephone", "rccm", "nif")
    list_filter = ("cabinet",)
