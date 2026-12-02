"""Article bodies: a small Markdown subset, rendered here and only here, so
readers and search engines get the same HTML. Everything is escaped first;
only the markup below comes out. Widen it here, with tests, never by passing
raw HTML through.

    ## Judul bagian / ### Sub-judul        > kutipan
    **tebal**, *miring*, [tautan](https://…) - daftar / 1. daftar bernomor
    ![teks alt](/api/blog/images/3/ "keterangan")   (an image on its own line)
    ---                                               (a divider)
A single line break inside a paragraph is kept."""
import re
from html import escape

from django.conf import settings
from django.utils.text import slugify

WORDS_PER_MINUTE = 200

_SAFE_URL = re.compile(r"^(https?://|/(?!/)|#|mailto:)", re.I)
_IMAGE_LINE = re.compile(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$')
_HEADING = re.compile(r"^(#{1,3})\s+(.+)$")
_UL = re.compile(r"^[-*]\s+(.+)$")
_OL = re.compile(r"^\d+[.)]\s+(.+)$")


def _url(raw):
    """A link or image address if it's one we allow, else None. `raw` is
    already HTML-escaped."""
    url = raw.strip()
    return url if _SAFE_URL.match(url) else None


def _is_own(url):
    origin = settings.FRONTEND_URL.rstrip("/")
    return bool(origin) and url.startswith(origin)


def _emphasis(text):
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])", r"<em>\1</em>", text)
    return re.sub(r"(?<![_\w])_(?!\s)(.+?)(?<!\s)_(?![_\w])", r"<em>\1</em>", text)


def _inline(text):
    """Escape, then links, bold and italic. Links are set aside while emphasis
    is applied, so an underscore or asterisk in an address stays put."""
    out = escape(text.replace("\x00", ""), quote=True)
    links = []

    def link(m):
        url = _url(m.group(2))
        if not url:
            return m.group(1)
        external = url.lower().startswith(("http://", "https://")) and not _is_own(url)
        rel = ' rel="noopener" target="_blank"' if external else ""
        links.append(f'<a href="{url}"{rel}>{_emphasis(m.group(1))}</a>')
        return f"\x00{len(links) - 1}\x00"

    out = _emphasis(re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, out))
    return re.sub(r"\x00(\d+)\x00", lambda m: links[int(m.group(1))], out)


def heading_id(text):
    return slugify(text)[:60] or "bagian"


def render(markdown):
    """HTML for an article body. Unknown or unsafe markup comes out as text."""
    lines = (markdown or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    html, para, items, quote = [], [], [], []
    kind = None

    def flush_para():
        if para:
            html.append("<p>" + "<br>".join(_inline(line) for line in para) + "</p>")
            para.clear()

    def flush_list():
        nonlocal kind
        if items:
            tag = "ol" if kind == "ol" else "ul"
            html.append(f"<{tag}>" + "".join(f"<li>{_inline(i)}</li>" for i in items) + f"</{tag}>")
            items.clear()
        kind = None

    def flush_quote():
        if quote:
            html.append("<blockquote>" + "".join(f"<p>{_inline(q)}</p>" for q in quote if q) + "</blockquote>")
            quote.clear()

    def flush_all():
        flush_para()
        flush_list()
        flush_quote()

    for raw in lines:
        line = raw.strip()
        if not line:
            flush_all()
            continue
        if line.startswith(">"):
            flush_para()
            flush_list()
            quote.append(line[1:].strip())
            continue
        flush_quote()
        m = _UL.match(line) or _OL.match(line)
        if m:
            flush_para()
            new_kind = "ul" if _UL.match(line) else "ol"
            if kind and kind != new_kind:
                flush_list()
            kind = new_kind
            items.append(m.group(1))
            continue
        flush_list()
        if line in ("---", "***", "___"):
            flush_para()
            html.append("<hr>")
            continue
        m = _HEADING.match(line)
        if m:
            flush_para()
            level = 2 if len(m.group(1)) <= 2 else 3
            text = m.group(2).strip()
            html.append(f'<h{level} id="{heading_id(text)}">{_inline(text)}</h{level}>')
            continue
        m = _IMAGE_LINE.match(line)
        if m:
            src = _url(escape(m.group(2), quote=True))
            if src:
                flush_para()
                alt, caption = escape(m.group(1), quote=True), m.group(3)
                figcap = f"<figcaption>{_inline(caption)}</figcaption>" if caption else ""
                html.append(f'<figure><img src="{src}" alt="{alt}" loading="lazy">{figcap}</figure>')
                continue
        para.append(line)
    flush_all()
    return "\n".join(html)


def plain_text(markdown):
    """The body without markup, for word counts and descriptions."""
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", markdown or "")
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[#>*_`]|^\s*[-*]\s+|^\s*\d+[.)]\s+|^-{3,}$", " ", text, flags=re.M)
    return " ".join(text.split())


def reading_minutes(markdown):
    return max(1, round(len(plain_text(markdown).split()) / WORDS_PER_MINUTE))


def headings(markdown):
    """[{id, text, level}] of the body's sections, for a table of contents."""
    out = []
    for line in (markdown or "").splitlines():
        m = _HEADING.match(line.strip())
        if m:
            out.append({"id": heading_id(m.group(2).strip()), "text": plain_text(m.group(2)),
                        "level": 2 if len(m.group(1)) <= 2 else 3})
    return out
