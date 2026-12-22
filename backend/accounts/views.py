from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import emails, google
from .auth import touch
from .models import AccountProfile, GoogleIdentity
from .serializers import UserSerializer, find_by_credentials, password_codes, register, register_errors
from .throttle import allow_reset
from .usernames import username_from


def invalid(fields):
    """400 with a code per field: {"detail", "code": "invalid", "email": ["email_taken"]}."""
    return Response({"detail": "Periksa kembali isian.", "code": "invalid", **fields}, status=status.HTTP_400_BAD_REQUEST)


def signed_in(user, http=status.HTTP_200_OK, **extra):
    token, _ = Token.objects.get_or_create(user=user)
    touch(user)
    return Response({"token": token.key, "user": UserSerializer(user).data, **extra}, status=http)


INACTIVE = {"detail": "Akun ini sedang dinonaktifkan.", "code": "inactive"}


class RegisterView(APIView):
    """POST {name, email, password, username?}."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        errors = register_errors(request.data)
        if errors:
            return invalid(errors)
        return signed_in(register(request.data), status.HTTP_201_CREATED)


class LoginView(APIView):
    """POST {identifier, password}; `identifier` is an email or a username (`username` still works)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        identifier = request.data.get("identifier") or request.data.get("username")
        user = find_by_credentials(identifier, request.data.get("password"))
        if user is None:
            return Response(
                {"detail": "Email/nama pengguna atau kata sandi tidak cocok.", "code": "invalid_credentials"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not user.is_active:
            return Response(INACTIVE, status=status.HTTP_403_FORBIDDEN)
        return signed_in(user)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfileNameSerializer(serializers.Serializer):
    """The only things an account changes about itself here: its own name."""

    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, allow_blank=True, required=False)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        ser = ProfileNameSerializer(data=request.data, partial=False)
        ser.is_valid(raise_exception=True)
        user = request.user
        for field, value in ser.validated_data.items():
            setattr(user, field, value)
        user.save(update_fields=list(ser.validated_data))
        return Response(UserSerializer(user).data)


class GoogleLoginView(APIView):
    """"Masuk dengan Google". GET tells the client whether it is on (and the
    client id for the button); POST {credential} takes the ID token from Google
    Identity Services and logs in, creating the account the first time.

    An email that already belongs to a password account is linked only when that
    account proved it owns the address (AccountProfile.email_verified_at, set by
    a used reset link). Otherwise 409 email_taken: whoever registered it first
    may not own the address, and linking would hand them the Google user's
    trees (account pre-hijacking)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"client_id": settings.GOOGLE_CLIENT_ID or None})

    def post(self, request):
        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {"detail": "Masuk dengan Google belum tersedia."},
                status=status.HTTP_404_NOT_FOUND,
            )
        try:
            claims = google.verify(request.data.get("credential"))
        except google.GoogleTokenError:
            return Response(
                {"detail": "Masuk dengan Google gagal. Coba lagi."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        identity = GoogleIdentity.objects.select_related("user").filter(sub=claims["sub"]).first()
        created = False
        if identity:
            user = identity.user
            if not user.is_active:
                return Response(INACTIVE, status=status.HTTP_403_FORBIDDEN)
        else:
            email = claims["email"].strip().lower()
            owner = User.objects.filter(email__iexact=email).order_by("id").first()
            if owner:
                profile = AccountProfile.objects.filter(user=owner, email_verified_at__isnull=False).first()
                if not profile or hasattr(owner, "google_identity"):
                    return Response(
                        {"detail": "Email Google ini sudah dipakai akun yang masuk dengan kata sandi.", "code": "email_taken"},
                        status=status.HTTP_409_CONFLICT,
                    )
                if not owner.is_active:
                    return Response(INACTIVE, status=status.HTTP_403_FORBIDDEN)
                GoogleIdentity.objects.create(user=owner, sub=claims["sub"])
                return signed_in(owner, created=False)
            with transaction.atomic():
                user = User.objects.create_user(
                    username=username_from(email),
                    email=email,
                    first_name=(claims.get("given_name") or "")[:150],
                    last_name=(claims.get("family_name") or "")[:150],
                )
                user.set_unusable_password()
                user.save(update_fields=["password"])
                GoogleIdentity.objects.create(user=user, sub=claims["sub"])
            created = True
        if user.email.lower() == claims["email"].strip().lower():
            AccountProfile.mark_verified(user)
        return signed_in(user, status.HTTP_201_CREATED if created else status.HTTP_200_OK, created=created)


def _user_for_link(uid, token):
    """The active user a reset link belongs to, or None when it is wrong, used or older than 2 hours."""
    try:
        user = User.objects.filter(pk=force_str(urlsafe_base64_decode(uid or "")), is_active=True).first()
    except (TypeError, ValueError, OverflowError):
        return None
    return user if user and default_token_generator.check_token(user, token or "") else None


LINK_INVALID = {"detail": "Tautan sudah tidak berlaku.", "code": "link_invalid"}


class PasswordResetView(APIView):
    """POST {email}: always 204, whether or not the address has an account (and when it was asked too often)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        email = str(request.data.get("email") or "").strip()
        if email and allow_reset(request, email):
            for user in User.objects.filter(email__iexact=email, is_active=True).order_by("id")[:5]:
                if user.has_usable_password():
                    uid = urlsafe_base64_encode(force_bytes(user.pk))
                    emails.password_reset(user, uid, default_token_generator.make_token(user))
                else:
                    emails.uses_google(user)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetCheckView(APIView):
    """GET ?uid=&token=: is this link still good?"""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        if _user_for_link(request.query_params.get("uid"), request.query_params.get("token")):
            return Response({"ok": True})
        return Response(LINK_INVALID, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetConfirmView(APIView):
    """POST {uid, token, password}: new password, every old session out, signed in here."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = _user_for_link(request.data.get("uid"), request.data.get("token"))
        if not user:
            return Response(LINK_INVALID, status=status.HTTP_400_BAD_REQUEST)
        password = str(request.data.get("password") or "")
        codes = password_codes(password, user) if password else ["required"]
        if codes:
            return invalid({"password": codes})
        with transaction.atomic():
            user.set_password(password)
            user.save(update_fields=["password"])
            AccountProfile.mark_verified(user)
            Token.objects.filter(user=user).delete()
        return signed_in(user)
