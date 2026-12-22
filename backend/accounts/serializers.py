from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email as check_email
from rest_framework import serializers

from .display import display_name
from .usernames import username_from


class UserSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    gender = serializers.SerializerMethodField()
    google_linked = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name", "display_name", "gender", "google_linked", "is_staff",
            "is_superuser",
        ]
        read_only_fields = ["is_staff", "is_superuser"]

    def get_display_name(self, user):
        return display_name(user)

    def get_google_linked(self, user):
        """Signs in with Google (the identity the backoffice also reads)."""
        return hasattr(user, "google_identity")

    def get_gender(self, user):
        """The gender of the first person this account claimed in any tree (the shape of its initial); "" if none."""
        from people.models import Person

        return Person.objects.filter(claimed_by=user).order_by("id").values_list("gender", flat=True).first() or ""


def password_codes(password, user=None):
    """Codes of the validators that refuse `password` ([] = accepted). The similarity validator's code
    (password_too_similar) is reported as password_too_common: same advice, one sentence."""
    try:
        validate_password(password, user)
        return []
    except DjangoValidationError as e:
        codes = ["password_too_common" if err.code == "password_too_similar" else err.code for err in e.error_list]
        return list(dict.fromkeys(codes))


def register_errors(data):
    """{field: [codes]} for a sign-up body; {} when it is fine."""
    text = lambda key: str(data.get(key) or "").strip()  # noqa: E731
    name, email, username = text("name"), text("email"), text("username")
    password = str(data.get("password") or "")
    errors = {}
    if not name:
        errors["name"] = ["required"]
    elif len(name) > 150:
        errors["name"] = ["max_length"]
    if not email:
        errors["email"] = ["required"]
    else:
        try:
            check_email(email)
            if User.objects.filter(email__iexact=email).exists():
                errors["email"] = ["email_taken"]
        except DjangoValidationError:
            errors["email"] = ["invalid"]
    if not password:
        errors["password"] = ["required"]
    else:
        codes = password_codes(password, User(first_name=name[:150], email=email))
        if codes:
            errors["password"] = codes
    if username and User.objects.filter(username__iexact=username).exists():
        errors["username"] = ["unique"]
    return errors


def register(data):
    """Create the account of a body that `register_errors` accepted."""
    email = str(data["email"]).strip().lower()
    username = str(data.get("username") or "").strip() or username_from(email)
    return User.objects.create_user(
        username=username, email=email, password=str(data["password"]), first_name=str(data["name"]).strip()
    )


def find_by_credentials(identifier, password):
    """The account for an email or a username plus password, or None. An email may belong to several old accounts:
    the first active one whose password matches wins; an inactive match is returned so the view can say so."""
    identifier = (identifier or "").strip()
    if not identifier or not password:
        return None
    field = "email__iexact" if "@" in identifier else "username__iexact"
    matches = [u for u in User.objects.filter(**{field: identifier}).order_by("id")[:5] if u.check_password(password)]
    return next((u for u in matches if u.is_active), matches[0] if matches else None)
