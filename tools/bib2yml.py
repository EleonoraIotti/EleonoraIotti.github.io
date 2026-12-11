#!/usr/bin/env python3
"""Regenerate _data/publications.yml from the LaTeX CV .bib file.

Usage:
    python tools/bib2yml.py PATH/TO/pubblicazioni.bib [OUTPUT.yml]

OUTPUT defaults to _data/publications.yml next to this script's parent folder.
The .bib file is only read, never modified. Standard library only.

Rules:
  - key      = the .bib key
  - type     = from the keywords (sel-* keywords are ignored):
               rivista -> journal, conf-int -> international-conference,
               conf-naz -> national-conference, capitolo -> chapter,
               curatela -> edited-volume, tesi -> thesis
  - authors  = "F. Bergenti, E. Iotti, ..." (editors for edited volumes);
               braced compound surnames ({Dal Palù}) stay whole
  - title    = as in the .bib, without braces and without the final period
  - venue    = journaltitle (articles), booktitle (conferences, chapters),
               "series, Vol. N" (edited volumes), institution (thesis)
  - url      = https://doi.org/<doi> if there is a doi, otherwise the url field
  - order    = by type (as above), then year descending, then .bib order
"""

import os
import re
import sys

TYPES = [
    ("rivista", "journal"),
    ("conf-int", "international-conference"),
    ("conf-naz", "national-conference"),
    ("capitolo", "chapter"),
    ("curatela", "edited-volume"),
    ("tesi", "thesis"),
]
TYPE_OF_KEYWORD = dict(TYPES)
TYPE_RANK = {t: i for i, (_, t) in enumerate(TYPES)}

# a few LaTeX accents, in case a future entry uses them instead of UTF-8
ACCENTS = {
    "`": {"a": "à", "e": "è", "i": "ì", "o": "ò", "u": "ù", "A": "À", "E": "È", "I": "Ì", "O": "Ò", "U": "Ù"},
    "'": {"a": "á", "e": "é", "i": "í", "o": "ó", "u": "ú", "A": "Á", "E": "É", "I": "Í", "O": "Ó", "U": "Ú"},
    '"': {"a": "ä", "e": "ë", "i": "ï", "o": "ö", "u": "ü", "A": "Ä", "E": "Ë", "I": "Ï", "O": "Ö", "U": "Ü"},
    "~": {"n": "ñ", "N": "Ñ", "a": "ã", "o": "õ"},
    "^": {"a": "â", "e": "ê", "i": "î", "o": "ô", "u": "û"},
    "c": {"c": "ç", "C": "Ç"},
}


class BibError(Exception):
    pass


# ---------------------------------------------------------------- parsing

def strip_comments(text):
    """Drop % comments (not \\%)."""
    out = []
    for line in text.splitlines():
        m = re.search(r"(?<!\\)%", line)
        out.append(line[: m.start()] if m else line)
    return "\n".join(out)


def read_braced(text, i):
    """text[i] == '{': return (content, index after the closing brace)."""
    depth = 0
    start = i
    while i < len(text):
        ch = text[i]
        if ch == "\\":
            i += 2
            continue
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start + 1 : i], i + 1
        i += 1
    raise BibError("unbalanced braces near: " + text[start : start + 60])


def parse_bib(text):
    text = strip_comments(text)
    entries = []
    for m in re.finditer(r"@(\w+)\s*\{", text):
        kind = m.group(1).lower()
        if kind in ("comment", "preamble", "string"):
            continue
        body, _ = read_braced(text, m.end() - 1)
        key, _, rest = body.partition(",")
        fields = {}
        i = 0
        while i < len(rest):
            fm = re.compile(r"\s*([A-Za-z_\-]+)\s*=\s*").match(rest, i)
            if not fm:
                break
            name = fm.group(1).lower()
            i = fm.end()
            if rest[i] == "{":
                value, i = read_braced(rest, i)
            elif rest[i] == '"':
                j = rest.index('"', i + 1)
                value, i = rest[i + 1 : j], j + 1
            else:
                vm = re.compile(r"[^,\s]+").match(rest, i)
                value, i = vm.group(0), vm.end()
            fields[name] = " ".join(value.split())
            cm = re.compile(r"\s*,?").match(rest, i)
            i = cm.end()
        entries.append({"kind": kind, "key": key.strip(), "fields": fields})
    return entries


# --------------------------------------------------------------- cleaning

def latex_to_text(s):
    def accent(m):
        table = ACCENTS.get(m.group(1), {})
        return table.get(m.group(2), m.group(2))

    s = re.sub(r"\\([`'\"~^c])\s*\{?\s*([A-Za-z])\s*\}?", accent, s)
    s = s.replace("``", '"').replace("''", '"')
    s = s.replace("---", "\u2014").replace("--", "\u2013")
    s = s.replace("\\&", "&").replace("\\%", "%").replace("\\_", "_").replace("\\$", "$")
    s = s.replace("~", " ")
    s = s.replace("{", "").replace("}", "")
    return " ".join(s.split())


def split_names(value):
    """Split an author/editor field on top-level ' and '."""
    names, depth, current, i = [], 0, "", 0
    while i < len(value):
        if value[i] == "{":
            depth += 1
        elif value[i] == "}":
            depth -= 1
        if depth == 0 and value[i:i + 5] == " and ":
            names.append(current)
            current, i = "", i + 5
            continue
        current += value[i]
        i += 1
    names.append(current)
    return [n.strip() for n in names if n.strip()]


