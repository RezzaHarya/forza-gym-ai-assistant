import { api, MOCK_MODE, wait } from "@/lib/api";
import { sampleWorkout } from "@/mocks/workout";

export async function recommendWorkout(prompt) {
  if (!MOCK_MODE) {
    const { data } = await api.post("/api/v1/workouts/recommend", { prompt });
    const result = data.data;
    return {
      ...result,
      title: result.title || result.muscle_group_label || "Rekomendasi latihan",
      level: result.level || "Sesuai permintaan",
      exercise_count: result.exercise_count ?? result.exercises?.length ?? 0,
      in_scope: result.in_scope ?? true,
    };
  }
  await wait(900);
  if (/presiden|politik|cuaca|resep/i.test(prompt)) {
    return {
      recommendation_status: "out_of_scope",
      in_scope: false,
      message:
        "Yuk, kembali fokus ke latihan. Saya hanya membantu saran latihan umum.",
      suggested_prompt: "leg day untuk pemula",
    };
  }
  if (/simulate-503/i.test(prompt)) {
    const error = new Error("AI_UNAVAILABLE");
    error.code = "AI_UNAVAILABLE";
    throw error;
  }
  if (/simulate-429/i.test(prompt)) {
    const error = new Error("RATE_LIMIT_EXCEEDED");
    error.response = { status: 429 };
    throw error;
  }
  return sampleWorkout;
}
