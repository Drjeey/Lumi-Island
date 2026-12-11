import unittest
from pathlib import Path
from unittest import mock

from lumi import api

ROOT = Path(__file__).resolve().parents[1]


class DocPagesTest(unittest.TestCase):
    def test_only_lumis_own_pages(self):
        for url in api.DOC_PAGES.values():
            self.assertTrue(url.startswith('https://github.com/Drjeey/Lumi-Island/'), url)

    def test_linked_files_exist(self):
        for name in ('PRIVACY.md', 'TERMS.md', 'SUPPORT.md', 'SECURITY.md', 'CONTRIBUTING.md'):
            self.assertTrue((ROOT / name).is_file(), name)

    def test_unknown_page_is_refused(self):
        with mock.patch('os.startfile', create=True) as start:
            self.assertEqual(api.SettingsAPI.open_doc(None, 'https://evil.example'), {'ok': False})
            start.assert_not_called()


if __name__ == '__main__':
    unittest.main()
