const Joi = require("joi");

const loginSchema = Joi.object({
  identifier: Joi.string().trim().min(1).max(120).required(),
  password: Joi.string().min(1).max(128).required(),
}).unknown(false);

const registerSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(120).required(),
  password: Joi.string()
    .min(10)
    .max(72)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/)
    .required(),
}).unknown(false);

function validateLogin(req, res, next) {
  const { error, value } = loginSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    return res.status(400).json({
      status: "error",
      message: "Data login tidak valid.",
      details: error.details.map((item) => item.message),
    });
  }

  req.body = value;
  next();
}

function validateRegister(req, res, next) {
  const { error, value } = registerSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });
  if (error) {
    return res.status(400).json({
      status: "error",
      message: "Data pendaftaran tidak valid.",
      details: error.details.map((item) => item.message),
    });
  }
  req.body = value;
  next();
}

module.exports = {
  loginSchema,
  registerSchema,
  validateLogin,
  validateRegister,
};
