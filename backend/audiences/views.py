from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.decorators import action
from django.utils import timezone
from django.conf import settings
from .models import Audience

def _ics_datetime(dt):
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    dt = dt.astimezone(timezone.utc)
    return dt.strftime("%Y%m%dT%H%M%SZ")

class IsAvocatChef(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return getattr(request.user, "role", None) == "AVOCAT_CHEF"

class AudienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Audience
        fields = "__all__"
        read_only_fields = ("cabinet", "reference", "date_heure", "created_at", "updated_at")

    def validate(self, attrs):
        da = attrs.get("date_audience", getattr(self.instance, "date_audience", None))
        ht = attrs.get("heure", getattr(self.instance, "heure", None))
        if da and ht and not getattr(settings, "AUDIENCES_ALLOW_PAST", False):
            dt = timezone.make_aware(timezone.datetime.combine(da, ht), timezone.get_current_timezone())
            if dt < timezone.now():
                raise serializers.ValidationError({"date_audience": "La date/heure ne peut pas être dans le passé."})
        return attrs

class AudienceViewSet(viewsets.ModelViewSet):
    queryset = Audience.objects.select_related("dossier", "cabinet").all()
    serializer_class = AudienceSerializer
    permission_classes = (permissions.IsAuthenticated, IsAvocatChef)
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ("cabinet", "dossier", "statut", "type_audience")
    search_fields = ("lieu", "compte_rendu", "decision", "dossier__numero_dossier", "reference")
    ordering_fields = ("date_heure", "created_at")
    ordering = ("-date_heure",)

    def get_queryset(self):
        user = getattr(self.request, "user", None)
        cabinet_id = getattr(user, "cabinet_id", None)
        qs = super().get_queryset()
        if cabinet_id:
            qs = qs.filter(cabinet_id=cabinet_id)
        return qs

    @action(detail=True, methods=["get"], url_path="export-ics")
    def export_ics(self, request, pk=None):
        audience = self.get_object()
        now = timezone.now()
        dtstart = audience.date_heure
        dtend = dtstart + timezone.timedelta(minutes=audience.duree_minutes or 60)
        lines = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//LexAgenda//Audiences//FR",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            f"UID:audience-{audience.id}@lexagenda",
            f"DTSTAMP:{_ics_datetime(now)}",
            f"DTSTART:{_ics_datetime(dtstart)}",
            f"DTEND:{_ics_datetime(dtend)}",
            f"SUMMARY:Audience - {audience.dossier.numero_dossier}",
            f"DESCRIPTION:Juridiction: {audience.juridiction}\\nLieu: {audience.lieu}\\nStatut: {audience.statut}",
            f"LOCATION:{audience.lieu}",
            "END:VEVENT",
            "END:VCALENDAR",
        ]
        content = "\r\n".join(lines)
        headers = {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": f"inline; filename=audience-{audience.id}.ics",
        }
        return Response(content, headers=headers)

    @action(detail=False, methods=["get"], url_path="export-calendar")
    def export_calendar(self, request):
        qs = self.filter_queryset(self.get_queryset())
        now = timezone.now()
        lines = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//LexAgenda//Audiences//FR",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
        ]
        for a in qs:
            dtstart = a.date_heure
            dtend = dtstart + timezone.timedelta(minutes=a.duree_minutes or 60)
            lines.extend([
                "BEGIN:VEVENT",
                f"UID:audience-{a.id}@lexagenda",
                f"DTSTAMP:{_ics_datetime(now)}",
                f"DTSTART:{_ics_datetime(dtstart)}",
                f"DTEND:{_ics_datetime(dtend)}",
                f"SUMMARY:Audience - {a.dossier.numero_dossier}",
                f"DESCRIPTION:Juridiction: {a.juridiction}\\nLieu: {a.lieu}\\nStatut: {a.statut}",
                f"LOCATION:{a.lieu}",
                "END:VEVENT",
            ])
        lines.append("END:VCALENDAR")
        content = "\r\n".join(lines)
        headers = {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": "inline; filename=audiences.ics",
        }
        return Response(content, headers=headers)
