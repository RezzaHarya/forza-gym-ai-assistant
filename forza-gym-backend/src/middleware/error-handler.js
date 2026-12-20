function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const statusCandidate = Number(error.status ?? error.statusCode);
  const status = Number.isInteger(statusCandidate) &&
    statusCandidate >= 400 && statusCandidate <= 599
    ? statusCandidate
    : 500;

  const malformedJson = error instanceof SyntaxError && "body" in error;
  const code = malformedJson
    ? "INVALID_JSON"
    : status === 500 && !error.expose
      ? "INTERNAL_ERROR"
      : error.code ?? "REQUEST_ERROR";
  const message = malformedJson
    ? "Body request harus berupa JSON yang valid."
    : status === 500 && !error.expose
      ? "Terjadi kesalahan internal pada server."
      : error.message ?? "Permintaan gagal diproses.";

  return res.status(status).json({
    status: "error",
    error: {
      code,
      message,
      details: error.expose ? error.details ?? null : null,
    },
  });
}

module.exports = errorHandler;
