"""Gender is "male", "female", or empty when not known: there is no third
option. Older spellings ("M", "Laki-laki", "F", "Perempuan", "wanita") are
read as the two values; anything else is refused."""
from rest_framework import serializers

MALE, FEMALE = "male", "female"


def normalize_gender(value):
    v = str(value or "").strip().lower()
    if not v:
        return ""
    if v in ("m", "male", "l", "laki-laki", "laki", "pria") or v.startswith("laki"):
        return MALE
    if v in ("f", "female", "p", "perempuan", "w", "wanita"):
        return FEMALE
    raise serializers.ValidationError("Pilih laki-laki atau perempuan, atau kosongkan.")
