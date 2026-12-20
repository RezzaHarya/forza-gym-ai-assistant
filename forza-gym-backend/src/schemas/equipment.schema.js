const Joi = require("joi");

const muscleGroups = ["LEGS", "CHEST", "BACK", "FULL_BODY", "CARDIO", "QUADRICEPS", "LATS", "SHOULDERS", "BICEPS", "TRICEPS"];
const createEquipmentSchema = Joi.object({
  name: Joi.string().trim().replace(/\s+/g, " ").min(1).max(60).required(),
  muscle_group: Joi.string().valid(...muscleGroups).required(),
}).unknown(false);
const updateEquipmentSchema = Joi.object({
  name: Joi.string().trim().replace(/\s+/g, " ").min(1).max(60),
  muscle_group: Joi.string().valid(...muscleGroups),
}).min(1).unknown(false);
const createExerciseReferenceSchema = Joi.object({
  exercise_name: Joi.string().trim().replace(/\s+/g, " ").min(1).max(100).required(),
  muscle_group: Joi.string().valid(...muscleGroups).required(),
  description: Joi.string().trim().min(1).max(1000).required(),
}).unknown(false);

function validate(schema, message = "Data alat tidak valid.") {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, convert: true });
    if (error) return res.status(400).json({ status: "error", message, details: error.details.map((item) => item.message) });
    req.body = value;
    next();
  };
}
function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ status: "error", message: "ID alat tidak valid." });
  req.params.id = id;
  next();
}
module.exports = {
  validateCreateEquipment: validate(createEquipmentSchema),
  validateUpdateEquipment: validate(updateEquipmentSchema),
  validateCreateExerciseReference: validate(createExerciseReferenceSchema, "Data gerakan tidak valid."),
  validateEquipmentId: validateId,
};
