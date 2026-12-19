import unittest

from pybtex.database import BibliographyData, Entry, Person

from render_cv import (
    get_publication_url,
    publication_from_bib,
    render_contact,
    render_contact_url,
    render_history,
    render_languages,
    render_presentations,
    render_publication,
    render_publications,
    shorten_contact_url,
)


class ContactLinksTest(unittest.TestCase):
    def test_website_displays_a_short_url_but_keeps_the_target(self):
        for website in ("https://example.com/", "http://example.com/profile"):
            with self.subTest(website=website):
                rendered = render_contact({"website": website})
                self.assertIn("website: " + render_contact_url(website), rendered)
                self.assertIn(rf"\href{{{website}}}{{\cvcontacturl}}", rendered)

    def test_profile_links_use_clickable_icons_without_visible_urls(self):
        icons = {
            "github": r"\faGithub",
            "google_scholar": r"\faGraduationCap",
            "orcid": r"\faOrcid",
            "linkedin": r"\faLinkedin",
        }
        rendered = render_contact(
            {
                "links": [
                    {"id": name, "label": name, "url": f"https://example.com/{name}?a=1&b=2"}
                    for name in icons
                ]
            }
        )
        for name, icon in icons.items():
            with self.subTest(name=name):
                self.assertIn(
                    rf"\cvcontacticon{{https://example.com/{name}?a=1\&b=2}}{{{icon}}}",
                    rendered,
                )
        self.assertNotIn(r"$\cdot$", rendered)
        self.assertNotIn(r"\nolinkurl", rendered)
        self.assertNotIn(r"\url{", rendered)
        self.assertEqual(rendered.count(r"\hspace{8pt}"), 3)

    def test_hidden_links_stay_hidden_and_unknown_links_keep_labels(self):
        rendered = render_contact(
            {
                "links": [
                    {"id": "github", "url": "https://github.com/example", "show_in_cv": False},
                    {"id": "other", "label": "Other Profile", "url": "https://example.com/profile"},
                ]
            }
        )
        self.assertNotIn("github.com", rendered)
        self.assertNotIn(r"\cvcontacticon", rendered)
        self.assertIn(r"\href{https://example.com/profile}{Other Profile}", rendered)

    def test_icon_targets_escape_special_characters(self):
        url = "https://example.com/a_b%20c?x=1&y=2#section"
        rendered = render_contact({"links": [{"id": "github", "url": url}]})
        self.assertIn(
            r"\cvcontacticon{https://example.com/a_b\%20c?x=1\&y=2\#section}{\faGithub}",
            rendered,
        )
        self.assertNotIn(r"\nolinkurl", rendered)

    def test_no_profile_links_emit_no_extra_rows(self):
        rendered = render_contact({"heading": "CONTACT", "links": []})
        self.assertNotIn(r"\cvcontacticon", rendered)
        self.assertNotIn(r"\vspace{3pt}", rendered)

    def test_shortening_keeps_profile_identifiers_and_required_parameters(self):
        cases = {
            "https://example.org/": "example.org",
            "https://github.com/example/": "github.com/example",
            "https://scholar.google.com/citations?user=sampleUserID&hl=en":
                "scholar.google.com/citations?user=sampleUserID",
            "https://orcid.org/0000-0000-0000-0000": "orcid.org/0000-0000-0000-0000",
            "https://www.linkedin.com/in/example/": "linkedin.com/in/example",
            "https://www.example.com/path/?id=42#part": "www.example.com/path/?id=42#part",
            "mailto:person@example.com": "mailto:person@example.com",
        }
        for url, expected in cases.items():
            with self.subTest(url=url):
                self.assertEqual(shorten_contact_url(url), expected)


