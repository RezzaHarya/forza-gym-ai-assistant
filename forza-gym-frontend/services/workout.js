import { api } from "@/lib/api";

export async function recommendWorkout(prompt) {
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
