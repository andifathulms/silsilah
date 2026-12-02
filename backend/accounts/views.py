import re

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import google
from .auth import touch
from .models import GoogleIdentity
from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        touch(user)
        return Response(
            {"token": token.key, "user": UserSerializer(user).data},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        touch(user)
        return Response({"token": token.key, "user": UserSerializer(user).data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class GoogleLoginView(APIView):
    """"Masuk dengan Google". GET tells the client whether it is on (and the
    client id for the button); POST {credential} takes the ID token from Google
    Identity Services and logs in, creating the account the first time.

    An email that already belongs to a password account is not linked
    automatically: whoever registered it first may not own the address, and
    linking would hand them the Google user's trees (account pre-hijacking)."""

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
                return Response(
                    {"detail": "Akun ini dinonaktifkan."}, status=status.HTTP_403_FORBIDDEN
                )
        else:
            email = claims["email"].strip().lower()
            if User.objects.filter(email__iexact=email).exists():
                return Response(
                    {
                        "detail": "Email ini sudah terdaftar. Masuk dengan username dan kata sandi Anda.",
                        "code": "email_taken",
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            with transaction.atomic():
                user = User.objects.create_user(
                    username=_username_from(email),
                    email=email,
                    first_name=(claims.get("given_name") or "")[:150],
                    last_name=(claims.get("family_name") or "")[:150],
                )
                user.set_unusable_password()
                user.save(update_fields=["password"])
                GoogleIdentity.objects.create(user=user, sub=claims["sub"])
            created = True
        token, _ = Token.objects.get_or_create(user=user)
        touch(user)
        return Response(
            {"token": token.key, "user": UserSerializer(user).data, "created": created},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


def _username_from(email):
    """dinda.raka@gmail.com -> dinda.raka (or dinda.raka2, 3, ... when taken)."""
    base = re.sub(r"[^a-z0-9._]", "", email.split("@")[0].lower())[:24] or "pengguna"
    name, n = base, 1
    while User.objects.filter(username__iexact=name).exists():
        n += 1
        name = f"{base}{n}"
    return name
