"""Optional live smoke test for the Gemini API connection.

Run manually ONLY when a real GEMINI_API_KEY is configured in `.env` or your
shell environment:

    python scripts/smoke_test_gemini.py
"""

from __future__ import annotations

import sys
from pathlib import Path

# Allow running directly as `python scripts/smoke_test_gemini.py`.
AGENT_DIR = Path(__file__).resolve().parent.parent
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from ai import AISettings, GeminiService, create_research_plan


def main() -> int:
    settings = AISettings.from_env()
    try:
        settings.validate_for_gemini()
    except Exception as exc:
        print(f"[SKIP] {exc}")
        return 1

    print(f"Running live Gemini smoke test with model: {settings.gemini_model}")
    service = GeminiService(settings)
    plan = create_research_plan(
        "Fall Detection Using Deep Learning",
        llm_client=service,
    )
    print("\n--- Research Plan Result ---")
    print(plan.model_dump_json(indent=2))
    print("\n[OK] Live Gemini API smoke test succeeded.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
