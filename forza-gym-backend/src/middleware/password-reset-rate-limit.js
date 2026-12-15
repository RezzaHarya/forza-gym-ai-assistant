const rateLimit = require("express-rate-limit");

const response = {
  status: "error",
  message: "Terlalu banyak percobaan pemulihan akun. Coba lagi beberapa menit.",
  code: "PASSWORD_RESET_RATE_LIMIT",
};

const createLimiter = (limit) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: response,
});

module.exports = {
  request: createLimiter(5),
  complete: createLimiter(10),
};