def initials(first):
    parts = []
    for word in first.split():
        pieces = [p for p in word.split("-") if p]
        parts.append("-".join(p[0] + "." for p in pieces))
    return " ".join(parts)


def short_name(name):
    if "," in name:                       # "Last, First"
        last, first = [x.strip() for x in name.split(",", 1)]
    else:
        m = re.match(r"^(.*?)\s*\{([^{}]+)\}$", name)
        if m:                             # "First {Compound Last}"
            first, last = m.group(1), m.group(2)
        else:
            first, _, last = name.rpartition(" ")
    first, last = latex_to_text(first), latex_to_text(last)
    return (initials(first) + " " + last).strip()


def names_field(value):
    return ", ".join(short_name(n) for n in split_names(value))


# -------------------------------------------------------------- converting

def convert(entry):
    f, key = entry["fields"], entry["key"]
    keywords = [k.strip() for k in f.get("keywords", "").split(",") if k.strip()]
    types = [TYPE_OF_KEYWORD[k] for k in keywords if k in TYPE_OF_KEYWORD]
    if len(types) != 1:
        raise BibError("%s: expected exactly one type keyword, found %r" % (key, keywords))
    ptype = types[0]

    for needed in ("title", "year"):
        if needed not in f:
            raise BibError("%s: missing field '%s'" % (key, needed))

    pub = {"key": key, "type": ptype, "year": int(f["year"])}

    if ptype == "edited-volume":
        if "editor" not in f:
            raise BibError("%s: edited volume without 'editor'" % key)
        pub["editors"] = names_field(f["editor"])
    else:
        if "author" not in f:
            raise BibError("%s: missing field 'author'" % key)
        pub["authors"] = names_field(f["author"])

    pub["title"] = latex_to_text(f["title"]).rstrip(".")

    if ptype == "journal":
        venue = f.get("journaltitle") or f.get("journal")
    elif ptype == "edited-volume":
        venue = f.get("series")
        if venue and f.get("volume"):
            venue += ", Vol. " + f["volume"]
    elif ptype == "thesis":
        venue = f.get("institution") or f.get("school")
    else:
        venue = f.get("booktitle")
    if not venue:
        raise BibError("%s: no venue field for type %s" % (key, ptype))
    pub["venue"] = latex_to_text(venue)

    if f.get("doi"):
        pub["url"] = "https://doi.org/" + f["doi"]
    elif f.get("url"):
        pub["url"] = f["url"]
    else:
        pub["url"] = ""  # no link: the title is shown without a link
    return pub


def yaml_str(s):
    return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'


def to_yaml(pubs, source_name):
    lines = [
        "# GENERATED by tools/bib2yml.py from %s: do not edit by hand." % source_name,
        "# Regenerate with:  python tools/bib2yml.py PATH/TO/%s" % source_name,
        "# Fields: key, type, year, authors (or editors), title, venue, url.",
    ]
    current = None
    for p in pubs:
        if p["type"] != current:
            current = p["type"]
            if lines[-1] != "":
                lines.append("")
            lines.append("# --- %s ---" % current)
        lines.append("- key: %s" % p["key"])
        lines.append("  type: %s" % p["type"])
        lines.append("  year: %d" % p["year"])
        if "editors" in p:
            lines.append("  editors: %s" % yaml_str(p["editors"]))
        else:
            lines.append("  authors: %s" % yaml_str(p["authors"]))
        lines.append("  title: %s" % yaml_str(p["title"]))
        lines.append("  venue: %s" % yaml_str(p["venue"]))
        lines.append("  url: %s" % yaml_str(p["url"]))
        lines.append("")
    return "\n".join(lines).rstrip("\n") + "\n"


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    bib_path = argv[1]
    here = os.path.dirname(os.path.abspath(__file__))
    out_path = argv[2] if len(argv) > 2 else os.path.join(here, os.pardir, "_data", "publications.yml")

    with open(bib_path, encoding="utf-8-sig") as fh:
        entries = parse_bib(fh.read())

    keys = [e["key"] for e in entries]
    dupes = sorted({k for k in keys if keys.count(k) > 1})
    if dupes:
        raise BibError("duplicate keys: " + ", ".join(dupes))

    pubs = [convert(e) for e in entries]
    order = {p["key"]: i for i, p in enumerate(pubs)}
    pubs.sort(key=lambda p: (TYPE_RANK[p["type"]], -p["year"], order[p["key"]]))

    # UTF-8 without BOM, LF line endings
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(to_yaml(pubs, os.path.basename(bib_path)))

    counts = {}
    for p in pubs:
        counts[p["type"]] = counts.get(p["type"], 0) + 1
    print("%d publications written to %s" % (len(pubs), os.path.normpath(out_path)))
    for _, t in TYPES:
        print("  %-26s %d" % (t, counts.get(t, 0)))
    missing = [p["key"] for p in pubs if not p["url"]]
    if missing:
        print("  without doi/url (shown without link): " + ", ".join(missing))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv))
    except BibError as err:
        print("ERROR: %s" % err, file=sys.stderr)
        sys.exit(1)
