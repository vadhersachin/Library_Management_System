import {Router} from 'express';
import Loan from '../models/Loan.js';
import Book from '../models/Book.js';
import Member from '../models/Member.js';
import {adminOnly} from '../middleware/auth.js';
import {calcFine,finePerDay} from '../utils/library.js';
import {notifyAdmins,notifyMember} from '../utils/notify.js';
const r=Router();
const populate=q=>q.populate('book','title author category coverImage').populate('member','name studentId email');
const withLive=l=>{const o=l.toObject();o.accruedFine=l.status==='issued'&&new Date(l.dueDate)<new Date()?calcFine(l.dueDate):0;return o};
const loanDays=()=>Number(process.env.LOAN_DAYS)||14;
const futureDay=d=>d&&new Date(d)>new Date(new Date().toDateString());

r.get('/my',async(q,s)=>{try{const m=await Member.findOne({user:q.user.id});if(!m)return s.json([]);s.json((await populate(Loan.find({member:m._id})).sort({createdAt:-1})).map(withLive))}catch(e){s.status(500).json({message:e.message})}});

r.post('/request',async(q,s)=>{
 try{
  const {bookId,dueDate}=q.body;
  const m=await Member.findOne({user:q.user.id});
  if(!m||m.status!=='active')return s.status(400).json({message:'Student profile is not active. Contact the administrator.'});
  const b=await Book.findById(bookId);
  if(!b)return s.status(404).json({message:'Book not found'});
  if(b.availableCopies<1)return s.status(400).json({message:'No copies currently available'});
  if(!futureDay(dueDate))return s.status(400).json({message:'Choose a future due date'});
  if(await Loan.exists({book:bookId,member:m._id,status:{$in:['requested','issued']}}))return s.status(409).json({message:'You already have an active request or issue for this book'});
  const loan=await Loan.create({book:bookId,member:m._id,dueDate:new Date(dueDate),status:'requested'});
  await notifyAdmins({title:'New book request',message:`${m.name} requested "${b.title}".`,type:'info',link:'/loans'});
  s.status(201).json(loan);
 }catch(e){s.status(400).json({message:e.message})}
});

r.get('/',adminOnly,async(q,s)=>{try{s.json((await populate(Loan.find()).sort({createdAt:-1})).map(withLive))}catch(e){s.status(500).json({message:e.message})}});

r.post('/',adminOnly,async(q,s)=>{
 try{
  const {bookId,memberId,dueDate}=q.body,b=await Book.findById(bookId),m=await Member.findById(memberId);
  if(!b)return s.status(404).json({message:'Book not found'});
  if(!m||m.status!=='active')return s.status(400).json({message:'Choose active member'});
  if(b.availableCopies<1)return s.status(400).json({message:'No copies available'});
  if(!futureDay(dueDate))return s.status(400).json({message:'Due date must be in future'});
  b.availableCopies--;await b.save();
  const loan=await Loan.create({book:bookId,member:memberId,dueDate:new Date(dueDate),issuedAt:new Date(),status:'issued'});
  await notifyMember(m._id,{title:'Book issued',message:`"${b.title}" was issued to you. Due on ${new Date(dueDate).toLocaleDateString()}.`,type:'success',link:'/my-books'});
  s.status(201).json(loan);
 }catch(e){s.status(400).json({message:e.message})}
});

r.patch('/:id/approve',adminOnly,async(q,s)=>{
 try{
  const l=await Loan.findById(q.params.id);
  if(!l||l.status!=='requested')return s.status(400).json({message:'Request is not pending'});
  const b=await Book.findById(l.book);
  if(!b||b.availableCopies<1)return s.status(400).json({message:'No copies available'});
  b.availableCopies--;await b.save();
  // Due date is counted from the day the book is actually issued, not from the day it was requested.
  const now=new Date();
  l.status='issued';l.issuedAt=now;
  l.dueDate=futureDay(q.body?.dueDate)?new Date(q.body.dueDate):new Date(now.getTime()+loanDays()*86400000);
  await l.save();
  await notifyMember(l.member,{title:'Request approved',message:`"${b.title}" is issued to you. Due on ${new Date(l.dueDate).toLocaleDateString()}.`,type:'success',link:'/my-books'});
  s.json(l);
 }catch(e){s.status(500).json({message:e.message})}
});

r.patch('/:id/reject',adminOnly,async(q,s)=>{
 try{
  const l=await Loan.findById(q.params.id).populate('book','title');
  if(!l||l.status!=='requested')return s.status(400).json({message:'Request is not pending'});
  l.status='rejected';await l.save();
  await notifyMember(l.member,{title:'Request rejected',message:`Your request for "${l.book?.title}" was not approved.`,type:'danger',link:'/my-books'});
  s.json(l);
 }catch(e){s.status(500).json({message:e.message})}
});

r.patch('/:id/return',adminOnly,async(q,s)=>{
 try{
  const l=await Loan.findById(q.params.id).populate('book','title');
  if(!l||l.status!=='issued')return s.status(400).json({message:'Loan is not active'});
  l.fine=calcFine(l.dueDate);l.status='returned';l.returnedAt=new Date();await l.save();
  await Book.findByIdAndUpdate(l.book._id,{$inc:{availableCopies:1}});
  await notifyMember(l.member,l.fine>0
   ?{title:'Book returned with fine',message:`"${l.book.title}" was returned late. Fine: ₹${l.fine} (₹${finePerDay()}/day).`,type:'danger',link:'/fines'}
   :{title:'Book returned',message:`"${l.book.title}" was returned. Thank you!`,type:'success',link:'/my-books'});
  s.json(l);
 }catch(e){s.status(500).json({message:e.message})}
});
export default r;
