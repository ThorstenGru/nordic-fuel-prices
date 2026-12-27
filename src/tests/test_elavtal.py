"""Offline checks for src/elavtal.py: selection, sum check, discount, area."""
import unittest

import elavtal


def row(name, price, **kw):
    return {"AvtalTypId": 2, "Privatkund": True, "AvtalGeografiskBegransning": False, "ElLeverantorTillsynAktiv": False, "ElLeverantorNamn": name, "AvtalJamforPris": price, **kw}


def detail(**j):
    return {"ElLeverantor": {"ElLeverantorNamn": "A "}, "Benamning": "X", "AvtalsId": 1, "GiltigtForElomrade": "4", "Leveransvillkor": {"Uppsagningstid": 1, "UppsagningstidEnhet": "M"}, "JamforKostnader": j}


class Elavtal(unittest.TestCase):
    def test_candidates(self):
        rows = [row("A", 170), row("A", 168), row("B", 150, Privatkund=False), row("C", 140, AvtalGeografiskBegransning=True), row("D", 130, ElLeverantorTillsynAktiv=True), row("E", 160)]
        self.assertEqual([(a["ElLeverantorNamn"], a["AvtalJamforPris"]) for a in elavtal.candidates(rows, 2)], [("E", 160), ("A", 168)])

    def test_offer_must_add_up(self):   # Trelleborgs Energi, fixed 1 year, 2026-12-27
        o = elavtal.offer(detail(FastElpris=133.79, ArskostnadKrAr=300.0, TotaltExMoms=136.0977), 242, "SE4")
        self.assertEqual((o["s"], o["fix"], o["fee"], o["notice"]), ("A", 133.79, 300.0, "1 månad"))
        self.assertIsNone(elavtal.offer(detail(FastElpris=133.79, ArskostnadKrAr=300.0, TotaltExMoms=120.0), 242, "SE4"))

    def test_discount_is_already_per_year(self):   # Skellefteå Kraft monthly, 2026-12-27: 6 öre and 39.20 kr a month for 6 months
        d = detail(Spotpris=264.01, PaslagRorligt=15.46, ArskostnadKrAr=470.4, RabattOrekWh=4.80923, RabattAntalManader=6, TotaltExMoms=278.27923)
        self.assertEqual(elavtal.offer(d, 1, "SE4")["disc"], 4.809)
        self.assertIsNone(elavtal.offer(d, 1, "SE3"))


if __name__ == "__main__":
    unittest.main()
