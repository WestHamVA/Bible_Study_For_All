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
            ("disect", "Genesis", "Genesis_1_1_5.html", "em", (1, "1:1-5", "Genesis 1:1-5")),
            ("disect", "Genesis", "Genesis_15_1_5.html", "em", (15, "15:1-5", "Genesis 15:1-5")),
            ("disect", "Genesis", "Genesis_15_6.html", "em", (15, "15:6", "Genesis 15:6")),
            ("disect", "창세기", "창세기_15_6.html", "km", (15, "15:6", "창세기 15:6")),
            ("disect", "출애굽기", "출애굽기_15_27.html", "km", (15, "15:27", "출애굽기 15:27")),
            ("disect", "1 Samuel", "1 Samuel_15_6.html", "em", (15, "15:6", "1 Samuel 15:6")),
            # Multi-number Disect formats (4-number cross-chapter & 5-number split-verse)
            ("disect", "Isaiah", "Isaiah_3_16_4_1.html", "em", (3, "3:16-4:1", "Isaiah 3:16-4:1")),
            ("disect", "이사야", "이사야_3_16_4_1.html", "km", (3, "3:16-4:1", "이사야 3:16-4:1")),
            ("disect", "2 Corinthians", "2_Corinthians_6_14_7_1.html", "em", (6, "6:14-7:1", "2 Corinthians 6:14-7:1")),
            ("disect", "2 Corinthians", "2 Corinthians_6_14_7_1.html", "em", (6, "6:14-7:1", "2 Corinthians 6:14-7:1")),
            ("disect", "고린도후서", "고린도후서_6_14_7_1.html", "km", (6, "6:14-7:1", "고린도후서 6:14-7:1")),
            ("disect", "Daniel", "Daniel_8_9_14_23_25.html", "em", (8, "8:9-14, 23-25", "Daniel 8:9-14, 23-25")),
            ("disect", "다니엘", "다니엘_8_9_14_23_25.html", "km", (8, "8:9-14, 23-25", "다니엘 8:9-14, 23-25")),
            ("disect", "Daniel", "Daniel_8_15_19_26_27.html", "em", (8, "8:15-19, 26-27", "Daniel 8:15-19, 26-27")),
            ("disect", "다니엘", "다니엘_8_15_19_26_27.html", "km", (8, "8:15-19, 26-27", "다니엘 8:15-19, 26-27")),
            ("disect", "Daniel", "Daniel_8_1_8_20_22.html", "em", (8, "8:1-8, 20-22", "Daniel 8:1-8, 20-22")),
            ("disect", "다니엘", "다니엘_8_1_8_20_22.html", "km", (8, "8:1-8, 20-22", "다니엘 8:1-8, 20-22")),
            ("disect", "Matthew", "Matthew_26_1_5_14_16.html", "em", (26, "26:1-5, 14-16", "Matthew 26:1-5, 14-16")),
            ("disect", "마태복음", "마태복음_26_1_5_14_16.html", "km", (26, "26:1-5, 14-16", "마태복음 26:1-5, 14-16")),
        ]
        for mode, book, filename, lang, expected in cases:
            with self.subTest(filename=filename, mode=mode):
                self.assertEqual(self.mod.parse_filename(mode, book, filename, lang), expected)

    def test_sort_key_single_verse_order(self):
        a = {"lang": "km", "mode": "disect", "bookOrder": 2, "chapter": 15, "verseRange": "15:22-26", "label": "출애굽기 15:22-26"}
        b = {"lang": "km", "mode": "disect", "bookOrder": 2, "chapter": 15, "verseRange": "15:27", "label": "출애굽기 15:27"}
        self.assertLess(self.mod.sort_key(a), self.mod.sort_key(b))

    def test_sort_key_multi_number_disect_order(self):
        a = {"lang": "em", "mode": "disect", "bookOrder": 27, "chapter": 8, "verseRange": "8:9-14, 23-25", "label": "Daniel 8:9-14, 23-25"}
        b = {"lang": "em", "mode": "disect", "bookOrder": 27, "chapter": 8, "verseRange": "8:15-19, 26-27", "label": "Daniel 8:15-19, 26-27"}
        self.assertLess(self.mod.sort_key(a), self.mod.sort_key(b))


if __name__ == "__main__":
    unittest.main()
