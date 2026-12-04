import unittest
from fastapi.testclient import TestClient

from app.main import app


class TestForzaGymAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_and_docs(self):
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("model_loaded", body)

        self.assertEqual(self.client.get("/docs").status_code, 200)
        self.assertEqual(self.client.get("/openapi.json").status_code, 200)

    def test_predict_hari_kaki(self):
        res = self.client.post(
            "/api/v1/predict-muscle",
            json={"query": "Saya member baru, mau hari kaki"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()["data"]
        self.assertIn(data["muscle_group"], ("quadriceps", "legs"))
        self.assertIn("Kaki", data["muscle_group_label"])

    def test_recommend_only_available_equipment(self):
        res = self.client.post(
            "/api/v1/recommend-workout",
            json={
                "query": "Saya mau leg day untuk pemula",
                "available_equipment": [
                    {"id": "1", "name": "Leg Press", "status": "available"},
                    {"id": "2", "name": "Dumbbell 5 kg", "status": "maintenance"},
                ],
                "max_exercises": 4,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()["data"]
        self.assertGreaterEqual(len(data["exercises"]), 1)
        for ex in data["exercises"]:
            self.assertEqual(ex["equipment"], "Leg Press")
        self.assertIn("Personal Trainer (PT)", data["disclaimer"])
        self.assertTrue(data["generated_at"])

    def test_recommend_cardio_treadmill(self):
        res = self.client.post(
            "/api/v1/recommend-workout",
            json={
                "query": "latihan kardio ringan 15 menit",
                "available_equipment": [
                    {"id": "13", "name": "Treadmill", "status": "available"},
                ],
                "max_exercises": 2,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()["data"]
        self.assertEqual(data["muscle_group"], "cardio")
        self.assertEqual(data["exercises"][0]["equipment"], "Treadmill")

    def test_reject_empty_query(self):
        res = self.client.post(
            "/api/v1/recommend-workout",
            json={"query": "   ", "available_equipment": []},
        )
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.json()["error"]["code"], "INVALID_REQUEST")

    def test_no_matching_equipment(self):
        res = self.client.post(
            "/api/v1/recommend-workout",
            json={
                "query": "latihan dada",
                "available_equipment": [{"name": "Treadmill", "status": "maintenance"}],
            },
        )
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.json()["error"]["code"], "NO_MATCHING_EQUIPMENT")


if __name__ == "__main__":
    unittest.main()
