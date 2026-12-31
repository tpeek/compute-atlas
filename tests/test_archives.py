from datetime import date, datetime, timezone
import json
from pathlib import Path
import unittest
from tools.archives import climate, discoveries, restore, grid, publications, merge, kata, leela, refresh, SOURCES


class Archives(unittest.TestCase):
    def test_dataset(self):
        archive=json.loads(Path("public/archives.json").read_text())
        self.assertEqual(set(archive),set(SOURCES))
        for k, item in archive.items():
            self.assertEqual(item['source'],SOURCES[k][0])
            self.assertGreaterEqual(len(item['values']),18 if k=='gimps' else 20)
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
            if key=='leelazero':
                self.assertTrue(item['closed'])
                self.assertNotIn('attempt',item)
            else:
                self.assertTrue(item['failed'])
            self.assertEqual(item['values'],original[key])

    def test_seed_upgrade_and_discoveries(self):
        self.assertEqual(restore({'old':1,'new':2},{'old':3}),{'old':3,'new':2})
        row='<span class="bold">1996-11-13</span> &ndash; A discovered the 35th known Mersenne prime'
        self.assertEqual(discoveries(row),{'1996-11-13':1})
        for malformed in [row+row,row.replace('35th','36th'),row.replace('11-13','13-13')]:
            with self.assertRaises(ValueError):
                discoveries(malformed)

    def test_climate_citations(self):
        heading='<a class="accordion-head">2020</a><div>'
        block=heading+'<p><strong>A</strong> <strong>B</strong> Author</p></div>'
        self.assertEqual(climate(block),{'2020':1})
        for broken in [block+block,heading+'<p>changed layout</p></div>', '']:
            with self.assertRaises(ValueError):
                climate(broken)
        seed={'values':{'2020':1,'2021':2}}
        with self.assertRaises(ValueError):
            merge('climatepredictionnet',seed,{'2021':5},'2026-12-28')

    def test_closed_go_index_requires_complete_sequence(self):
        from tools.archives import leela_zero
        header='2021-02-15 Server shut down<th>Upload Date</th>'
        row='<tr><td>{}</td><td>{} 09:04</td><td><a href="/networks/'
        body=header+''.join(row.format(i,'2017-11-10' if i==0 else '2021-02-15') for i in range(288))
        self.assertEqual(leela_zero(body),{'2017-11-10':1,'2021-02-15':287})
        for corrupted in [body.replace('>1<','>0<'),body[:-12],body.replace('2021-02-15','2022-02-15')]:
            with self.assertRaises(ValueError):
                leela_zero(corrupted)

    def test_sheepit_render_months(self):
        from tools.archives import sheepit_render_time
        rows = [{"date":"2026-10-02","months":7.7}, {"date":"2026-10-03","months":0}]
        body = lambda rows: json.dumps({"rendered_months_per_day":rows})
        self.assertEqual(sheepit_render_time(body(rows)), {"2026-10-02":77,"2026-10-03":0})
        for invalid in [rows+rows, [{"date":"2026-10-02","months":0.01}], [{"date":"2026-10-02","months":-1}]]:
            with self.assertRaises(ValueError):
                sheepit_render_time(body(invalid))
        previous = {"values":{"2026-09-30":10}}
        dates = {f"2026-10-{d:02d}":15 for d in range(1,7)}
        result = merge("sheepit", previous, dates, "2026-10-06T05:00:00Z")
        self.assertEqual(sum(result["values"].values()),85)
        self.assertNotIn("2026-10-06",result["values"])
