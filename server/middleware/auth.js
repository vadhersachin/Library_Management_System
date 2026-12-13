import jwt from 'jsonwebtoken';
export function protect(req,res,next){
  const token=req.headers.authorization?.split(' ')[1];
  if(!token)return res.status(401).json({message:'Please sign in'});
  try{req.user=jwt.verify(token,process.env.JWT_SECRET);next()}
  catch{return res.status(401).json({message:'Invalid token'})}
}
// Older accounts/tokens created before roles were added are treated as admin for compatibility.
export function adminOnly(req,res,next){
  if((req.user?.role||'admin')!=='admin')return res.status(403).json({message:'Admin access required'});
  next();
}
