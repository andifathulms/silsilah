"""Verify the ID token Google Identity Services hands the browser for "Masuk
dengan Google" (same approach as dearguest). The token is a JWT signed with
one of Google's rotating keys; the keys are fetched and cached for an hour."""
import jwt
from django.conf import settings

CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs"
ISSUERS = {"accounts.google.com", "https://accounts.google.com"}

_keys = None


class GoogleTokenError(Exception):
    pass


def verify(credential):
    """The token's claims, or GoogleTokenError. Checks the signature, expiry,
    audience (our client id), issuer and that Google verified the email."""
    global _keys
    if not settings.GOOGLE_CLIENT_ID or not credential:
        raise GoogleTokenError("not configured")
    if _keys is None:
        _keys = jwt.PyJWKClient(CERTS_URL, cache_keys=True, lifespan=3600)
    try:
        key = _keys.get_signing_key_from_jwt(credential)
        claims = jwt.decode(
            credential, key.key, algorithms=["RS256"],
            audience=settings.GOOGLE_CLIENT_ID, leeway=30,
        )
    except jwt.PyJWTError as exc:
        raise GoogleTokenError(str(exc)) from exc
    if claims.get("iss") not in ISSUERS or not claims.get("sub"):
        raise GoogleTokenError("bad issuer")
    if not claims.get("email") or claims.get("email_verified") is not True:
        raise GoogleTokenError("email not verified")
    return claims
