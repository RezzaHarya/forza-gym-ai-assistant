const Joi = require("joi");
const workoutSchema = Joi.object({ prompt: Joi.string().trim().min(1).max(500).required() }).unknown(false);
function validateWorkout(req,res,next){ const {error,value}=workoutSchema.validate(req.body,{abortEarly:false,convert:true}); if(error) return res.status(400).json({status:"error",message:"Prompt tidak valid.",details:error.details.map(x=>x.message)}); req.body=value; next(); }
module.exports={validateWorkout};