class PublicationLinksTest(unittest.TestCase):
    def test_link_priority(self):
        fields = {
            "url": " https://example.com/paper ",
            "doi": "10.1234/paper",
            "pdf": "https://example.com/paper.pdf",
        }
        for key, expected in (
            ("url", "https://example.com/paper"),
            ("doi", "https://doi.org/10.1234/paper"),
            ("pdf", "https://example.com/paper.pdf"),
        ):
            with self.subTest(key=key):
                self.assertEqual(get_publication_url(Entry("article", fields=fields)), expected)
                fields[key] = " "
        self.assertEqual(get_publication_url(Entry("article", fields=fields)), "")

    def test_each_link_type_is_attached_only_to_title(self):
        for field, value, target in (
            ("url", "https://example.com/paper?a=1&b=2", r"https://example.com/paper?a=1\&b=2"),
            ("url", "https://example.com/?ref=%5Ba%20b%5D#p", r"https://example.com/?ref=\%5Ba\%20b\%5D\#p"),
            ("doi", "10.1234/paper_1", "https://doi.org/10.1234/paper_1"),
            ("pdf", "https://example.com/paper.pdf", "https://example.com/paper.pdf"),
        ):
            with self.subTest(field=field):
                entry = Entry(
                    "article",
                    fields={"title": "A Paper", "journal": "A Journal", "year": "2026", field: value},
                    persons={"author": [Person("Alex Morgan")]},
                )
                publication = publication_from_bib(entry, "Alex Morgan")
                self.assertEqual(publication["title"], rf"\href{{{target}}}{{A Paper}}")
                self.assertEqual(publication["authors"], r"\uline{Alex Morgan}")
                self.assertEqual(publication["year"], "2026")
                self.assertEqual(publication["venue"], "A Journal")
                self.assertEqual(publication["details"], "")
                self.assertEqual(render_publication(publication).count(r"\href"), 1)

    def test_no_link_leaves_plain_title_and_keeps_notes(self):
        entry = Entry("misc", fields={"title": "A Paper", "note": "Non-archival"})
        publication = publication_from_bib(entry, "Alex Morgan")
        self.assertEqual(publication["title"], "A Paper")
        self.assertEqual(publication["details"], "Non-archival")

    def test_link_does_not_hide_notes(self):
        entry = Entry("misc", fields={"title": "A Paper", "url": "https://example.com", "note": "Non-archival"})
        self.assertEqual(publication_from_bib(entry, "Alex Morgan")["details"], "Non-archival")


class PublicationVenuesTest(unittest.TestCase):
    def test_domestic_conference_omits_volume_issue_and_pages(self):
        for keywords in ("domestic", "domestic, selected", " selected, DOMESTIC "):
            with self.subTest(keywords=keywords):
                entry = Entry(
                    "article",
                    fields={
                        "title": "A Conference Paper",
                        "journal": "Proceedings of the Example Conference",
                        "volume": "JSAI2024",
                        "number": "38",
                        "pages": "2M1OS11a02--2M1OS11a02",
                        "year": "2024",
                        "keywords": keywords,
                    },
                )
                publication = publication_from_bib(entry, "Alex Morgan")
                self.assertEqual(
                    publication["venue"],
                    "Proceedings of the Example Conference",
                )
                self.assertEqual(publication["year"], "2024")
                self.assertEqual(entry.fields["volume"], "JSAI2024")
                self.assertEqual(entry.fields["number"], "38")
                self.assertEqual(entry.fields["pages"], "2M1OS11a02--2M1OS11a02")

    def test_journal_article_keeps_bibliographic_details(self):
        entry = Entry(
            "article",
            fields={
                "title": "A Journal Paper",
                "journal": "A Journal",
                "volume": "12",
                "number": "3",
                "pages": "1--9",
                "keywords": "journal",
            },
        )
        self.assertEqual(
            publication_from_bib(entry, "Alex Morgan")["venue"],
            "A Journal, 12, 3, pp. 1--9",
        )


class PublicationYearsTest(unittest.TestCase):
    def test_year_is_the_first_column_and_not_appended_to_venue(self):
        entry = Entry(
            "inproceedings",
            fields={"title": "A Paper", "booktitle": "A Conference", "year": "2026"},
        )
        publication = publication_from_bib(entry, "Alex Morgan")
        self.assertEqual(publication["year"], "2026")
        self.assertEqual(publication["venue"], "A Conference")
        self.assertTrue(render_publication(publication).startswith("\\cvpublication\n  {2026}\n"))

    def test_misc_publication_keeps_month_without_repeating_year(self):
        entry = Entry(
            "misc",
            fields={
                "title": "A Poster",
                "howpublished": "A Workshop",
                "address": "Naha, Japan",
                "month": "November",
                "year": "2025",
            },
        )
        publication = publication_from_bib(entry, "Alex Morgan")
        self.assertEqual(publication["year"], "2025")
        self.assertEqual(publication["venue"], "A Workshop, Naha, Japan, November")

    def test_missing_year_is_an_empty_column(self):
        entry = Entry("article", fields={"title": "Undated Paper", "journal": "A Journal"})
        publication = publication_from_bib(entry, "Alex Morgan")
        self.assertEqual(publication["year"], "")
        self.assertEqual(publication["venue"], "A Journal")


