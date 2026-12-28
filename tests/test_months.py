import json
from pathlib import Path
import tempfile
import unittest

from tools.months import partition


class Months(unittest.TestCase):
    def test_rollover_overlap_and_replay(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            a, b, c = [{'time': t} for t in ('2025-12-01T00:00:00Z',
                '2026-01-01T00:30:00+01:00','2026-01-01T00:00:00Z')]
            partition(root, [b, a])
            partition(root, [b, c])
            partition(root, [c])
            self.assertEqual(json.loads((root / 'index.json').read_text()),
                             {'2025-12': 2, '2026-01': 1})
            self.assertEqual(json.loads((root / '2025-12.json').read_text()), [a, b])
            with self.assertRaises(ValueError):
                partition(root, [dict(c, results={})])
            with self.assertRaises(ValueError):
                partition(root, [{'time': '2026-01-01'}])
