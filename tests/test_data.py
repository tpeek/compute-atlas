from tools.observe import parse
from pathlib import Path
import json, unittest

class Data(unittest.TestCase):
    def test_registry(self):
        ps=json.loads(Path('public/projects.json').read_text())
        for field in ('id','name'):
            self.assertEqual(len({p[field] for p in ps}),len(ps))
        for p in ps:
            self.assertIn(p['category'],['Astronomy & space','Mathematics','Climate','Health & medicine','Computer science','Particle physics','Biology','Multidisciplinary','Physical sciences','Earth science','Engineering','Artificial intelligence','Computer graphics'])
            self.assertTrue(p['source'].startswith('https://'))
    def test_sources(self):
        previous={}
        for row in json.loads(Path('public/history.json').read_text()):
            valid={k:v for k,v in row['results'].items() if isinstance(v,dict)}
            self.assertTrue(valid or any("error" not in n for n in row.get("networks",{}).values()))
            for k,d in valid.items():
                for metric in ['ready','running']:
                    self.assertGreaterEqual(d[metric],0)
                if k in previous:
                    self.assertLess(d['running'],max(10000000,previous[k]['running']*100))
                previous[k]=d
    def test_parser(self):
        template='<td>Tasks ready to send</td><td>{}</td><td>Tasks in progress</td><td>1,000</td>'
        self.assertEqual(parse(template.format(0)),dict(ready=0,running=1000))
        for s in ['',template.format(-1),'Maintenance']:
            with self.assertRaises(ValueError): parse(s)

    def test_compact_keeps_last_good_and_latest_failure(self):
        from tools.recent import compact
        history=[
            dict(results=dict(a=dict(ready=8))),
            dict(results=dict(a=dict(ready=0)), networks=dict(gimps=dict(work=4))),
            dict(results=dict(a="timeout"), networks=dict(gimps=dict(error="invalid"))),
            dict(results=dict(a="timeout"))
        ]
        self.assertEqual(compact(history),history[1:])

    def test_years(self):
        for p in json.loads(Path("public/projects.json").read_text()):
            if "start" in p and "end" in p:
                self.assertLessEqual(p["start"],p["end"])

    def test_event_evidence(self):
        from datetime import date
        for p in json.loads(Path('public/projects.json').read_text()):
            for field, event in p.get('evidence', {}).items():
                self.assertIn(field, ('start','end','pause','development','testing','registration','operations','dispatchEnd'))
                when = event['date']
                day = date.fromisoformat(when + {4:'-01-01',7:'-01',10:''}[len(when)])
                self.assertLessEqual(day,date.fromisoformat(event['reviewed']))
                if field in ('start','end'):
                    self.assertEqual(day.year,p[field])
                self.assertTrue(event['url'].startswith('https://'))

    def test_reviewed_mac_application_records(self):
        from datetime import date
        for p in json.loads(Path('public/projects.json').read_text()):
            if not p.get('applications'):
                continue
            apps=p['applications']
            self.assertTrue(apps['url'].startswith('https://'))
            self.assertTrue(date.fromisoformat(apps['reviewed']))
            self.assertTrue(apps['builds'])
            for build in apps['builds']:
                self.assertIn(build['mac'],p['hardware']['mac'])
                self.assertTrue(build['name'] and build['version'])
                if 'memoryGB' in build:
                    self.assertIs(type(build['memoryGB']) in (int,float),True)
                    self.assertGreater(build['memoryGB'],0)
            if 'requirementsSource' in apps:
                self.assertTrue(apps['requirementsSource'].startswith('https://'))
