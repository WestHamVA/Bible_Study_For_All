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

    def test_module_imports(self):
        self.assertIsNotNone(self.mod)

    def test_parse_filename_if_present(self):
        parse_fn = getattr(self.mod, "parse_filename", None)
        if parse_fn is None:
            self.skipTest("parse_filename() not exposed directly in sync_drive.py")

        cases = [
            ("Genesis_Total_Overview.html", "Full"),
            ("Genesis_15.html", "Chapter"),
            ("Genesis_15_.html", "Chapter"),
            ("Genesis_15_1_5.html", "Disect"),
            ("Genesis_15_6.html", "Disect"),
            ("창세기_15_6.html", "Disect"),
            ("1 Samuel_15_6.html", "Disect"),
        ]
        for filename, mode in cases:
            with self.subTest(filename=filename, mode=mode):
                result = parse_fn(filename, mode)
                self.assertIsNotNone(result)


if __name__ == "__main__":
    unittest.main()
