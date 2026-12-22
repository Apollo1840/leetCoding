"""Render a five-level content tree to static, directly addressable pages."""
import argparse
import hashlib
import json
import re
import shutil
from collections import Counter, defaultdict
from functools import lru_cache
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from jinja2 import Environment, FileSystemLoader, StrictUndefined

PACKAGE = Path(__file__).resolve().parent
BODY_HEADINGS = ("h2", "h3", "h4", "h5", "h6")
OPEN_TAG = re.compile(r"""<(?:[^"'<>]|"[^"]*"|'[^']*')*>""")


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
        children.insert(0, dict(overview, label=site["overview"],
                                unnumbered=not node.get("number_overview", True)))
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


def outline_headings(fragment):
    return [heading for heading in fragment.find_all(BODY_HEADINGS)
            if not heading.find_parent(class_="problem-card")
            and not heading.find_parent(attrs={"data-no-heading-number": True})]


def number_article_headings(fragment, source):
    """Start each article's body outline at 1 and number its subsections."""
    equivalents = {}
    for java in fragment.select('[data-code-language="java"]'):
        java_headings = outline_headings(java)
        if not java_headings:
            continue
        python = java.find_previous_sibling(attrs={"data-code-language": "python"})
        python_headings = outline_headings(python) if python else []
        if [tag.name for tag in python_headings] != [tag.name for tag in java_headings]:
            raise ValueError(f"{source}: language variants must have matching heading levels")
        equivalents.update((id(java_tag), id(python_tag))
                           for python_tag, java_tag in zip(python_headings, java_headings))

    numbers = {}
    counts = Counter()
    outline = [(1, "", None)]
    for heading in outline_headings(fragment):
        key = id(heading)
        if key in equivalents:
            numbers[key] = numbers[equivalents[key]]
            continue
        level = int(heading.name[1])
        ancestors = {id(parent) for parent in heading.parents}
        while len(outline) > 1:
            parent_level, _, scope = outline[-1]
            if parent_level < level and (scope is None or scope in ancestors):
                break
            outline.pop()

        _, parent_number, _ = outline[-1]
        counts[parent_number] += 1
        position = counts[parent_number]
        number = f"{parent_number}.{position}" if parent_number else str(position)
        scope = heading.find_parent(lambda tag: tag.name == "section" or tag.has_attr("data-code-language"))
        outline.append((level, number, id(scope) if scope is not None else None))
        numbers[key] = number
    return numbers


def heading_label(number):
    return f'<span class="heading-number">{number}</span> ' if number else ""


def insert_body_labels(body, fragment, numbers):
    # Insert into the template output so code samples and original markup stay intact.
    line_starts = [0]
    line_starts.extend(match.end() for match in re.finditer("\n", body))
    parts = []
    previous = 0
    for heading in outline_headings(fragment):
        start = line_starts[heading.sourceline - 1] + heading.sourcepos
        end = OPEN_TAG.match(body, start).end()
        parts.extend((body[previous:end], heading_label(numbers[id(heading)])))
        previous = end
    parts.append(body[previous:])
    return "".join(parts)


def render_article(env, article):
    page = article["page"]
    site = env.globals["site"]
    source = site["pages"][page].get("article_template", f'{page}/{article["article"]}.html')
    module = env.get_template(source).make_module({"article": article})
    body = str(module)
    fragment = BeautifulSoup(body, "html.parser")
    number_subsections = (
        site.get("number_headings")
        and site["numbering"] != "none"
        and (site["numbering"] != "hierarchical" or page != site.get("homepage"))
    )
    numbers = number_article_headings(fragment, source) if number_subsections else {}
    toc = []
    local_entries = []
    for block in fragment.select("[data-toc]"):
        heading = block.find(BODY_HEADINGS)
        if not block.get("id") or not heading:
            raise ValueError(f"Missing ID or heading for directory entry in {source}")
        entry = (block["id"], heading.get_text(" ", strip=True), numbers.get(id(heading), ""))
        local_entries.append(entry)
        if heading.find_parent(class_="problem-card") is None:
            toc.append(entry)
    if numbers:
        body = insert_body_labels(body, fragment, numbers)
    marker = 0
    for nav in fragment.select("nav[data-local-links]"):
        links = "".join(f'<a href="#{escape(key)}">{heading_label(index)}{escape(title)}</a>'
                        for key, title, index in local_entries if nav.parent.find(id=key))
        marker = body.index(">", body.index("data-local-links", marker)) + 1
        body = body[:marker] + links + body[marker:]
    challenges = {}
    for card in fragment.select(".problem-card[data-problem-key]"):
        key = card["data-problem-key"]
        problem = env.globals["problems"][key]
        related = card.has_attr("data-problem-related")
        identity = key if related else problem.get("number", key)
        challenges.setdefault(identity, dict(problem, anchor=card["id"], related=related))
    challenge_heading = (f'{article["article"]}-leetcode-challenges', "LeetCode 题单")
    if challenges:
        toc.append((*challenge_heading, ""))
    return dict(article, body=body, summary=getattr(module, "summary", ""), toc=toc,
                challenges=list(challenges.values()), challenge_heading=challenge_heading)


