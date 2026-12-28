import unittest
from tools.queue_daily import summary


class Daily(unittest.TestCase):
    def test_repeats_errors_and_clock_skew(self):
        def row(hour, value):
            time = f'2026-12-01T{hour:02}:00:00Z'
            if isinstance(value, dict):
                value = dict(time=time, **value)
            return dict(time=time, results={'x':value})
        zero = dict(ready=0, observed='2026-12-01T00:00:00Z')
        rows = [row(0, zero), row(1, zero), row(2, dict(ready=4)), row(3, zero),
                row(4, 'offline'), row(5, dict(ready=9, observed='2026-12-01T05:01:00Z')),
                row(6, dict(ready=-1)), row(7, dict(ready=2))]
        self.assertEqual(summary(rows[::-1])['2026-12-01']['x'],
                         dict(checks=8, failed=1, excluded=3, samples=3, positive=2,
                              low=0, peak=4, last=2))

    def test_no_reading_is_not_zero(self):
        days = summary([dict(time='2026-01-01T00:00:00Z', results={'x':'unreachable'}),
                        dict(time='2026-01-02T00:00:00Z', results={})])
        self.assertEqual(list(days), ['2026-01-01'])
        result = days['2026-01-01']['x']
        self.assertEqual(result['samples'], 0)
        self.assertIsNone(result['last'])
        self.assertIsNone(result['low'])
