const Joi = require("joi");

const username = Joi.string().trim().min(3).max(40).pattern(/^[A-Za-z0-9_.-]+$/);
const email = Joi.string().trim().email().max(120).allow(null, "");
const password = Joi.string().min(10).max(72).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/);

const createAdminSchema = Joi.object({
  username: username.required(),
  email: email.optional(),
  password: password.required(),
}).unknown(false);

const updateAdminSchema = Joi.object({
  username: username.optional(),
  email: email.optional(),
  password: password.optional(),
}).min(1).unknown(false);

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true });
    if (error) return res.status(400).json({ status: "error", message: "Data admin tidak valid.", details: error.details.map((item) => item.message) });
    req.body = value;
    next();
  };
}

function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ status: "error", message: "ID admin tidak valid." });
  req.params.id = id;
  next();
}

module.exports = { validateCreateAdmin: validate(createAdminSchema), validateUpdateAdmin: validate(updateAdminSchema), validateAdminId: validateId };
