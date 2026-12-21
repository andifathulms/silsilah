"""The one email template (DECISIONS §11.22): plain text plus a simple HTML part with the wordmark, 16 px system sans
and one green button. Delivery problems are logged, never raised: a failed email must not fail a request."""
import logging
import re
from html import escape

from django.conf import settings
from django.core.mail import EmailMultiAlternatives

log = logging.getLogger(__name__)

SIGN_OFF = "Salam,\nJejak Silsilah"
P = "margin:0 0 16px"


def _html(text):
    """Escaped text, line breaks kept, digit runs in a serif whose zero has no slash (§11.21)."""
    digits = r'<span style="font-family:Georgia,serif">\g<0></span>'
    return re.sub(r"\d[\d.,:]*", digits, escape(text)).replace("\n", "<br>")


def send_email(to, subject, paragraphs, button=None):
    """`button` = (label, url): shown once as a button, and written out in the text part. True when it was handed over."""
    to = [address for address in to if address]
    if not to:
        return False
    text = list(paragraphs) + ([f"{button[0]}: {button[1]}"] if button else []) + [SIGN_OFF]
    cells = [f'<p style="{P}">{_html(p)}</p>' for p in paragraphs]
    if button:
        cells.append(
            f'<p style="margin:8px 0 24px"><a href="{escape(button[1], quote=True)}" style="display:inline-block;'
            "padding:14px 24px;border-radius:10px;background:#175A3E;color:#ffffff;font-weight:600;"
            f'text-decoration:none">{escape(button[0])}</a></p>'
        )
    cells.append(f'<p style="{P}">{_html(SIGN_OFF)}</p>')
    html = (
        '<!doctype html><html lang="id"><body style="margin:0;padding:24px;background:#ffffff;color:#14201A;'
        "font:16px/24px -apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif\">"
        '<div style="max-width:560px;margin:0 auto">'
        f'<p style="margin:0 0 24px"><img src="{settings.FRONTEND_URL}/email/wordmark.png" alt="Jejak Silsilah" '
        'height="32" style="display:block;height:32px;width:auto;border:0"></p>' + "".join(cells) + "</div></body></html>"
    )
    try:
        message = EmailMultiAlternatives(subject, "\n\n".join(text), settings.DEFAULT_FROM_EMAIL, to)
        message.attach_alternative(html, "text/html")
        message.send()
        return True
    except Exception:  # noqa: BLE001 - any transport error is non-fatal
        log.exception("Could not send email %r", subject)
        return False
