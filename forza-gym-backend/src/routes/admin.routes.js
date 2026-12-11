const express = require("express");
const router = express.Router();
const requireAdmin = require("../middleware/auth");
const controller = require("../controllers/admin.controller");
const { validateCreateAdmin, validateUpdateAdmin, validateAdminId } = require("../schemas/admin.schema");

// Semua endpoint di router ini privat dan memerlukan sesi admin.
router.use(requireAdmin);
router.get("/", controller.list);
router.post("/", validateCreateAdmin, controller.create);
router.patch("/:id", validateAdminId, validateUpdateAdmin, controller.update);
router.delete("/:id", validateAdminId, controller.remove);
module.exports = router;
