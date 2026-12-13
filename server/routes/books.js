import {Router} from 'express';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import {fileURLToPath} from 'url';
import Book from '../models/Book.js';
import Loan from '../models/Loan.js';
import Category from '../models/Category.js';
import {adminOnly} from '../middleware/auth.js';
import {escapeRegex} from '../utils/library.js';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
export const COVER_DIR=path.join(__dirname,'..','uploads','covers');
fs.mkdirSync(COVER_DIR,{recursive:true});

const EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','image/gif':'.gif'};
const upload=multer({
  storage:multer.diskStorage({
    destination:COVER_DIR,
    filename:(q,f,cb)=>cb(null,crypto.randomBytes(16).toString('hex')+(EXT[f.mimetype]||''))
  }),
  limits:{fileSize:2*1024*1024,files:1},
  fileFilter:(q,f,cb)=>EXT[f.mimetype]?cb(null,true):cb(new Error('Cover must be a JPG, PNG, WEBP or GIF image'))
});
// Check the real file signature, not only the client supplied mime type.
function looksLikeImage(file){
  const b=Buffer.alloc(12);const fd=fs.openSync(file,'r');fs.readSync(fd,b,0,12,0);fs.closeSync(fd);
  return (b[0]===0xff&&b[1]===0xd8)||b.slice(0,4).toString('latin1')==='\x89PNG'||b.slice(0,3).toString('latin1')==='GIF'||(b.slice(0,4).toString('latin1')==='RIFF'&&b.slice(8,12).toString('latin1')==='WEBP');
}
const removeFile=rel=>{
  if(!rel||!rel.startsWith('/uploads/covers/'))return;
  const f=path.join(COVER_DIR,path.basename(rel));
  fs.promises.unlink(f).catch(()=>{});
};
const handleUpload=(q,s,next)=>upload.single('cover')(q,s,err=>{
  if(err)return s.status(400).json({message:err.code==='LIMIT_FILE_SIZE'?'Cover image must be 2 MB or smaller':err.message});
  if(q.file&&!looksLikeImage(q.file.path)){removeFile('/uploads/covers/'+q.file.filename);return s.status(400).json({message:'The uploaded file is not a valid image'})}
  next();
});
async function canonicalCategory(name){
  const n=String(name||'General').trim()||'General';
  const c=await Category.findOne({name:new RegExp(`^${escapeRegex(n)}$`,'i')});
  return c?c.name:null;
}

const r=Router();
r.get('/',async(q,s)=>{
 try{
  const x=q.query.q||'',cond=[];
  if(x)cond.push({$or:['title','author','isbn','category'].map(k=>({[k]:{$regex:escapeRegex(x),$options:'i'}}))});
  if(q.query.category)cond.push({category:String(q.query.category)});
  if(q.query.available==='1')cond.push({availableCopies:{$gt:0}});
  const books=await Book.find(cond.length?{$and:cond}:{}).sort({createdAt:-1}).lean();
  s.json(books);
 }catch(e){s.status(500).json({message:e.message})}
});
r.post('/',adminOnly,handleUpload,async(q,s)=>{
 const drop=()=>q.file&&removeFile('/uploads/covers/'+q.file.filename);
 try{
  const {title,author,isbn,totalCopies}=q.body,n=Number(totalCopies);
  if(!title||!author||!Number.isInteger(n)||n<1){drop();return s.status(400).json({message:'Enter title, author and valid copies'})}
  const category=await canonicalCategory(q.body.category);
  if(!category){drop();return s.status(400).json({message:'Choose an existing category (create it under Categories first)'})}
  s.status(201).json(await Book.create({title,author,isbn,category,totalCopies:n,availableCopies:n,coverImage:q.file?'/uploads/covers/'+q.file.filename:''}));
 }catch(e){drop();s.status(400).json({message:e.code===11000?'ISBN already exists':e.message})}
});
r.put('/:id',adminOnly,handleUpload,async(q,s)=>{
 const drop=()=>q.file&&removeFile('/uploads/covers/'+q.file.filename);
 try{
  const b=await Book.findById(q.params.id);
  if(!b){drop();return s.status(404).json({message:'Book not found'})}
  const issued=b.totalCopies-b.availableCopies,n=Number(q.body.totalCopies);
  if(!Number.isInteger(n)||n<issued){drop();return s.status(400).json({message:`Total copies cannot be less than ${issued} issued copies`})}
  let category=b.category;
  if(q.body.category!==undefined&&q.body.category!==b.category){
   category=await canonicalCategory(q.body.category);
   if(!category){drop();return s.status(400).json({message:'Choose an existing category'})}
  }
  const oldCover=b.coverImage;
  Object.assign(b,{title:q.body.title,author:q.body.author,isbn:q.body.isbn,category,totalCopies:n,availableCopies:n-issued});
  if(q.file)b.coverImage='/uploads/covers/'+q.file.filename;
  else if(q.body.removeCover==='true')b.coverImage='';
  await b.save();
  if(oldCover&&oldCover!==b.coverImage)removeFile(oldCover);
  s.json(b);
 }catch(e){drop();s.status(400).json({message:e.message})}
});
r.delete('/:id',adminOnly,async(q,s)=>{
 try{
  if(await Loan.exists({book:q.params.id,status:{$in:['issued','requested']}}))return s.status(400).json({message:'Book has an active issue or request'});
  const b=await Book.findByIdAndDelete(q.params.id);
  if(b){
   removeFile(b.coverImage);
  }
  s.json({message:'Deleted'});
 }catch(e){s.status(500).json({message:e.message})}
});
export default r;
