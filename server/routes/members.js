import {Router} from 'express';
import Member from '../models/Member.js';
import Loan from '../models/Loan.js';
const r=Router();
r.get('/',async(q,s)=>{const x=q.query.q||'';s.json(await Member.find(x?{$or:['name','studentId','email','phone','department'].map(k=>({[k]:{$regex:x,$options:'i'}}))}:{}).sort({createdAt:-1}))});
r.post('/',async(q,s)=>{try{const {name,email,phone,studentId,department}=q.body;if(!/^[0-9]{10}$/.test(String(phone||'')))return s.status(400).json({message:'Phone number must be exactly 10 digits'});if(!name||!email||!studentId)return s.status(400).json({message:'Fill required fields'});s.status(201).json(await Member.create({name,email,phone,studentId,department}))}catch(e){s.status(400).json({message:e.code===11000?'Email or Student ID already exists':e.message})}});
r.put('/:id',async(q,s)=>{try{if(!/^[0-9]{10}$/.test(String(q.body.phone||'')))return s.status(400).json({message:'Phone number must be exactly 10 digits'});const m=await Member.findByIdAndUpdate(q.params.id,q.body,{new:true,runValidators:true});if(!m)return s.status(404).json({message:'Member not found'});s.json(m)}catch(e){s.status(400).json({message:e.code===11000?'Email or Student ID already exists':e.message})}});
r.delete('/:id',async(q,s)=>{if(await Loan.exists({member:q.params.id,status:{$in:['issued','requested']}}))return s.status(400).json({message:'Member has an active issue or request'});await Member.findByIdAndDelete(q.params.id);s.json({message:'Deleted'})});
export default r;