class OptionalSectionsTest(unittest.TestCase):
    def test_no_empty_headings(self):
        self.assertEqual(render_history({"heading": "GRANTS", "entries": []}), "")
        self.assertEqual(render_contact({"heading": "CONTACT", "email": ""}), "")

    def test_awards_and_grants_use_unfilled_sections(self):
        for heading in ("AWARDS", "GRANTS"):
            result = render_history({"heading": heading, "entries": [
                {"title": "Example", "date": "2025", "organization": "Council"}
            ]})
            self.assertTrue(result.startswith(r"\begin{cvsection}{" + heading + "}"))
            self.assertIn("Example", result)
            self.assertIn("2025", result)

    def test_empty(self):
        self.assertEqual(render_publications({}, BibliographyData()), "")
        self.assertEqual(render_presentations({}, {}, BibliographyData()), "")

    def test_each_publication_is_shown_once(self):
        bib = BibliographyData(entries={
            name: Entry("misc", fields={"title": name, "keywords": tags})
            for name, tags in [("Paper", "Journal, international"), ("Book", ""), ("Talk", "non-archival")]
        })
        groups = [{"keyword": tag, "heading": tag.upper()} for tag in ("journal", "international")]
        output = render_publications({"groups": groups}, bib)
        self.assertEqual(output.count("Paper"), 1)
        self.assertIn("Book", output)
        self.assertIn("JOURNAL", output)
        self.assertNotIn("INTERNATIONAL", output)
        self.assertNotIn("Talk", output)


class PresentationDetailsTest(unittest.TestCase):
    def test_presentations_keep_year_but_omit_month_and_address(self):
        for entry_type, venue_field in (
            ("misc", "howpublished"),
            ("inproceedings", "booktitle"),
        ):
            with self.subTest(entry_type=entry_type):
                entry = Entry(
                    entry_type,
                    fields={
                        "title": "A Poster",
                        venue_field: "A Workshop 2025",
                        "address": "Naha, Japan",
                        "month": "November",
                        "year": "2025",
                        "url": "https://example.com/poster",
                        "keywords": "non-archival",
                    },
                    persons={"author": [Person("Alex Morgan")]},
                )
                rendered = render_presentations(
                    {"keyword": "non-archival"},
                    {"highlight_author": "Alex Morgan"},
                    BibliographyData(entries={"poster": entry}),
                )
                self.assertTrue(rendered.startswith("\\cvpublication\n  {2025}\n"))
                self.assertIn(r"\href{https://example.com/poster}{A Poster}", rendered)
                self.assertIn(r"\uline{Alex Morgan}", rendered)
                self.assertIn("{A Workshop 2025}", rendered)
                self.assertNotIn("Naha", rendered)
                self.assertNotIn("November", rendered)
                self.assertEqual(rendered.count("2025"), 2)
                self.assertEqual(entry.fields["year"], "2025")
                self.assertEqual(entry.fields["month"], "November")
                self.assertEqual(entry.fields["address"], "Naha, Japan")


class LanguagePanelTest(unittest.TestCase):
    def test_empty_languages_emit_no_panel(self):
        self.assertEqual(render_languages({"items": []}), "")

    def test_language_panel_has_heading(self):
        rendered = render_languages(
            {"heading": "LANGUAGES", "items": [{"name": "Japanese", "level": "Native"}]}
        )
        self.assertTrue(rendered.startswith(r"\begin{cvsection}{LANGUAGES}"))
        self.assertTrue(rendered.endswith(r"\end{cvsection}"))

    def test_languages_use_content_column_and_bold_names(self):
        rendered = render_languages(
            {"heading": "LANGUAGES", "items": [{"name": "Japanese", "level": "Native"}]}
        )
        self.assertIn(r"\begin{cvcontentcolumn}", rendered)
        self.assertIn(r"{\bfseries Japanese}: Native\par", rendered)
        self.assertIn(r"\end{cvcontentcolumn}", rendered)
        self.assertNotIn(r"\bfseries Native", rendered)


if __name__ == "__main__":
    unittest.main()
