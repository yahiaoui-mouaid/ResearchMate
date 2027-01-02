from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APITestCase

from ai.schemas import (
    BatchAnalysisResult,
    ExtractedField,
    OverviewPaperItem,
    PaperAnalysis,
    PaperComparison,
    ReferenceEntry,
    ResearchPlan,
    ResearchReport,
)
from research.models import PaperAnalysisCache, ResearchReportRecord, SavedPaper
from research.services.openalex import normalize_openalex_work, reconstruct_abstract

User = get_user_model()


class OpenAlexHelperTests(TestCase):
    def test_reconstruct_abstract(self):
        inverted = {"Deep": [0], "learning": [1, 4], "improves": [2], "fall": [3]}
        self.assertEqual(reconstruct_abstract(inverted), "Deep learning improves fall learning")
        self.assertIsNone(reconstruct_abstract(None))
        self.assertIsNone(reconstruct_abstract({}))

    def test_normalize_openalex_work(self):
        raw = {
            "id": "https://openalex.org/W100",
            "display_name": "Deep Learning for Fall Detection",
            "publication_year": 2025,
            "doi": "https://doi.org/10.1000/fall.2025",
            "cited_by_count": 17,
            "open_access": {"is_oa": True, "oa_url": "https://example.org/paper.pdf"},
            "primary_location": {
                "landing_page_url": "https://example.org/paper",
                "source": {"display_name": "IEEE JBHI"},
            },
            "authorships": [
                {
                    "author": {"display_name": "Jane Doe"},
                    "institutions": [{"display_name": "MIT"}],
                }
            ],
            "abstract_inverted_index": {"Wearable": [0], "sensors": [1], "detect": [2], "falls.": [3]},
        }
        normalized = normalize_openalex_work(raw)
        self.assertIsNotNone(normalized)
        self.assertEqual(normalized["id"], "https://openalex.org/W100")
        self.assertEqual(normalized["authors"], ["Jane Doe"])
        self.assertEqual(normalized["affiliations"], "MIT")
        self.assertEqual(normalized["venue"], "IEEE JBHI")
        self.assertEqual(normalized["abstract"], "Wearable sensors detect falls.")
        self.assertTrue(normalized["is_open_access"])


def _sample_analysis(paper_id: str, title: str) -> PaperAnalysis:
    return PaperAnalysis(
        paper_id=paper_id,
        title=title,
        authors=["Jane Doe"],
        publication_year=2025,
        status="success",
        summary=f"Summary of {title}.",
        research_problem=ExtractedField(value="Detect falls accurately.", status="reported"),
        methodology=ExtractedField(value="1D CNN + LSTM.", status="reported"),
        dataset=ExtractedField(value="SisFall (4,500 trials).", status="reported"),
        main_results=ExtractedField(value="97.2% F1 score.", status="reported"),
        limitations=ExtractedField(value="Simulated lab falls only.", status="reported"),
        key_contributions=ExtractedField(value="Low-latency wearable model.", status="reported"),
        missing_information=["Real-world elderly deployment metrics."],
    )


class ResearchAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="researcher@example.com",
            password="StrongPassword123!",
            first_name="Nadia",
        )
        res = self.client.post(
            "/api/auth/jwt/create/",
            {"email": "researcher@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.token = res.data["access"]
        self.auth = {"HTTP_AUTHORIZATION": f"Bearer {self.token}"}

    @patch("research.views.search_openalex", autospec=True)
    @patch("research.views.create_research_plan", autospec=True)
    def test_search_endpoint_returns_frontend_paper_shape(self, mock_plan, mock_openalex):
        mock_plan.return_value = ResearchPlan(
            original_topic="Fall Detection",
            interpreted_research_question="How does deep learning detect falls?",
            main_keywords=["fall", "detection", "deep learning"],
            suggested_search_queries=["fall detection deep learning"],
            suggested_analysis_focus="Compare models and datasets.",
        )
        mock_openalex.return_value = (
            [
                {
                    "id": "https://openalex.org/W1",
                    "title": "Fall Detection Using Deep Learning",
                    "authors": ["Jane Doe", "John Roe"],
                    "affiliations": "MIT",
                    "publication_year": 2025,
                    "venue": "IEEE Sensors",
                    "doi": "https://doi.org/10.1000/test1",
                    "abstract": "Deep learning improves wearable fall detection accuracy.",
                    "paper_url": "https://openalex.org/W1",
                    "open_access_url": "https://example.org/w1.pdf",
                    "is_open_access": True,
                    "cited_by_count": 24,
                }
            ],
            120,
        )

        res = self.client.post(
            "/api/research/search",
            {"topic": "Fall Detection", "yearFrom": 2021, "yearTo": 2026},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        self.assertEqual(res.data["totalEstimated"], 120)
        self.assertEqual(len(res.data["papers"]), 1)
        paper = res.data["papers"][0]
        self.assertEqual(paper["id"], "https://openalex.org/W1")
        self.assertEqual(paper["authors"], "Jane Doe, John Roe")
        self.assertEqual(paper["accessLabel"], "Open Access")
        self.assertEqual(paper["doi"], "10.1000/test1")

    @patch("research.views.analyze_paper", autospec=True)
    def test_analyze_caches_result_in_sqlite(self, mock_analyze):
        mock_analyze.return_value = _sample_analysis("https://openalex.org/W1", "Fall Paper")
        payload = {
            "paper": {
                "id": "https://openalex.org/W1",
                "title": "Fall Paper",
                "authors": "Jane Doe",
                "year": 2025,
                "abstract": "Wearable sensors detect falls with CNN.",
            }
        }

        res1 = self.client.post("/api/research/analyze", payload, format="json")
        self.assertEqual(res1.status_code, status.HTTP_200_OK, res1.data)
        self.assertEqual(res1.data["researchQuestion"], "Detect falls accurately.")
        self.assertEqual(PaperAnalysisCache.objects.count(), 1)
        self.assertEqual(mock_analyze.call_count, 1)

        # Second call hits cache without invoking Gemini again.
        res2 = self.client.post("/api/research/analyze", payload, format="json")
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_analyze.call_count, 1)

    @patch("research.views.compare_papers", autospec=True)
    @patch("research.views.analyze_papers", autospec=True)
    def test_compare_and_report_endpoints(self, mock_batch, mock_compare):
        a1 = _sample_analysis("https://openalex.org/W1", "Paper One")
        a2 = _sample_analysis("https://openalex.org/W2", "Paper Two")
        mock_batch.return_value = BatchAnalysisResult(
            analyses=[a1, a2],
            total_papers=2,
            succeeded_count=2,
            succeeded_paper_ids=["https://openalex.org/W1", "https://openalex.org/W2"],
        )
        mock_compare.return_value = PaperComparison(
            compared_paper_ids=["https://openalex.org/W1", "https://openalex.org/W2"],
            similarities=["Both evaluate wearable fall detection."],
            methodological_differences=["Paper One uses CNN while Paper Two uses Transformers."],
            status="completed",
        )

        papers_payload = [
            {
                "id": "https://openalex.org/W1",
                "title": "Paper One",
                "authors": "Jane Doe",
                "year": 2025,
                "abstract": "Abstract one.",
            },
            {
                "id": "https://openalex.org/W2",
                "title": "Paper Two",
                "authors": "John Roe",
                "year": 2024,
                "abstract": "Abstract two.",
            },
        ]

        comp_res = self.client.post(
            "/api/research/compare",
            {"topic": "Fall Detection", "papers": papers_payload},
            format="json",
        )
        self.assertEqual(comp_res.status_code, status.HTTP_200_OK, comp_res.data)
        self.assertIn("wearable", comp_res.data["keySimilarities"])
        self.assertEqual(len(comp_res.data["rows"]), 5)

        with patch("research.views.generate_report", autospec=True) as mock_report:
            mock_report.return_value = ResearchReport(
                title="Fall Detection Synthesis",
                topic="Fall Detection",
                introduction="Intro text.",
                overview_of_selected_papers=[
                    OverviewPaperItem(
                        paper_id="https://openalex.org/W1",
                        title="Paper One",
                        authors=["Jane Doe"],
                        publication_year=2025,
                        main_research_objective="Detect falls.",
                        main_methodology="CNN",
                        analysis_status="success",
                    )
                ],
                methodological_comparison="Comparison prose.",
                dataset_comparison="Dataset prose.",
                key_findings=["High accuracy: CNN achieves 97% F1."],
                research_challenges_and_limitations=["Lab datasets only."],
                potential_research_directions=["Real-world trials: Validate with elderly cohorts."],
                references=[
                    ReferenceEntry(
                        reference_number=1,
                        paper_id="https://openalex.org/W1",
                        title="Paper One",
                        formatted_citation="Jane Doe (2025). Paper One.",
                    )
                ],
                markdown="# Fall Detection Synthesis",
            )
            rep_res = self.client.post(
                "/api/research/report",
                {
                    "topic": "Fall Detection",
                    "papers": papers_payload,
                    "comparison": comp_res.data,
                },
                format="json",
                **self.auth,
            )
            self.assertEqual(rep_res.status_code, status.HTTP_200_OK, rep_res.data)
            self.assertEqual(rep_res.data["title"], "Fall Detection Synthesis")
            self.assertEqual(rep_res.data["keyFindings"][0]["lead"], "High accuracy")
            self.assertEqual(ResearchReportRecord.objects.filter(user=self.user).count(), 1)

    def test_library_crud_for_authenticated_user(self):
        # Unauthenticated rejected
        unauth = self.client.get("/api/research/library/")
        self.assertEqual(unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        # Save paper
        save_res = self.client.post(
            "/api/research/library/",
            {
                "paper_id": "https://openalex.org/W99",
                "collection": "General Reading List",
                "paper": {"id": "https://openalex.org/W99", "title": "Saved Study"},
            },
            format="json",
            **self.auth,
        )
        self.assertEqual(save_res.status_code, status.HTTP_201_CREATED, save_res.data)
        self.assertEqual(SavedPaper.objects.filter(user=self.user).count(), 1)

        # List saved papers
        list_res = self.client.get("/api/research/library/", **self.auth)
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data), 1)

        # Remove saved paper
        del_res = self.client.delete(
            "/api/research/library/remove/?paper_id=https://openalex.org/W99",
            **self.auth,
        )
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertTrue(del_res.data["deleted"])
        self.assertEqual(SavedPaper.objects.filter(user=self.user).count(), 0)
