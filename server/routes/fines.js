import {Router} from 'express';
import Loan from '../models/Loan.js';
import Member from '../models/Member.js';
import {adminOnly} from '../middleware/auth.js';
import {calcFine,finePerDay} from '../utils/library.js';
import {notifyMember} from '../utils/notify.js';
const r=Router();
const DAY=86400000;
const statusOf=l=>l.status==='issued'?'accruing':l.fineWaived?'waived':l.finePaid?'paid':'pending';
const shape=l=>{
 const amount=l.status==='issued'?calcFine(l.dueDate):l.fine;
 const end=l.returnedAt||new Date();
 return {_id:l._id,book:l.book,member:l.member,dueDate:l.dueDate,returnedAt:l.returnedAt,daysLate:Math.max(0,Math.ceil((end-new Date(l.dueDate))/DAY)),amount,status:statusOf(l),paidAt:l.finePaidAt,note:l.fineNote};
};
const pop=q=>q.populate('book','title coverImage').populate('member','name studentId');
// loans that have (or are accruing) a fine
async function fineLoans(extra={}){
 const loans=await pop(Loan.find({$or:[{status:'returned',fine:{$gt:0}},{status:'issued',dueDate:{$lt:new Date()}}],...extra}).sort({updatedAt:-1}));
 return loans.map(shape).filter(x=>x.amount>0);
}
const totals=items=>items.reduce((a,x)=>{a[x.status]=(a[x.status]||0)+x.amount;return a},{pending:0,paid:0,waived:0,accruing:0});

r.get('/my',async(q,s)=>{
 try{
  const m=await Member.findOne({user:q.user.id});
  if(!m)return s.json({rate:finePerDay(),totals:totals([]),items:[]});
  const items=await fineLoans({member:m._id});
  s.json({rate:finePerDay(),totals:totals(items),items});
 }catch(e){s.status(500).json({message:e.message})}
});
r.get('/',adminOnly,async(q,s)=>{
 try{
  const all=await fineLoans();
  const f=q.query.status;
  s.json({rate:finePerDay(),totals:totals(all),items:f&&f!=='all'?all.filter(x=>x.status===f):all});
 }catch(e){s.status(500).json({message:e.message})}
});
async function settle(q,s,kind){
 try{
  const l=await Loan.findById(q.params.id).populate('book','title');
  if(!l||l.status!=='returned'||!(l.fine>0))return s.status(400).json({message:'No returned loan with a fine found. Fines can be settled after the book is returned.'});
  if(l.finePaid||l.fineWaived)return s.status(400).json({message:'This fine is already settled'});
  const note=String(q.body?.note||'').slice(0,200);
  if(kind==='pay'){l.finePaid=true;l.finePaidAt=new Date()}else l.fineWaived=true;
  l.fineNote=note;await l.save();
  await notifyMember(l.member,kind==='pay'
   ?{title:'Fine payment received',message:`₹${l.fine} received for "${l.book?.title}". Thank you!`,type:'success',link:'/fines'}
   :{title:'Fine waived',message:`Your fine of ₹${l.fine} for "${l.book?.title}" was waived.`,type:'success',link:'/fines'});
  s.json(shape(await pop(Loan.findById(l._id))));
 }catch(e){s.status(500).json({message:e.message})}
}
r.patch('/:id/pay',adminOnly,(q,s)=>settle(q,s,'pay'));
r.patch('/:id/waive',adminOnly,(q,s)=>settle(q,s,'waive'));
export default r;
