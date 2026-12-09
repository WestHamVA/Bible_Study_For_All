import importlib.util
import pathlib
import unittest

SYNC_PATH = pathlib.Path("bible_study_for_all_git_starter/scripts/sync_drive.py")


def load_sync_module():
    spec = importlib.util.spec_from_file_location("sync_drive", SYNC_PATH)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class TestSyncDriveParsing(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.mod = load_sync_module()

    def test_parse_filename_all_formats(self):
        cases = [
            ("full", "Genesis", "Genesis_Total_Overview.html", "em", (0, "", "Genesis Full Overview")),
            ("chapter", "Genesis", "Genesis_15.html", "em", (15, "", "Genesis Chapter 15")),
            ("chapter", "Genesis", "Genesis_15_.html", "em", (15, "", "Genesis Chapter 15")),
            ("disect", "Genesis", "Genesis_15_1_5.html", "em", (15, "15:1-5", "Genesis 15:1-5")),
            ("disect", "Genesis", "Genesis_15_6.html", "em", (15, "15:6", "Genesis 15:6")),
            ("disect", "창세기", "창세기_15_6.html", "km", (15, "15:6", "창세기 15:6")),
            ("disect", "출애굽기", "출애굽기_15_27.html", "km", (15, "15:27", "출애굽기 15:27")),
            ("disect", "1 Samuel", "1 Samuel_15_6.html", "em", (15, "15:6", "1 Samuel 15:6")),
        ]
        for mode, book, filename, lang, expected in cases:
            with self.subTest(filename=filename, mode=mode):
                self.assertEqual(self.mod.parse_filename(mode, book, filename, lang), expected)

    def test_sort_key_single_verse_order(self):
        a = {"lang": "km", "mode": "disect", "bookOrder": 2, "chapter": 15, "verseRange": "15:22-26", "label": "출애굽기 15:22-26"}
        b = {"lang": "km", "mode": "disect", "bookOrder": 2, "chapter": 15, "verseRange": "15:27", "label": "출애굽기 15:27"}
        self.assertLess(self.mod.sort_key(a), self.mod.sort_key(b))


if __name__ == "__main__":
    unittest.main()
