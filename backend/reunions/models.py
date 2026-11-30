from django.contrib.auth.models import User
from django.db import models

from trees.models import Tree


class Reunion(models.Model):
    """A family gathering (halal bihalal, arisan keluarga, annual trah
    reunion) that tree members RSVP to. Creating one is a Paguyuban feature."""

    tree = models.ForeignKey(Tree, on_delete=models.CASCADE, related_name="reunions")
    title = models.CharField(max_length=200)
    starts_at = models.DateTimeField()
    location = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts_at"]

    def __str__(self):
        return f"{self.title} ({self.tree})"


class RSVP(models.Model):
    YES = "yes"
    MAYBE = "maybe"
    NO = "no"
    CHOICES = [(YES, "Coming"), (MAYBE, "Maybe"), (NO, "Can't come")]

    reunion = models.ForeignKey(Reunion, on_delete=models.CASCADE, related_name="rsvps")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="rsvps")
    status = models.CharField(max_length=5, choices=CHOICES)
    guests = models.PositiveSmallIntegerField(default=0)  # people coming with them
    note = models.CharField(max_length=200, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("reunion", "user")

    def __str__(self):
        return f"{self.user} → {self.reunion}: {self.status}"
