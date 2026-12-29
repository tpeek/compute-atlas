import json
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from tools.probes import CODES, SOURCE, parse, refresh


class ProbeHistory(unittest.TestCase):
    now = datetime(2026, 12, 29, tzinfo=timezone.utc)

    def fixture(self):
        return dict(status='ok', data_call_name='atlas-probe-deployment', data=dict(
            deployments=[dict(resource=k, deployment=[
                dict(date='2020-03-01', statuses=dict(connected=0)),
                dict(date='2020-02-29', statuses=dict(connected=2))]) for k in CODES]))

    def test_aggregate_and_weekly_cache(self):
        data = refresh({}, lambda url:json.dumps(self.fixture()), self.now)
        self.assertEqual(data['source'], SOURCE)
        self.assertEqual(data['countries']['cc_jp'],{'2020-02-29':2, '2020-03-01':0})
        self.assertIs(data,refresh(data,None,self.now+timedelta(days=6)))
        broken=self.fixture()
        for group in broken['data']['deployments']:
            group['deployment'].pop()
        next_report = refresh(data,lambda url:json.dumps(broken),self.now+timedelta(days=7))
        self.assertTrue(next_report['failed'])
        self.assertEqual(data['countries'], next_report['countries'])
        self.assertEqual(data['retrieved'], next_report['retrieved'])

    def test_reject_mismatch_duplicates_future_and_invalid_counts(self):
        for failure in ['mismatch','duplicate','future','negative','boolean']:
            payload = self.fixture()
            items = payload['data']['deployments'][0]['deployment']
            if failure=='mismatch':
                items.pop()
            elif failure=='duplicate':
                items.append(items[0])
            elif failure=='future':
                items[0]['date']='2099-01-01'
            else:
                items[0]['statuses']['connected']= -1 if failure=='negative' else True
            with self.assertRaises(ValueError):
                parse(json.dumps(payload),self.now.date())

    def test_archive_coverage(self):
        data=json.loads(Path('public/probes.json').read_text())
        self.assertEqual(data['source'],SOURCE)
        for key in CODES:
            self.assertGreaterEqual(len(data['countries'][key]),4215)
            self.assertEqual(data['countries'][key].keys(),data['countries']['cc_nl'].keys())
