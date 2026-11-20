import unittest

from app.preprocessing import preprocess_text


class TestPreprocessing(unittest.TestCase):
    def test_hari_kaki_maps_to_leg_day(self):
        res = preprocess_text("Halo, saya mau HARI KAKI dong!!")
        self.assertIn("leg day", res.cleaned_query)
        self.assertEqual(res.tokens, ["leg", "day"])

    def test_strip_url_and_symbols(self):
        res = preprocess_text("Latihan dada (chest) cek https://example.com sekarang!")
        self.assertNotIn("https", res.cleaned_query)
        self.assertIn("chest", res.tokens)

    def test_slang_normalization(self):
        res = preprocess_text("Pengen latian sayap dan bisep utk pemula bgt")
        self.assertIn("punggung", res.tokens)
        self.assertIn("bicep", res.tokens)
        self.assertIn("pemula", res.tokens)

    def test_keep_medical_terms(self):
        res = preprocess_text("Saya punya cedera lutut ACL, boleh squat?")
        self.assertIn("cedera", res.tokens)
        self.assertIn("acl", res.tokens)


if __name__ == "__main__":
    unittest.main()
