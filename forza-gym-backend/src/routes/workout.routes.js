const express=require("express");const rateLimit=require("express-rate-limit");const {validateWorkout}=require("../schemas/workout.schema");const controller=require("../controllers/workout.controller");const router=express.Router();
const aiLimit=rateLimit({windowMs:60*1000,limit:10,standardHeaders:"draft-8",legacyHeaders:false,message:{status:"error",code:"RATE_LIMIT_EXCEEDED",message:"Batas permintaan latihan tercapai. Coba lagi sebentar."}});
router.post("/recommend",aiLimit,validateWorkout,controller.recommend);module.exports=router;
