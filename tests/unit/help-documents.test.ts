import { HELP_DOCUMENTS, htmlToSections, parseMarkdownSections } from "@/lib/help/documents";

/*
 * 015/US3: Zerlegung der beiden Quellen in Abschnitte
 * (specs/015-rag-hilfe-chat/data-model.md 1-2).
 */

describe("HELP_DOCUMENTS (FR-001)", () => {
  it("genau Produkthandbuch und Datenschutzerklaerung", () => {
    expect(HELP_DOCUMENTS).toEqual([
      { id: "handbuch", title: "Produkthandbuch", source: "content/hilfe/produkthandbuch.md", link: null },
      { id: "datenschutz", title: "Datenschutzerklärung", source: "app/(standard)/datenschutz/page.tsx", link: "/datenschutz" },
    ]);
  });
});

describe("parseMarkdownSections", () => {
  const md = [
    "# Produkthandbuch",
    "",
    "Einleitung vor dem ersten Abschnitt.",
    "",
    "## Abstimmung beenden",
    "",
    "Du kannst das Ende **setzen** oder `sofort` beenden.",
    "",
    "* Punkt eins",
    "- Punkt zwei",
    "",
    "## Leer",
    "",
    "## Wortfilter",
    "Text zum Filter.",
    "### Eigene Wörter",
    "Nur der Organisator.",
  ].join("\n");

  it("## ergibt Abschnitte, ### einen Pfad, Einleitung unter der #-Ueberschrift, leere Abschnitte fallen weg", () => {
    expect(parseMarkdownSections(md)).toEqual([
      { heading: "Produkthandbuch", text: "Einleitung vor dem ersten Abschnitt." },
      { heading: "Abstimmung beenden", text: "Du kannst das Ende setzen oder sofort beenden.\n\n- Punkt eins\n- Punkt zwei" },
      { heading: "Wortfilter", text: "Text zum Filter." },
      { heading: "Wortfilter › Eigene Wörter", text: "Nur der Organisator." },
    ]);
  });

  it("verkraftet Windows-Zeilenenden", () => {
    expect(parseMarkdownSections("## A\r\nText\r\n")).toEqual([{ heading: "A", text: "Text" }]);
  });
});

describe("htmlToSections", () => {
  const html =
    '<div><h1>Datenschutz</h1><section class="x"><h2 class="b">1. Verantwortlicher</h2>' +
    '<address>Max &amp; Moritz<br/>Hauptstr. 1</address></section>' +
    "<section><h2>4. Cookies</h2><p>Zwei   Cookies &quot;technisch&quot; &#x27;nötig&#x27;&nbsp;und &lt;klein&gt;.</p>" +
    "<dl><dt>client_id_&lt;Abstimmung&gt;</dt><dd>Eine Kennung.</dd></dl>" +
    "<ul><li>erstens</li><li>zweitens &#39;x&#39;</li></ul></section><section><h2>Leer</h2></section></div>";

  it("je <section> ein Abschnitt mit <h2> als Ueberschrift, Bloecke als Zeilen, Entities dekodiert", () => {
    expect(htmlToSections(html)).toEqual([
      { heading: "1. Verantwortlicher", text: "Max & Moritz\nHauptstr. 1" },
      {
        heading: "4. Cookies",
        text: "Zwei Cookies \"technisch\" 'nötig' und <klein>.\n\nclient_id_<Abstimmung>\nEine Kennung.\n\n- erstens\n- zweitens 'x'",
      },
    ]);
  });
});
