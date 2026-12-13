import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Member from '../models/Member.js';
import {protect} from '../middleware/auth.js';
const r=Router();
const tokenFor=u=>jwt.sign({id:u._id,role:u.role||'admin'},process.env.JWT_SECRET,{expiresIn:'7d'});
const safe=u=>({id:u._id,name:u.name,email:u.email,role:u.role||'admin'});
r.post('/register',async(q,s)=>{
 try{
  const {name,email,password}=q.body;
  if(!name||!email||!password||password.length<6)return s.status(400).json({message:'Enter name, email and password (6+ characters)'});
  if(await User.countDocuments({$or:[{role:'admin'},{role:{$exists:false}}]})>0)return s.status(403).json({message:'Admin account already exists. Sign in with the admin account.'});
  const u=await User.create({name,email:email.toLowerCase(),password:await bcrypt.hash(password,10),role:'admin'});
  s.status(201).json({token:tokenFor(u),user:safe(u)});
 }catch(e){s.status(400).json({message:e.code===11000?'Email already registered':e.message})}
});
r.post('/register-user',async(q,s)=>{
 try{
  const {name,email,password,phone,studentId,department}=q.body;
  if(!name||!email||!password||password.length<6||!studentId)return s.status(400).json({message:'Fill all required fields. Password must be 6+ characters.'});
  if(!/^[0-9]{10}$/.test(String(phone||'')))return s.status(400).json({message:'Phone number must be exactly 10 digits'});
  if(await User.findOne({email:email.toLowerCase()}))return s.status(409).json({message:'Email already registered'});
  const existingMember=await Member.findOne({$or:[{studentId},{email:email.toLowerCase()}]});
  if(existingMember && (existingMember.studentId!==studentId || existingMember.email!==email.toLowerCase() || existingMember.user))
   return s.status(409).json({message:'Email or Student ID already exists in the member directory'});
  const u=await User.create({name,email:email.toLowerCase(),password:await bcrypt.hash(password,10),role:'user'});
  try{
   if(existingMember){existingMember.user=u._id;existingMember.name=name;existingMember.phone=phone;existingMember.department=department||existingMember.department;await existingMember.save()}
   else await Member.create({name,email:email.toLowerCase(),phone,studentId,department:department||'',user:u._id});
  }catch(err){await User.findByIdAndDelete(u._id);throw err}
  s.status(201).json({token:tokenFor(u),user:safe(u)});
 }catch(e){s.status(400).json({message:e.code===11000?'Email or Student ID already exists':e.message})}
});
r.post('/login',async(q,s)=>{
 try{
  const u=await User.findOne({email:(q.body.email||'').toLowerCase()});
  if(!u||!await bcrypt.compare(q.body.password||'',u.password))return s.status(401).json({message:'Invalid email or password'});
  s.json({token:tokenFor(u),user:safe(u)});
 }catch(e){s.status(500).json({message:e.message})}
});
r.get('/me',protect,async(q,s)=>{
 const u=await User.findById(q.user.id).select('-password');
 if(!u)return s.status(404).json({message:'User not found'});
 s.json(safe(u));
});
export default r;
