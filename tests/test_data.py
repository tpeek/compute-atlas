from tools.observe import parse
from pathlib import Path
import json, unittest

class Data(unittest.TestCase):
    def test_registry(self):
        ps=json.loads(Path('public/projects.json').read_text())
        for field in ('id','name'):
            self.assertEqual(len({p[field] for p in ps}),len(ps))
        for p in ps:
            self.assertIn(p['category'],['Astronomy & space','Mathematics','Climate','Health & medicine','Computer science','Particle physics','Biology','Multidisciplinary','Physical sciences','Earth science','Engineering','Artificial intelligence'])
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
