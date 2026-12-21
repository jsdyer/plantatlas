import datetime
import json
import unittest
from scripts.seasons import extract


class SeasonExtract(unittest.TestCase):
    def setUp(self):
        self.days = [{'properties': {
            'STATION_NAME': 'Test', 'CLIMATE_IDENTIFIER': 'TEST123',
            'LOCAL_DATE': (datetime.date(2021,1,1)+datetime.timedelta(days=i)).isoformat(),
            'MIN_TEMPERATURE': 2.5, 'MIN_TEMPERATURE_FLAG': None,
        }} for i in range(400)]

    def load(self):
        data = json.dumps({'features': self.days, 'numberMatched': 400, 'numberReturned': 400,
                           'timeStamp': 'test'}).encode()
        return extract(data, 'TEST123', 'Test station', 2021, 2022)

    def test_preserves_zero_flag_and_missing_values(self):
        self.days[0]['properties'].update(MIN_TEMPERATURE=0, MIN_TEMPERATURE_FLAG='E')
        self.days[1]['properties']['MIN_TEMPERATURE'] = None
        self.days.reverse()
        station = self.load()
        self.assertEqual(station['estimated'], [0])
        self.assertEqual(station['minimum'][:3], [0, None, 2.5])
        self.assertIsNone(station['minimum'][400])

    def test_rejects_duplicate_days_and_incomplete_response(self):
        self.days[1] = self.days[0]
        with self.assertRaises(ValueError):
            self.load()
        self.days.pop()
        with self.assertRaises(ValueError):
            self.load()
