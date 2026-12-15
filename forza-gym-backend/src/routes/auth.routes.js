const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const requireAdmin = require("../middleware/auth");
const {
  validateLogin,
  validateRegister,
  validatePasswordResetRequest,
  validatePasswordResetComplete,
} = require("../schemas/auth.schema");
const loginRateLimit = require("../middleware/login-rate-limit");
const registerRateLimit = require("../middleware/register-rate-limit");
const passwordResetRateLimit = require("../middleware/password-reset-rate-limit");

router.post("/login", loginRateLimit, validateLogin, authController.login);
router.get("/google", authController.startGoogleLogin);
router.get("/google/callback", authController.completeGoogleLogin);
router.get("/csrf", authController.csrfToken);
router.post("/register", registerRateLimit, validateRegister, authController.register);
router.post(
  "/password-reset/request",
  passwordResetRateLimit.request,
  validatePasswordResetRequest,
  authController.requestPasswordReset,
);
router.post(
  "/password-reset/complete",
  passwordResetRateLimit.complete,
  validatePasswordResetComplete,
  authController.completePasswordReset,
);
router.get("/me", requireAdmin, authController.me);
router.post("/logout", authController.logout);

module.exports = router;
