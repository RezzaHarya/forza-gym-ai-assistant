const service=require("../services/workout.service");
async function recommend(req,res,next){try{const data=await service.recommend(req.body.prompt);res.json({status:"success",data});}catch(error){next(error);}}
module.exports={recommend};
