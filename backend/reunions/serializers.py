from rest_framework import serializers

from accounts.display import display_name

from .models import RSVP, Reunion


class ReunionSerializer(serializers.ModelSerializer):
    counts = serializers.SerializerMethodField()
    my_rsvp = serializers.SerializerMethodField()
    attendees = serializers.SerializerMethodField()
    # Kept in the payload for old clients; the page never shows a username.
    created_by_username = serializers.CharField(source="created_by.username", read_only=True, default=None)

    class Meta:
        model = Reunion
        fields = [
            "id", "title", "starts_at", "location", "description",
            "created_by_username", "created_at", "counts", "my_rsvp", "attendees",
        ]
        read_only_fields = ["id", "created_by_username", "created_at"]

    def _rsvps(self, obj):
        cache = getattr(obj, "_rsvp_cache", None)
        if cache is None:
            cache = list(obj.rsvps.select_related("user").order_by("updated_at"))
            obj._rsvp_cache = cache
        return cache

    def get_counts(self, obj):
        rs = self._rsvps(obj)
        yes = [r for r in rs if r.status == RSVP.YES]
        return {
            "yes": len(yes),
            "maybe": sum(1 for r in rs if r.status == RSVP.MAYBE),
            "no": sum(1 for r in rs if r.status == RSVP.NO),
            # Headcount for catering: confirmed members plus their guests.
            "headcount": len(yes) + sum(r.guests for r in yes),
        }

    def get_my_rsvp(self, obj):
        user = self.context["request"].user
        mine = next((r for r in self._rsvps(obj) if r.user_id == user.id), None)
        return {"status": mine.status, "guests": mine.guests, "note": mine.note} if mine else None

    def get_attendees(self, obj):
        return [
            {"name": display_name(r.user), "status": r.status, "guests": r.guests}
            for r in self._rsvps(obj)
            if r.status != RSVP.NO
        ]


class RSVPSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=RSVP.CHOICES)
    guests = serializers.IntegerField(min_value=0, max_value=20, default=0)
    note = serializers.CharField(max_length=200, required=False, allow_blank=True)
