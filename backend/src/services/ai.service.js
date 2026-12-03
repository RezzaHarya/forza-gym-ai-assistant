async function requestRecommendation(prompt, equipment) {
  const url=process.env.GEN_AI_SERVICE_URL;
  if(!url){ const e=new Error("Layanan AI belum dikonfigurasi."); e.status=503; e.code="AI_UNAVAILABLE"; throw e; }
  const controller=new AbortController(); const timeout=setTimeout(()=>controller.abort(),15000);
  try { const response=await fetch(url,{method:"POST",headers:{"content-type":"application/json",...(process.env.GEN_AI_API_KEY?{authorization:`Bearer ${process.env.GEN_AI_API_KEY}`}:{})},body:JSON.stringify({prompt,equipment}),signal:controller.signal}); if(!response.ok){const e=new Error("Layanan AI gagal memproses permintaan.");e.status=503;e.code="AI_UNAVAILABLE";throw e;} return await response.json(); } catch(error){if(error.name==="AbortError"){const e=new Error("Layanan AI melewati batas waktu 15 detik.");e.status=503;e.code="AI_TIMEOUT";throw e;}throw error;} finally{clearTimeout(timeout);}
}
module.exports={requestRecommendation};
