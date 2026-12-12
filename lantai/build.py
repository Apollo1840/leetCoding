"""Render a five-level content tree to static, directly addressable pages."""
import argparse
import hashlib
import json
from collections import Counter, defaultdict
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = Path(__file__).resolve().parents[1]


def prepare(node, site, depth=1, page=None, parents=()):
    """Resolve default destinations bottom-up, keeping ordering independent of IDs."""
    node.setdefault("label", node.get("title"))
    label = node["label"]
    path = " / ".join((*parents, label or "?"))
    page = node.get("page", page)
    children = node.setdefault("children", [])
    if not label or depth > 5 or not (children or node.get("article")):
        raise ValueError(f"Invalid or empty section at {path}")
    if "article" in node and children:
        overview = {key: node.pop(key) for key in ("article", "title", "style") if key in node}
        children.insert(0, dict(overview, label=site["overview"]))
    if children:
        for child in children:
            prepare(child, site, depth + 1, page, (*parents, label))
        page = children[0]["page"]
        node["href"] = children[0]["href"]
        if depth == 4:
            if any(child["page"] != page for child in children):
                raise ValueError(f"Topics must share a document at {path}")
            node["href"] = f'{page}.html#{node["id"]}'
        elif depth <= 2 and page == node.get("page", page):
            node["href"] = f"{page}.html"
    else:
        if page not in site["pages"] or not node.get("title"):
            raise ValueError(f"Missing page or title at {path}")
        node["href"] = f'{page}.html#{node["article"]}'
        node["path"] = " / ".join(parents[1:] or parents)
    node["page"] = page


def leaves(node, depth=1):
    if not node["children"]:
        yield node, None
    elif depth == 4:
        for child in node["children"]:
            yield child, node
    else:
        for child in node["children"]:
            yield from leaves(child, depth + 1)


def render_article(env, article):
    source = f'{article["page"]}/{article["article"]}.html'
    module = env.get_template(source).make_module()
    body = str(module)
    fragment = BeautifulSoup(body, "html.parser")
    toc = []
    for block in fragment.select("[data-toc]"):
        heading = block.find(["h2", "h3", "h4"])
        if not block.get("id") or not heading:
            raise ValueError(f"Missing ID or heading for directory entry in {source}")
        toc.append((block["id"], heading.get_text(" ", strip=True)))
    marker = 0
    for nav in fragment.select("nav[data-local-links]"):
        links = "".join(f'<a href="#{escape(key)}">{escape(title)}</a>'
                        for key, title in toc if nav.parent.find(id=key))
        marker = body.index(">", body.index("data-local-links", marker)) + 1
        body = body[:marker] + links + body[marker:]
    return dict(article, body=body, summary=getattr(module, "summary", ""), toc=toc)


def validate(outputs):
    docs = {file: BeautifulSoup(html, "html.parser") for file, html in outputs.items()}
    ids = {}
    for file, doc in docs.items():
        counts = Counter(el["id"] for el in doc.select("[id]"))
        duplicates = [key for key, count in counts.items() if count > 1]
        if duplicates:
            raise ValueError(f"{file}: duplicate IDs {duplicates}")
        ids[file] = set(counts)
        for index, node in enumerate(doc.select(".sidebar nav > :is(details, a)"), 1):
            expected = [str(index)]
            expected.extend(f"{index}.{n}" for n in range(1, len(node.select("[data-chapter-link]")) + 1))
            if [el.get_text(strip=True) for el in node.select(".tree-index")] != expected:
                raise ValueError(f"{file}: invalid sidebar numbering for {index}")
        for toc in doc.select("[data-lesson-toc]"):
            owner = doc.find(id=toc["data-lesson-toc"])
            for link in toc.select("a"):
                if not owner or not owner.find(id=link["href"][1:]):
                    raise ValueError(f"{file}: misplaced entry {link}")
    for file, doc in docs.items():
        for link in doc.select("a[href]"):
            url = urlsplit(link["href"])
            if url.scheme or url.netloc or (url.path and not url.path.endswith(".html")):
                continue
            target = (file.parent / url.path) if url.path else file
            if target not in ids or (url.fragment and url.fragment not in ids[target]):
                raise ValueError(f"{file}: broken link {link['href']}")


def build(source, assets):
    site = json.loads((source / "site.json").read_text())
    site.setdefault("subtitle", "")
    env = Environment(loader=FileSystemLoader([source, ROOT / "lantai/templates"]),
                      autoescape=True, undefined=StrictUndefined, trim_blocks=True,
                      lstrip_blocks=True, keep_trailing_newline=True)
    for name, filename in site.get("data", {}).items():
        env.globals[name] = json.loads((source / filename).read_text())

    def version(file):
        digest = hashlib.sha256((assets / file).read_bytes()).hexdigest()[:12]
        return f"{file}?v={digest}"

    brand = " · ".join(filter(None, (site["brand"], site.get("subtitle"))))
    env.globals.update(site=site, brand=brand, version=version)
    outputs = {}
    for section in site["sections"]:
        prepare(section, site)
        for area in section["children"] or [section]:
            pages = defaultdict(list)
            sidebar = area["children"] if area is not section else []
            for article, group in leaves(area, depth=2 if sidebar else 1):
                rendered = render_article(env, article)
                pages[article["page"]].append(dict(rendered, group=group))
            for page, articles in pages.items():
                file = Path("html") / f"{page}.html"
                if file in outputs:
                    raise ValueError(f"{file} belongs to multiple sections")
                outputs[file] = env.get_template("page.html").render(
                    section=section, area=area, sidebar=sidebar, articles=articles,
                    assets=site["pages"][page])
    for directory, prefix in (("html", ""), (".", "html/")):
        outputs[Path(directory) / "index.html"] = env.get_template("index.html").render(
            entry=prefix + site["sections"][0]["href"])
    validate(outputs)
    return outputs


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Verify checked-in pages without writing")
    parser.add_argument("--output", type=Path, default=ROOT)
    args = parser.parse_args()
    pages = build(ROOT / "content", ROOT / "html")
    for filename, html in pages.items():
        dest = args.output / filename
        if args.check:
            if not dest.exists() or dest.read_text() != html:
                raise SystemExit(f"Outdated {filename}. Run python3 lantai/build.py")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(html)
    print(f"Validated {len(pages)} static pages")
