import os
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

SCRIPTS_DIR = Path(__file__).resolve().parents[2] / "bible_study_for_all_git_starter" / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import fetch_living_life as fll  # noqa: E402
import fetch_maeil_bible as fmb  # noqa: E402


SAMPLE_HTML = """
<!DOCTYPE html>
<html>
<head>
  <meta property="og:title" content="고린도후서 10:12~18 주님께 인정받는 참된 사역자 - 두란노 생명의 삶" />
</head>
<body><h1>고린도후서 10:12~18</h1></body>
</html>
"""


class TestFetchLivingLifeTitleEn(unittest.TestCase):
    def test_parse_preserves_all_existing_fields_and_adds_title_en(self):
        with patch.object(fll, "translate_title_ko_to_en", return_value="A True Servant Approved by the Lord"):
            entry = fll.parse_passage_metadata(
                SAMPLE_HTML,
                "2026-12-10",
                "https://www.duranno.com/qt/view/bible.asp?qtDate=2026-12-10",
            )
        expected_keys = {
            "date",
            "bookOrder",
            "bookKo",
            "bookEn",
            "refKo",
            "refEn",
            "titleKo",
            "titleEn",
            "ranges",
            "sourceUrl",
        }
        self.assertEqual(set(entry.keys()), expected_keys)
        self.assertEqual(entry["bookOrder"], 47)
        self.assertEqual(entry["refEn"], "2 Corinthians 10:12-18")
        self.assertEqual(entry["titleKo"], "주님께 인정받는 참된 사역자")
        self.assertEqual(entry["titleEn"], "A True Servant Approved by the Lord")

    def test_reuses_cached_title_en_without_network_call(self):
        existing = {
            "titleKo": "주님께 인정받는 참된 사역자",
            "titleEn": "A True Servant Approved by the Lord",
        }
        with patch.object(fll.requests, "get") as mock_get, patch.object(fll.requests, "post") as mock_post:
            res = fll.translate_title_ko_to_en("주님께 인정받는 참된 사역자", existing_entry=existing)
        self.assertEqual(res, "A True Servant Approved by the Lord")
        mock_get.assert_not_called()
        mock_post.assert_not_called()

    def test_primary_gtx_translation_and_cleanup(self):
        mock_resp = MagicMock(status_code=200)
        mock_resp.json.return_value = [[['"Love in the Gospel Preached Freely"', "값없이 전한 복음에 담긴 사랑"]]]
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False), patch.object(
            fll.requests, "get", return_value=mock_resp
        ):
            res = fll.translate_title_ko_to_en("값없이 전한 복음에 담긴 사랑")
        self.assertEqual(res, "Love in the Gospel Preached Freely")

    def test_falls_back_to_mymemory_when_gtx_fails(self):
        mm_resp = MagicMock(status_code=200)
        mm_resp.json.return_value = {"responseData": {"translatedText": "Zeal That Awakens Discernment"}}

        def side_effect(url, *args, **kwargs):
            if "translate.googleapis.com" in url:
                raise RuntimeError("network timeout")
            return mm_resp

        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False), patch.object(
            fll.requests, "get", side_effect=side_effect
        ):
            res = fll.translate_title_ko_to_en("잘못된 분별을 일깨우는 열심")
        self.assertEqual(res, "Zeal That Awakens Discernment")

    def test_graceful_empty_fallback_when_all_translators_fail(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False), patch.object(
            fll.requests, "get", side_effect=RuntimeError("offline")
        ):
            res = fll.translate_title_ko_to_en("손바닥에 새기신 이름")
        self.assertEqual(res, "")

    def test_rejects_hangul_leak_in_clean_english_title(self):
        self.assertEqual(fll.clean_english_title("손바닥에 Engraved Name"), "")

    def test_maeil_bible_build_entry_includes_title_en(self):
        with patch.object(fmb, "translate_title_ko_to_en", return_value="A Name Engraved on the Palms"):
            entry = fmb.build_entry("2026-12-12", "손바닥에 새기신 이름", "이사야(Isaiah) 49:14 - 50:3")
        self.assertIsNotNone(entry)
        self.assertEqual(entry["titleKo"], "손바닥에 새기신 이름")
        self.assertEqual(entry["titleEn"], "A Name Engraved on the Palms")
        self.assertEqual(entry["refEn"], "Isaiah 49:14-50:3")


if __name__ == "__main__":
    unittest.main()
