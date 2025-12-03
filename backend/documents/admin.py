from django.contrib import admin
from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ("titre", "type_document", "created_at")
    search_fields = ("titre", "description")
    list_filter = ("type_document",)
