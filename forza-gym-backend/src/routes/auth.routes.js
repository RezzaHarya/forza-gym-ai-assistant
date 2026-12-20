const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const requireAdmin = require("../middleware/auth");
const {
  validateLogin,
  validateRegister,
} = require("../schemas/auth.schema");
const loginRateLimit = require("../middleware/login-rate-limit");
const registerRateLimit = require("../middleware/register-rate-limit");

router.post("/login", loginRateLimit, validateLogin, authController.login);
router.get("/google", authController.startGoogleLogin);
router.get("/google/callback", authController.completeGoogleLogin);
router.get("/csrf", authController.csrfToken);
router.post("/register", registerRateLimit, validateRegister, authController.register);
router.get("/me", requireAdmin, authController.me);
router.post("/logout", authController.logout);

module.exports = router;
