"""Build public, language-specific content for the five app screens, without site chrome.
Only JSON data is exported. Never ship scripts, tokens, cookies or arbitrary styles.
"""
import concurrent.futures
import json
import re
import sys
import urllib.parse as url
import urllib.request as http
from html.parser import HTMLParser
from pathlib import Path

SITE = 'https://sajiloway.com'
PATHS = dict(privacy='/privacy-policy/', terms='/terms-of-service/', help='/help/',
             contact='/contact/', advertise='/advertise/')
TAGS = set('div section main aside nav article h1 h2 h3 h4 p b strong em small span i u a br ol ul li dl dt dd time address blockquote hr details summary form input select option textarea button label svg path g rect line circle polyline polygon ellipse text tspan'.split())
ATTRS = set('class id href type name value placeholder maxlength required hidden rows autocomplete inputmode aria-label aria-hidden aria-modal aria-labelledby role tabindex data-topic data-ask data-pv data-pvt data-close data-ask-from-pv data-adl data-req data-mail viewbox width height d fill stroke stroke-width stroke-linecap stroke-linejoin rx ry r x y x1 x2 y1 y2 cx cy opacity fill-opacity transform points font-size font-weight text-anchor'.split())
VOID = set('br hr input img meta link source wbr area base col embed param track'.split())


class Content(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page
        self.roots = []
        self.stack = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if not self.stack:
            classes = (a.get('class') or '').split()
            if tag != 'div' or not (
                (self.page in ('privacy', 'terms') and 'ip-lg' in classes)
                or (self.page == 'contact' and a.get('id') == 'umc-contact')
                or (self.page == 'help' and a.get('id') == 'umc-help')
                or (self.page == 'advertise' and a.get('id') in ('sajilo-advertise', 'sadv-ask', 'sadv-pv'))
            ):
                return
        node = None
        if tag in TAGS and (not self.stack or self.stack[-1][1]):
            props = {k: v or '' for k, v in attrs if k in ATTRS and (k != 'value' or tag == 'option')}
            if 'href' in props:
                dest = props['href']
                if not dest.startswith('#'):
                    dest = url.urljoin(SITE, dest)
                if dest.startswith(('#', 'https://', 'mailto:', 'tel:')):
                    props['href'] = dest
                else:
                    del props['href']
            if 'style' in a and re.fullmatch(r'[ #a-zA-Z0-9(),:;.%\-]+', a['style'] or ''):
                props['style'] = a['style']
            node = [tag, props, []]
            (self.stack[-1][1][2] if self.stack else self.roots).append(node)
        if tag not in VOID:
            self.stack.append((tag, node))

    def handle_endtag(self, tag):
        for i in reversed(range(len(self.stack))):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.stack and self.stack[-1][1] and (data.strip() or '\n' not in data):
            self.stack[-1][1][2].append(data)


def read(address):
    parts = url.urlsplit(address)
    if parts.scheme != 'https' or parts.hostname not in ('sajiloway.com', 'www.sajiloway.com'):
        raise ValueError('Unexpected page host')
    with http.urlopen(http.Request(address, headers={'User-Agent': 'SajiloWay app page builder/1.0'}), timeout=12) as res:
        if url.urlsplit(res.url).hostname not in ('sajiloway.com', 'www.sajiloway.com'):
            raise ValueError('Unexpected redirect')
        return res.read(3000000).decode('utf8')


def build(dest, paths, job):
    page, lang = job
    address = url.urljoin(SITE, paths.get(page) or PATHS[page]).split('?')[0]
    for query in ['?sw_app=1&umc_l=', '?umc_l=']:
        try:
            source = read(address + query + lang)
            parser = Content(page)
            parser.feed(source)
            parser.close()
            roots = parser.roots
            if not roots or (page == 'advertise' and len(roots) != 3):
                raise ValueError('Missing template: ' + url.urlsplit(address).path)
            data = json.dumps(roots, ensure_ascii=False, separators=(',', ':'))
            if lang == 'ne' and not re.search('[\u0900-\u097f]', data):
                raise ValueError('Missing translation')
            (dest / f'{page}-{lang}.json').write_text(data, encoding='utf8')
            print(page, lang, len(data), 'characters')
            return True
        except Exception as exc:
            print(page, lang, str(exc)[:100])
    return False


class HeaderLogo(HTMLParser):
    active = False
    src = ''

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.active = 'umc-h-logo' in (attrs.get('class') or '').split()
        elif self.active and tag == 'img':
            self.src = attrs.get('data-src') or attrs.get('src') or ''

    def handle_endtag(self, tag):
        if tag == 'a':
            self.active = False


def header_logo(dest):
    import base64
    for path in ['/', '/about/']:
        try:
            header = HeaderLogo()
            header.feed(read(SITE + path))
            if not header.src:
                continue
            uri = url.urljoin(SITE, header.src)
            u = url.urlsplit(uri)
            if u.scheme != 'https' or u.hostname not in ('sajiloway.com', 'www.sajiloway.com'):
                continue
            with http.urlopen(uri, timeout=10) as image:
                mime = image.headers.get_content_type()
                if mime not in ('image/png', 'image/webp', 'image/jpeg', 'image/svg+xml'):
                    continue
                raw = image.read(1000001)
                if not raw or len(raw) > 1000000:
                    continue
            src = 'data:' + mime + ';base64,' + base64.b64encode(raw).decode()
            (dest / 'header-logo.json').write_text(json.dumps(src))
            print('Header logo:', u.path, mime, len(raw))
            return
        except Exception as exc:
            print('Logo:', str(exc)[:80])
    print('Header logo unavailable')


if __name__ == '__main__':
    dest = Path(sys.argv[1])
    dest.mkdir(parents=True, exist_ok=True)
    try:
        pages = json.loads(read(SITE + '/wp-json/umc/v1/app/config?umc_l=en'))['pages']
    except Exception:
        pages = PATHS
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        pool.submit(header_logo, dest)
        jobs = [(key, lang) for key in PATHS for lang in ('en', 'ne')]
        results = list(pool.map(lambda job: build(dest, pages, job), jobs))
    if not all(results):
        sys.exit('Some app pages were unavailable')
