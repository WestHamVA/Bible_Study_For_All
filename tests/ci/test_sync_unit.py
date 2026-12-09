import importlib.util
import inspect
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

    def test_module_imports(self):
        self.assertIsNotNone(self.mod)

    def test_parse_filename_if_present(self):
        parse_fn = getattr(self.mod, "parse_filename", None)
        if parse_fn is None:
            self.skipTest("parse_filename() not exposed directly in sync_drive.py")

        sig = inspect.signature(parse_fn)
        params = list(sig.parameters.keys())

        cases = [
            ("Genesis", "Full", "Genesis_Total_Overview.html", "em"),
            ("Genesis", "Chapter", "Genesis_15.html", "em"),
            ("Genesis", "Chapter", "Genesis_15_.html", "em"),
            ("Genesis", "Disect", "Genesis_15_1_5.html", "em"),
            ("Genesis", "Disect", "Genesis_15_6.html", "em"),
            ("창세기", "Disect", "창세기_15_6.html", "km"),
            ("1 Samuel", "Disect", "1 Samuel_15_6.html", "em"),
        ]

        for book, mode, filename, lang in cases:
            value_map = {
                "book": book,
                "book_name": book,
                "book_folder": book,
                "folder": book,
                "mode": mode,
                "study_mode": mode,
                "filename": filename,
                "file_name": filename,
                "name": filename,
                "lang": lang,
                "language": lang,
            }
            kwargs = {p: value_map[p] for p in params if p in value_map}
            with self.subTest(filename=filename, mode=mode, params=params):
                result = parse_fn(**kwargs)
                self.assertIsNotNone(result)


if __name__ == "__main__":
    unittest.main()
