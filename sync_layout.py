"""Keep the published static pages in sync with the home page layout."""
from pathlib import Path

home = Path("index.html").read_text(encoding="utf-8")
header = home[home.index("    <a class=\"skip-link\""):home.index('    <main id="main">')]
header = header.replace(' aria-current="page"', '')
footer = home[home.index("    <footer"):]
for name in ("about", "services", "industries", "work", "insights", "contact", "privacy", "404"):
    path = Path(name + ".html")
    page = path.read_text(encoding="utf-8")
    head = page[:page.index('    <a class="skip-link"')]
    main = page[page.index('    <main id="main">'):page.index("    <footer")]
    nav = header.replace(f'href="{path.name}"', f'href="{path.name}" aria-current="page"', 1)
    bottom = footer
    if name == "404":
        nav = nav.replace('href="#main"', 'href="404.html#main"')
        bottom = bottom.replace('href="#top">Back to top', 'href="index.html">Home')
    path.write_text(head + nav + main + bottom, encoding="utf-8")
