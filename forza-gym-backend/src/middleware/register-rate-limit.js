const rateLimit = require("express-rate-limit");

module.exports = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    status: "error",
    code: "REGISTER_RATE_LIMIT",
    message: "Terlalu banyak pendaftaran. Coba lagi nanti.",
  },
});
