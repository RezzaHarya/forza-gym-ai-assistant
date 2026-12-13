const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const requireAdmin = require("../middleware/auth");
const { validateLogin, validateRegister, validateUpdateUsername } = require("../schemas/auth.schema");
const loginRateLimit = require("../middleware/login-rate-limit");
const registerRateLimit = require("../middleware/register-rate-limit");

router.post("/login", loginRateLimit, validateLogin, authController.login);
router.get("/csrf", authController.csrfToken);
router.post("/register", registerRateLimit, validateRegister, authController.register);
router.get("/me", requireAdmin, authController.me);
router.patch("/me", requireAdmin, validateUpdateUsername, authController.updateMe);
router.post("/logout", authController.logout);

module.exports = router;