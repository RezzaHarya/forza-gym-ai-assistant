const DEFAULT_ERROR_MESSAGES = {
  401: "Autentikasi ke layanan AI gagal.",
  404: "Tidak ada alat tersedia yang cocok dengan permintaan.",
  422: "Permintaan tidak dapat diproses oleh layanan AI.",
  429: "Kuota layanan AI sedang habis. Coba lagi nanti.",
  502: "Layanan AI gagal menghubungi model.",
  504: "Layanan AI melewati batas waktu.",
};
const { addRequestContext } = require("./request-context.service");

function upstreamError(status, code, message, details = null) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  error.expose = true;
  return error;
}

async function requestRecommendation(query, availableEquipment, maxExercises = 4) {
  const url = process.env.GEN_AI_SERVICE_URL;
  if (!url) {
    throw upstreamError(
      503,
      "AI_SERVICE_UNAVAILABLE",
      "URL layanan AI belum dikonfigurasi.",
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  // The key is optional. If enabled on the AI service, configure the same
  // secret in the backend environment; never expose it to the frontend.
  if (process.env.GEN_AI_API_KEY) {
    headers["X-API-Key"] = process.env.GEN_AI_API_KEY;
  }

  try {
    const requestContext = addRequestContext(query);
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        // Keep the member's text within the AI API's 300-character contract.
        // Dataset examples travel separately so they cannot invalidate or alter classification.
        query,
        ...(requestContext ? { request_context: requestContext } : {}),
        available_equipment: availableEquipment,
        max_exercises: maxExercises,
      }),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const apiError = payload?.error ?? {};
      const status = response.status;
      throw upstreamError(
        status,
        apiError.code ?? payload?.code ?? `AI_HTTP_${status}`,
        apiError.message ?? DEFAULT_ERROR_MESSAGES[status] ??
          "Layanan AI gagal memproses permintaan.",
        apiError.details ?? payload?.detail ?? null,
      );
    }

    if (!payload || typeof payload !== "object") {
      throw upstreamError(
        502,
        "AI_INVALID_RESPONSE",
        "Layanan AI mengembalikan response yang bukan JSON valid.",
      );
    }

    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      throw upstreamError(
        504,
        "AI_SERVICE_TIMEOUT",
        "Layanan AI melewati batas waktu 30 detik.",
      );
    }

    if (error.status) throw error;

    throw upstreamError(
      502,
      "AI_UPSTREAM_ERROR",
      "Backend tidak dapat terhubung ke layanan AI.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { requestRecommendation };
