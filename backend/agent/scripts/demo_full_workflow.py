"""End-to-end live demo of the complete ResearchMate AI workflow.

Uses realistic sample Fall Detection papers (in place of Mouaid's OpenAlex
backend) and runs ALL 7 agent steps live against your configured Gemini model.

Run from the project root:

    python scripts\\demo_full_workflow.py

Outputs are printed to the terminal and saved to `demo_output/`:
- `demo_output/result.json`  (full CompleteResearchResult for Sara/Mouaid)
- `demo_output/report.md`    (ready-to-render Markdown report)
"""

from __future__ import annotations

import sys
from pathlib import Path

AGENT_DIR = Path(__file__).resolve().parent.parent
ROOT = AGENT_DIR.parent.parent
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from ai import (
    AISettings,
    GeminiService,
    ResearchPlan,
    WorkflowOptions,
    run_research_workflow,
)


SAMPLE_PAPERS = [
    {
        "id": "https://openalex.org/W4001",
        "title": "Deep Learning Fall Detection Using Wearable Accelerometers and CNN-LSTM",
        "authors": ["A. Benali", "S. Haddad"],
        "publication_year": 2024,
        "doi": "https://doi.org/10.1000/fall.2024.4001",
        "abstract": (
            "Elderly falls are a leading cause of injury worldwide. We propose a lightweight "
            "CNN-LSTM hybrid neural network for real-time fall detection using tri-axial "
            "accelerometer and gyroscope signals from wearable sensors. Evaluated on the "
            "public SisFall dataset, the model achieves 97.2% accuracy and 96.8% sensitivity. "
            "However, the dataset contains only simulated falls performed by young healthy "
            "volunteers, which may limit generalization to real-world elderly falls."
        ),
        "paper_url": "https://openalex.org/W4001",
        "open_access_url": None,
        "cited_by_count": 19,
    },
    {
        "id": "https://openalex.org/W4002",
        "title": "Vision-Based Elderly Fall Detection Using Pose Estimation and Transformers",
        "authors": ["M. Laurent", "K. Patel", "R. Chen"],
        "publication_year": 2023,
        "doi": "https://doi.org/10.1000/fall.2023.4002",
        "abstract": (
            "This paper addresses automated fall detection in indoor monitoring environments "
            "without requiring users to wear devices. We extract 2D skeletal keypoints using "
            "pose estimation and classify temporal motion sequences with a transformer encoder. "
            "On the UR Fall Detection dataset, the method reports an F1-score of 94.6%. "
            "Key limitations include sensitivity to occlusion, low-light conditions, and "
            "privacy concerns associated with camera-based monitoring."
        ),
        "paper_url": "https://openalex.org/W4002",
        "open_access_url": "https://example.org/w4002.pdf",
        "cited_by_count": 31,
    },
    {
        "id": "https://openalex.org/W4003",
        "title": "Radar-Based Fall Detection with Deep Convolutional Networks in Assisted Living",
        "authors": ["N. Ibrahim", "T. Novak"],
        "publication_year": 2024,
        "doi": "https://doi.org/10.1000/fall.2024.4003",
        "abstract": (
            "Privacy-preserving fall detection is critical for assisted living homes. We explore "
            "a 2D convolutional neural network trained on micro-Doppler spectrogram images "
            "captured from millimeter-wave radar sensors. The study demonstrates reliable "
            "distinction between falls and daily activities in controlled room trials, though "
            "multi-person scenes remain challenging."
        ),
        "paper_url": "https://openalex.org/W4003",
        "open_access_url": None,
        "cited_by_count": 12,
    },
    {
        "id": "https://openalex.org/W4004",
        "title": "Wearable Fall Detection Using Deep Learning (Missing Abstract Demo)",
        "authors": ["J. Martin"],
        "publication_year": 2022,
        "doi": None,
        "abstract": None,
        "paper_url": "https://openalex.org/W4004",
        "open_access_url": None,
        "cited_by_count": 4,
    },
    {
        "id": "https://openalex.org/W4005",
        "title": "Crop Yield Prediction from Satellite Multispectral Imagery",
        "authors": ["L. Silva"],
        "publication_year": 2024,
        "doi": "https://doi.org/10.1000/agri.2024.4005",
        "abstract": (
            "We apply gradient boosting and satellite multispectral imagery to forecast wheat "
            "yields across regional farms."
        ),
        "paper_url": "https://openalex.org/W4005",
        "open_access_url": None,
        "cited_by_count": 45,
    },
]


def fake_openalex_provider(plan: ResearchPlan) -> list[dict]:
    """Simulates Mouaid's backend returning normalized OpenAlex paper dicts."""
    print(f"[Mock Backend] Received {len(plan.suggested_search_queries)} search queries.")
    for q in plan.suggested_search_queries:
        print(f"   - {q}")
    return SAMPLE_PAPERS


def main() -> int:
    topic = "Fall Detection Using Deep Learning"
    settings = AISettings.from_env()
    try:
        settings.validate_for_gemini()
    except Exception as exc:
        print(f"[SKIP] {exc}")
        return 1

    print(f"Running FULL 7-step ResearchMate AI workflow with model: {settings.gemini_model}")
    print(f"Topic: {topic}\n")

    service = GeminiService(settings)
    result = run_research_workflow(
        topic=topic,
        paper_search_provider=fake_openalex_provider,
        options=WorkflowOptions(max_papers_to_select=5),
        llm_client=service,
    )

    print("\n=== WORKFLOW TRACE ===")
    for step in result.trace:
        print(f"- {step.step}: [{step.status}] {step.detail}")

    if result.warnings:
        print("\n=== WARNINGS ===")
        for warning in result.warnings:
            print(f"- {warning}")

    print("\n=== SELECTION SUMMARY ===")
    print(f"Selected: {len(result.selection.selected_papers)} | Excluded: {len(result.selection.excluded_papers)}")
    for d in result.selection.decisions:
        status = "SELECTED" if d.selected else "EXCLUDED"
        print(f"  [{status}] {d.paper_id} (score={d.relevance_score:.2f}) — {d.reason}")

    print("\n=== GENERATED MARKDOWN REPORT ===")
    print(result.report.markdown)

    out_dir = ROOT / "demo_output"
    out_dir.mkdir(exist_ok=True)
    (out_dir / "result.json").write_text(result.model_dump_json(indent=2), encoding="utf-8")
    (out_dir / "report.md").write_text(result.report.markdown, encoding="utf-8")

    print(f"[OK] Saved full JSON to: {out_dir / 'result.json'}")
    print(f"[OK] Saved Markdown report to: {out_dir / 'report.md'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
