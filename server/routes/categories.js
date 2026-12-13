import {Router} from 'express';
import Category from '../models/Category.js';
import Book from '../models/Book.js';
import {adminOnly} from '../middleware/auth.js';
import {escapeRegex} from '../utils/library.js';
const r=Router();
const clean=b=>({name:String(b.name||'').trim(),description:String(b.description||'').trim(),color:/^#[0-9a-fA-F]{6}$/.test(b.color||'')?b.color:'#5268df'});
const dup=(name,exceptId)=>Category.findOne({name:new RegExp(`^${escapeRegex(name)}$`,'i'),...(exceptId?{_id:{$ne:exceptId}}:{})});

// Everyone signed in can read categories (needed for the student book filter).
r.get('/',async(q,s)=>{
 try{
  const [cats,counts]=await Promise.all([Category.find().sort({name:1}).lean(),Book.aggregate([{$group:{_id:'$category',n:{$sum:1}}}])]);
  const map=new Map(counts.map(c=>[String(c._id||'').toLowerCase(),c.n]));
  s.json(cats.map(c=>({...c,bookCount:map.get(c.name.toLowerCase())||0})));
 }catch(e){s.status(500).json({message:e.message})}
});
r.post('/',adminOnly,async(q,s)=>{
 try{
  const d=clean(q.body);
  if(!d.name)return s.status(400).json({message:'Category name is required'});
  if(await dup(d.name))return s.status(409).json({message:'Category already exists'});
  s.status(201).json(await Category.create(d));
 }catch(e){s.status(400).json({message:e.message})}
});
r.put('/:id',adminOnly,async(q,s)=>{
 try{
  const c=await Category.findById(q.params.id);
  if(!c)return s.status(404).json({message:'Category not found'});
  const d=clean(q.body);
  if(!d.name)return s.status(400).json({message:'Category name is required'});
  if(await dup(d.name,c._id))return s.status(409).json({message:'Category already exists'});
  const old=c.name;
  Object.assign(c,d);await c.save();
  // Books store the category name, so keep them in sync on rename.
  if(old!==d.name)await Book.updateMany({category:old},{category:d.name});
  s.json(c);
 }catch(e){s.status(400).json({message:e.message})}
});
r.delete('/:id',adminOnly,async(q,s)=>{
 try{
  const c=await Category.findById(q.params.id);
  if(!c)return s.status(404).json({message:'Category not found'});
  const n=await Book.countDocuments({category:c.name});
  if(n>0)return s.status(400).json({message:`${n} book(s) use this category. Move them to another category first.`});
  if(c.name.toLowerCase()==='general')return s.status(400).json({message:'The default "General" category cannot be deleted'});
  await c.deleteOne();s.json({message:'Deleted'});
 }catch(e){s.status(500).json({message:e.message})}
});
export default r;
