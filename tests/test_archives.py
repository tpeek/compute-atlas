from datetime import date, datetime, timezone
import json
from pathlib import Path
import unittest
from tools.archives import grid, publications, merge, kata, leela, refresh, SOURCES


class Archives(unittest.TestCase):
    def test_dataset(self):
        archive=json.loads(Path("public/archives.json").read_text())
        self.assertEqual(set(archive),set(SOURCES))
        for k, item in archive.items():
            self.assertEqual(item['source'],SOURCES[k][0])
            self.assertGreaterEqual(len(item['values']),20)
            for day,n in item['values'].items():
                self.assertIs(type(n),int)
                self.assertGreaterEqual(n,0)
                self.assertLessEqual(date.fromisoformat(day+'-01-01' if len(day)==4 else day),datetime.fromisoformat(item['retrieved']).date())
        self.assertEqual(min(archive['worldcommunitygrid']['values']), '2004-11-16')

    def test_missing_and_duplicate_reports(self):
        row='01/01/2026 1:2:03:04:05 22 1,222 '
        self.assertEqual(grid('Results returned '+row),{'2026-01-01':1222})
        with self.assertRaises(ValueError):
            grid('Results returned '+row+row)
        with self.assertRaises(ValueError):
            merge('worldcommunitygrid',{'values':{'2026-01-01':42}}, {},'2026-02-01')

    def test_unique_titles(self):
        body='<h3 class="papers-year__title">2021</h3><a class="papers__title">Protein B.</a><a class="papers__title">protein b</a></section>'
        self.assertEqual(publications(body),{'2021':1})

    def test_network_dates(self):
        item={'name':'kata1-model','created_at':'2025-12-31T23:10:00-02:00'}
        self.assertEqual(kata(json.dumps([item])),{'2026-01-01':1})
        with self.assertRaises(ValueError):
            kata(json.dumps([item,item]))
        self.assertEqual(leela('no table'),{})

    def test_refresh_preserves_old_reports(self):
        archive=json.loads(Path("public/archives.json").read_text())
        original={key:item['values'].copy() for key,item in archive.items()}
        refresh(archive,lambda _:'',datetime(2099,1,1,tzinfo=timezone.utc))
        for key,item in archive.items():
            self.assertTrue(item['failed'])
            self.assertEqual(item['values'],original[key])