def number_nodes(nodes, site, prefix="", depth=1):
    """Count siblings, with special numbering for a leading overview."""
    mode = site["numbering"]
    position = 0
    for index, node in enumerate(nodes):
        home = depth == 1 and node["page"] == site.get("homepage")
        if mode == "hierarchical" and not home:
            if index or node["label"] != site["overview"]:
                position += 1
            number = f"{prefix}.{position}" if prefix else str(position)
        elif mode == "local" and depth in (3, 4):
            if node.get("unnumbered"):
                number = ""
            else:
                position += 1
                number = str(position) if depth == 3 else f"{prefix}.{position}"
        else:
            number = ""
        node["number"] = number
        number_nodes(node["children"], site, number, depth + 1)


def validate(outputs, sidebar_numbers):
    docs = {file: BeautifulSoup(html, "html.parser") for file, html in outputs.items()}
    ids = {}
    for file, doc in docs.items():
        counts = Counter(el["id"] for el in doc.select("[id]"))
        duplicates = [key for key, count in counts.items() if count > 1]
        if duplicates:
            raise ValueError(f"{file}: duplicate IDs {duplicates}")
        ids[file] = set(counts)
        actual = [el.get_text(strip=True) for el in doc.select(".sidebar nav .tree-index")]
        if actual != sidebar_numbers.get(file, []):
            raise ValueError(f"{file}: invalid sidebar numbering")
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


def build(root):
    source = root / "content"
    site = json.loads((root / "site.json").read_text(encoding="utf-8"))
    if not site.get("sections"):
        raise ValueError("Expected at least one section in site.json")
    site.setdefault("language", "zh-CN")
    site.setdefault("overview", "综述")
    site.setdefault("toc", "本页目录")
    site.setdefault("subtitle", "")
    env = Environment(loader=FileSystemLoader([PACKAGE / "templates", source]),
                      autoescape=True, undefined=StrictUndefined, trim_blocks=True,
                      lstrip_blocks=True, keep_trailing_newline=True)
    for name, filename in site.get("data", {}).items():
        env.globals[name] = json.loads((source / filename).read_text())

    @lru_cache(maxsize=None)
    def content_document(source):
        return BeautifulSoup(str(env.get_template(source).module), "html.parser")

    def content_element(reference):
        """Read a named element from a content template for reuse in another article."""
        source, anchor = reference.split("#", 1)
        element = content_document(f"{source}.html").find(id=anchor)
        if element is None:
            raise ValueError(f"Missing content element: {reference}")
        return element

    def version(file):
        digest = hashlib.sha256((root / file).read_bytes()).hexdigest()[:12]
        return f"{file}?v={digest}"

    brand = " · ".join(filter(None, (site["brand"], site.get("subtitle"))))
    env.globals.update(site=site, brand=brand, version=version, content_element=content_element,
                       heading_label=heading_label)
    if site.setdefault("numbering", "local") not in ("local", "hierarchical", "none"):
        raise ValueError("Unknown numbering mode")
    homepage = site.get("homepage")
    if "homepage" in site and not any(
        homepage and node.get("page") == homepage and node.get("article") and not node.get("children")
        for node in site["sections"]
    ):
        raise ValueError("homepage must name a standalone top-level page")
    for section in site["sections"]:
        prepare(section, site)
        if section["page"] == homepage:
            section["href"] = "index.html"
    number_nodes(site["sections"], site)
    outputs = {}
    sidebar_numbers = {}
    for section in site["sections"]:
        for area in section["children"] or [section]:
            pages = defaultdict(list)
            sidebar = area["children"] if area is not section else []
            for article, group in leaves(area, depth=2 if sidebar else 1):
                rendered = render_article(env, article)
                pages[article["page"]].append(dict(rendered, group=group))
            for page, articles in pages.items():
                if not page or page == "index" or Path(page).name != page:
                    raise ValueError(f"Invalid page name: {page}")
                file = Path("index.html" if page == homepage else f"{page}.html")
                if file in outputs:
                    raise ValueError(f"{file} belongs to multiple sections")
                sidebar_numbers[file] = [
                    item["number"] for node in sidebar for item in (node, *node["children"])
                    if item["number"]
                ]
                outputs[file] = env.get_template("page.html").render(
                    section=section, area=area, sidebar=sidebar, articles=articles,
                    assets=site["pages"][page])
    if not homepage:
        outputs[Path("index.html")] = env.get_template("index.html").render(
            entry=site["sections"][0]["href"])
    validate(outputs, sidebar_numbers)
    return outputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify generated files without writing")
    parser.add_argument("--output", type=Path, help="Build a separate static site directory")
    args = parser.parse_args()
    root = PACKAGE.parent
    output = args.output.resolve() if args.output else root
    folders = (Path("lantai/static"), Path("assets"))
    if any(output.is_relative_to(root / folder) for folder in folders):
        parser.error("Choose an output directory outside static resources")
    pages = build(root)
    for filename, html in pages.items():
        dest = output / filename
        if args.check:
            if not dest.is_file() or dest.read_text(encoding="utf-8") != html:
                raise SystemExit(f"Outdated {dest}. Run python3 lantai/build.py")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(html, encoding="utf-8")

    if output != root:
        for folder in folders:
            source = root / folder
            if not source.is_dir():
                continue
            if args.check:
                for asset in source.rglob("*"):
                    if asset.is_file():
                        dest = output / asset.relative_to(root)
                        if not dest.is_file() or dest.read_bytes() != asset.read_bytes():
                            raise SystemExit(f"Outdated {dest}")
            else:
                shutil.copytree(source, output / folder, dirs_exist_ok=True)
    print(f"Validated {len(pages)} static pages")


if __name__ == "__main__":
    main()
