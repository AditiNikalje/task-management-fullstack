from django.contrib.auth import models as auth_models
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.AlterModelManagers(
            name="user",
            managers=[
                ("objects", auth_models.UserManager()),
            ],
        ),
    ]
