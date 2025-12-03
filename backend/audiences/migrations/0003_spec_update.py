from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('audiences', '0002_audience_duree_minutes'),
        ('documents', '0001_initial'),
        ('users', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='audience',
            name='reference',
            field=models.CharField(max_length=50, unique=True, editable=False, default=''),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='audience',
            name='avocat_responsable',
            field=models.ForeignKey(on_delete=django.db.models.deletion.SET_NULL, null=True, blank=True, related_name='audiences_responsables', to='users.user'),
        ),
        migrations.AddField(
            model_name='audience',
            name='date_audience',
            field=models.DateField(null=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='heure',
            field=models.TimeField(null=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='type_audience',
            field=models.CharField(max_length=50, choices=[
                ('PREMIERE_COMPARUTION', 'Première comparution'),
                ('MISE_EN_ETAT', 'Mise en état'),
                ('DELIBERE', 'Délibéré'),
                ('PLAIDOIRIE', 'Plaidoirie'),
                ('FIXATION', 'Fixation'),
                ('RENVOI', 'Renvoi'),
                ('AUTRE', 'Autre'),
            ], default='AUTRE'),
        ),
        migrations.AddField(
            model_name='audience',
            name='juges',
            field=models.JSONField(default=list, blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='parties_presentes',
            field=models.JSONField(default=list, blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='parties_absentes',
            field=models.JSONField(default=list, blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='motif_report',
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='nouvelle_date',
            field=models.DateField(null=True, blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='decision',
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name='audience',
            name='documents',
            field=models.ManyToManyField(blank=True, related_name='audiences', to='documents.document'),
        ),
        migrations.RemoveField(
            model_name='audience',
            name='juridiction',
        ),
        migrations.AlterField(
            model_name='audience',
            name='statut',
            field=models.CharField(
                max_length=20,
                choices=[
                    ('PROGRAMMEE', 'Programmée'),
                    ('EN_COURS', 'En cours'),
                    ('TERMINEE', 'Terminée'),
                    ('REPORTEE', 'Reportée'),
                    ('ANNULEE', 'Annulée'),
                ],
                default='PROGRAMMEE',
            ),
        ),
    ]

