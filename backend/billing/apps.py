from django.apps import AppConfig


class BillingConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "billing"
    verbose_name = "Billing & plans"

    def ready(self):
        from django.contrib.auth.models import User
        from django.core.cache import cache
        from django.db.models.signals import post_delete, post_save

        # Who is a superadmin decides whose trees get the top plan
        # (entitlements.effective_plan); forget the cached list on any change.
        def forget(**kwargs):
            cache.delete("billing:superuser_ids")

        post_save.connect(forget, sender=User, dispatch_uid="billing-superusers-save", weak=False)
        post_delete.connect(forget, sender=User, dispatch_uid="billing-superusers-delete", weak=False)
