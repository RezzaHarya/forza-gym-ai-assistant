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
        self.assertEqual(res.json()["status"], "ok")

        self.assertEqual(self.client.get("/docs").status_code, 200)
        self.assertEqual(self.client.get("/openapi.json").status_code, 200)

    def test_predict_hari_kaki(self):
        res = self.client.post(
            "/api/v1/predict-muscle",
            json={"query": "Saya member baru, mau hari kaki"},
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()["data"]
        self.assertEqual(data["muscle_group"], "legs")
        self.assertEqual(data["muscle_group_label"], "Kaki")

    def test_recommend_only_available_equipment(self):
        res = self.client.post(
            "/api/v1/recommend-workout",
            json={
                "query": "Saya mau leg day untuk pemula",
                "available_equipment": [
                    {"id": "1", "name": "Leg Press Machine", "status": "available"},
                    {"id": "2", "name": "Dumbbell", "status": "maintenance"},
                ],
                "max_exercises": 4,
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()["data"]
        self.assertEqual(len(data["exercises"]), 1)
        self.assertEqual(data["exercises"][0]["equipment"], "Leg Press Machine")
        self.assertIn("Personal Trainer (PT)", data["disclaimer"])
        self.assertTrue(data["generated_at"])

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
                "available_equipment": [{"name": "Treadmill", "status": "available"}],
            },
        )
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.json()["error"]["code"], "NO_MATCHING_EQUIPMENT")


if __name__ == "__main__":
    unittest.main()
