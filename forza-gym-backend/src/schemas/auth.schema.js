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

const passwordResetRequestSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(120).required(),
}).unknown(false);

const passwordResetCompleteSchema = Joi.object({
  token: Joi.string().min(1).max(3000).required(),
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

function validatePasswordResetRequest(req, res, next) {
  const { error, value } = passwordResetRequestSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });
  if (error) {
    return res.status(400).json({
      status: "error",
      message: "Masukkan alamat email yang valid.",
      code: "INVALID_RESET_REQUEST",
    });
  }
  req.body = value;
  next();
}

function validatePasswordResetComplete(req, res, next) {
  const { error, value } = passwordResetCompleteSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });
  if (error) {
    return res.status(400).json({
      status: "error",
      message: "Password harus 10–72 karakter dan memuat huruf besar, huruf kecil, angka, serta simbol.",
      code: "INVALID_RESET_PASSWORD",
    });
  }
  req.body = value;
  next();
}

module.exports = {
  loginSchema,
  registerSchema,
  passwordResetRequestSchema,
  passwordResetCompleteSchema,
  validateLogin,
  validateRegister,
  validatePasswordResetRequest,
  validatePasswordResetComplete,
};
