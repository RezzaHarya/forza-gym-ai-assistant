const Joi = require("joi");

// Express keeps its current frontend-facing field (`prompt`) and translates
// it to GenAI's `query` field in workout.service.js.
const workoutSchema = Joi.object({
  prompt: Joi.string().trim().min(2).max(300).required(),
}).unknown(false);

function validateWorkout(req, res, next) {
  const { error, value } = workoutSchema.validate(req.body, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    return res.status(400).json({
      status: "error",
      error: {
        code: "INVALID_REQUEST",
        message: "Prompt wajib berisi 2 sampai 300 karakter.",
        details: error.details.map((item) => item.message),
      },
    });
  }

  req.body = value;
  return next();
}

module.exports = { validateWorkout };
