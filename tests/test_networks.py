from tools.networks import folding, gimps, daily
import unittest
import json


class Networks(unittest.TestCase):
    os = [["OS","AMD GPUs","NVidia GPUs","CPUs","CPU cores","TFLOPS","x86 TFLOPS"],
          ["Linux",1,2,3,4,5,6], ["Win64",0,2,1,2,3,4]]
    report = """PrimeNet Activity Summary 2026-01-02 10:00 UTC
    Recently Active and Work Done Resource 24 hours 7 days 30 days
    user IDs 1 2 3 computers 4 5 6 work units 7 8 9"""

    def test_device_counts(self):
        self.assertEqual(folding(json.dumps(self.os))["nvidia"],4)
        for rows in [self.os[:1],self.os+[self.os[1]],self.os+[["Mac",-2,0,0,0,1,1]]]:
            with self.assertRaises(ValueError):
                folding(json.dumps(rows))

    def test_window(self):
        self.assertEqual(gimps(self.report)["work"],8)
        for html in ("",self.report.replace("1 2 3","3 2 1")):
            with self.assertRaises(ValueError):
                gimps(html)

    def test_isolation_and_daily_limit(self):
        now=lambda:"2026-01-02T10:30:00+00:00"
        data=daily([],lambda url:self.report,now)
        self.assertIn("error",data["folding"])
        self.assertEqual(data["gimps"]["computers"],5)
        self.assertEqual(daily([dict(networks=data)],None,now),{})

    def test_new_day_after_failure(self):
        yesterday = {"time": "2026-01-01T23:00:00+00:00", "error": "No valid response"}
        history = [{"networks": {"folding": yesterday, "gimps": yesterday}}]
        reports = daily(history, lambda url: self.report if "mersenne" in url else json.dumps(self.os),
                        lambda: "2026-01-02T01:00:00+00:00")
        self.assertEqual(reports["folding"]["cpus"], 4)
        self.assertEqual(reports["gimps"]["accounts"], 2)

    def test_leela(self):
        from tools.networks import leela
        self.assertEqual(leela('<h6>3 users in the last day have played 8 games</h6>'), dict(players=3,games=8))
        with self.assertRaises(ValueError):
            leela('<h6>8 games</h6>')

    def test_daily_graph(self):
        from tools.networks import prime_graph
        body=('Compute power (TFLOP/s) New accounts per day '
              '<title>2026-01-01\nTFLOP/s: 1,234</title>'
              '<title>2026-01-01\nUsers: 0\nCPUs: 2</title>')
        self.assertEqual(prime_graph(body)['2026-01-01'],dict(tflops=1234,newUsers=0))
        for invalid in (body+body,body.split('Users')[0],body.replace('Users: 0','Users: -1')):
            with self.assertRaises(ValueError):
                prime_graph(invalid)

    def test_katago(self):
        from tools.networks import katago
        body='This run is named kata1. In the last 24h, 1 distinct users have uploaded 1,000 rows of training data, 20 new training games, and 4 new rating games.'
        self.assertEqual(katago(body),dict(rows=1000,uploaders=1,trainingGames=20,ratingGames=4))
        for s in ('',body.replace('1,000','1,00'),body.replace('24h','week')):
            with self.assertRaises(ValueError):
                katago(s)

    def test_openbench(self):
        from tools.networks import openbench
        body='OpenBench Testing Framework Active : 2 Machines / 8 Threads / 1.32 MNPS'
        self.assertEqual(openbench(body),dict(machines=2,threads=8,mnps=1.32))
        for s in ('',body.replace('2 Machines','10 Machines'),body.replace('MNPS','NPS')):
            with self.assertRaises(ValueError):
                openbench(s)

    def test_sheepit_dashboard(self):
        from tools.networks import sheepit
        body = {
            "frames_remaining": {"value": 12},
            "active_projects": {"value": 2},
            "connected_clients": {"value": 10},
            "processing_frames": {"value": 8},
            "total_frames_rendered": 100,
            "total_projects": 3,
            "frames_per_hour": 2.5,
        }
        self.assertEqual(sheepit(json.dumps(body)), dict(
            remainingFrames=12, activeProjects=2, clients=10, processingFrames=8,
            totalFrames=100, totalProjects=3, framesPerHour=2.5))
        for bad in [-1, True, "100", 1.5]:
            with self.assertRaises(ValueError):
                sheepit(json.dumps(dict(body, total_frames_rendered=bad)))
        with self.assertRaises(ValueError):
            sheepit(json.dumps(dict(body, frames_per_hour=float("inf"))))

    def test_folding_platform_counts_and_legacy_upgrade(self):
        rows = [self.os[0], ["Win64", 2, 1, 10, 20, 0, 0],
                ["Windows", 0, 1, 4, 8, 0, 0], ["macOSX", 0, 0, 3, 6, 0, 0],
                ["Linux", 1, 2, 5, 10, 0, 0], ["Other", 0, 0, 1, 2, 0, 0]]
        body=json.dumps(rows)
        data=folding(body)
        self.assertEqual(data["windowsCpus"],14)
        self.assertEqual(data["macCores"],6)
        self.assertEqual(data["linuxCpus"],5)
        self.assertEqual(data["otherCpus"],1)
        self.assertEqual(data["cpus"],23)
        self.assertNotIn("macCpus",folding(json.dumps(self.os)))
        now=lambda:"2027-01-01T01:00:00+00:00"
        old={"networks":{"folding":{"time":now(),"cpus":20}}}
        reports=daily([old], lambda url:body if "foldingathome" in url else "",now)
        self.assertEqual(reports["folding"]["macCpus"],3)
        self.assertEqual(reports["folding1"]["url"],"https://api.foldingathome.org/os?days=1")
        self.assertEqual(reports["folding50"]["url"],"https://api.foldingathome.org/os?days=50")
        self.assertEqual(daily([dict(networks=reports)],None,now),{})
