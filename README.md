# eleonoraiotti.github.io

Personal website, built by GitHub Pages with Jekyll.

## Preview locally

```
bundle install              # first time only
bundle exec jekyll serve    # then open http://localhost:4000
```

`bundle exec jekyll build` only writes the site to `_site/` (not committed).

## Where things are

| What | File |
| --- | --- |
| header, subtitle, footer (written once) | `_layouts/default.html` |
| how cards are placed on a page | `_layouts/cards.html` |
| markup of one card | `_includes/card.html` |
| home page / résumé page | `index.html` / `cv.html` (front matter only) |
| one file per section (card) | `_cards/home/*.md` (home), `_cards/resume/*.md` (résumé) |
| publications | `_data/publications.yml` |
| style, script, images | `assets/css/`, `assets/js/`, `assets/img/` |
| natural deduction tool (copied as is) | `teaching/` |

## Add a card

Create a Markdown file in `_cards/resume/` (or `_cards/home/` for the home page).
The folder decides the page (see `defaults` in `_config.yml`):

```markdown
---
title: new section  # shown as ". new section"
zone: left          # top | left | right | bottom
order: 90           # order inside the zone, and reading order on phones
more: false         # true = hidden until the "+ show more" button is pressed
collapse_mobile: true  # false = no "+ show more" link under the card on phones
hidden: false       # true = card not shown at all
link: cv.html       # optional: the title becomes a link
---
First paragraph (automatically not indented).

Second paragraph, with a [link](https://example.org) and *italic text*.
```

- The file name (without `.md`) is the card's HTML id; `anchor: other_id` overrides it.
- Links written in Markdown automatically get `class="link-dark" target="blank"`.
- On phones the left and right cards are merged into one column sorted by `order`
  (10, 20, 30, … leaves room to insert cards in between).
- Lists in brackets `[ item, item ]` (research interests, known languages) use
  `brackets:` in the front matter (see `research_interests.md`, `known_languages.md`).

## Add a publication

1. Add an entry to `_data/publications.yml`:

   ```yaml
   - key: iotti2025example
     year: 2025
     authors: "E. Iotti, A. Author"
     title: "Title of the Paper."
     url: "https://doi.org/..."
   ```

2. List it in a card, at the point where it should appear, on its own line with
   blank lines around it:

   ```
   {% include publications.html keys="iotti2025example iotti2023kraft" %}
   ```

   (or add `pubs: [iotti2025example]` to the card front matter to show it after the text).

## Hide / show a card

Set `hidden: true` (or `false`) in the card front matter.

## Show the natural deduction tool on the home page

In `_cards/home/lectures.md` change `hidden: true` to `hidden: false`.
The tool itself (`teaching/`) has no front matter and is copied by Jekyll unchanged.
