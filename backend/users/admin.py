from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models_user import User
from cabinet.models import Cabinet, InvitationCollaborateur

@admin.register(Cabinet)
class CabinetAdmin(admin.ModelAdmin):
    list_display = ("nom", "email", "telephone", "slug", "date_creation")
    search_fields = ("nom", "email")
    prepopulated_fields = {"slug": ("nom",)}

@admin.register(InvitationCollaborateur)
class InvitationAdmin(admin.ModelAdmin):
    list_display = ("email_invite", "cabinet", "code", "utilise", "created_at")
    search_fields = ("email_invite",)
    list_filter = ("utilise",)

@admin.register(User)
class UserAdmin(BaseUserAdmin):
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (_("Informations personnelles"), {"fields": ("first_name", "last_name", "phone")}),
        (_("Rôle et cabinet"), {"fields": ("role", "cabinet")}),
        (_("Permissions"), {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        (_("Dates importantes"), {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "password1", "password2", "role"),
        }),
    )
    list_display = ("email", "first_name", "last_name", "role", "cabinet", "is_staff")
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)

    # Adapter au modèle sans username
    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        form.base_fields.pop("username", None)
        return form
