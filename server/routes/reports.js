import {Router} from 'express';
import Book from '../models/Book.js';
import Member from '../models/Member.js';
import Loan from '../models/Loan.js';
import Category from '../models/Category.js';
import {calcFine,finePerDay} from '../utils/library.js';
const r=Router(); // mounted behind protect + adminOnly

const monthKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const top=(map,n)=>[...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,n);
const fineState=l=>l.fineWaived?'waived':l.finePaid?'paid':'pending';

r.get('/overview',async(q,s)=>{
 try{
  const months=Math.min(12,Math.max(3,Number(q.query.months)||6));
  const now=new Date(),start=new Date(now.getFullYear(),now.getMonth()-months+1,1);
  const [books,members,loans,cats]=await Promise.all([
   Book.find().lean(),Member.find().lean(),
   Loan.find().populate('book','title author category').populate('member','name studentId').lean(),
   Category.find().lean()
  ]);
  const real=loans.filter(l=>l.status==='issued'||l.status==='returned');

  // Monthly trend
  const keys=[];for(let i=0;i<months;i++)keys.push(monthKey(new Date(start.getFullYear(),start.getMonth()+i,1)));
  const issuedBy=Object.fromEntries(keys.map(k=>[k,0])),returnedBy=Object.fromEntries(keys.map(k=>[k,0]));
  for(const l of real){
   const i=monthKey(new Date(l.issuedAt||l.createdAt));if(i in issuedBy)issuedBy[i]++;
   if(l.returnedAt){const k=monthKey(new Date(l.returnedAt));if(k in returnedBy)returnedBy[k]++}
  }
  const monthly=keys.map(k=>({month:k,label:new Date(k+'-01').toLocaleString('en',{month:'short'}),issued:issuedBy[k],returned:returnedBy[k]}));

  // Top books / members / categories
  const bookCount=new Map(),memberCount=new Map(),catLoans=new Map();
  for(const l of real){
   if(l.book){bookCount.set(String(l.book._id),(bookCount.get(String(l.book._id))||0)+1);catLoans.set(l.book.category||'General',(catLoans.get(l.book.category||'General')||0)+1)}
   if(l.member)memberCount.set(String(l.member._id),(memberCount.get(String(l.member._id))||0)+1);
  }
  const bookById=new Map(books.map(b=>[String(b._id),b])),memberById=new Map(members.map(m=>[String(m._id),m]));
  const topBooks=top(bookCount,8).map(([id,n])=>({title:bookById.get(id)?.title||'Deleted book',author:bookById.get(id)?.author||'',count:n}));
  const topMembers=top(memberCount,8).map(([id,n])=>({name:memberById.get(id)?.name||'Deleted member',studentId:memberById.get(id)?.studentId||'',count:n}));
  const names=new Set([...cats.map(c=>c.name),...books.map(b=>b.category||'General')]);
  const colors=Object.fromEntries(cats.map(c=>[c.name,c.color]));
  const categories=[...names].map(name=>({name,color:colors[name]||'#8b97b5',books:books.filter(b=>(b.category||'General')===name).length,loans:catLoans.get(name)||0})).sort((a,b)=>b.loans-a.loans||b.books-a.books);

  // Fines
  const fine={pending:0,collected:0,waived:0,accruing:0};
  for(const l of loans){
   if(l.status==='returned'&&l.fine>0){const st=fineState(l);fine[st==='paid'?'collected':st]+=l.fine}
   if(l.status==='issued'&&new Date(l.dueDate)<now)fine.accruing+=calcFine(l.dueDate);
  }

  const overdue=loans.filter(l=>l.status==='issued'&&new Date(l.dueDate)<now).map(l=>({
   book:l.book?.title,member:l.member?.name,studentId:l.member?.studentId,dueDate:l.dueDate,
   daysLate:Math.ceil((now-new Date(l.dueDate))/86400000),fine:calcFine(l.dueDate)
  })).sort((a,b)=>b.daysLate-a.daysLate);

  const statusBreakdown=['requested','issued','returned','rejected'].map(st=>({status:st,count:loans.filter(l=>l.status===st).length}));
  const totalCopies=books.reduce((a,b)=>a+b.totalCopies,0),availableCopies=books.reduce((a,b)=>a+b.availableCopies,0);
  s.json({
   generatedAt:now,rate:finePerDay(),
   totals:{titles:books.length,copies:totalCopies,availableCopies,members:members.length,activeMembers:members.filter(m=>m.status==='active').length,
    loans:real.length,activeLoans:loans.filter(l=>l.status==='issued').length,overdue:overdue.length,categories:cats.length,
    utilisation:totalCopies?Math.round((totalCopies-availableCopies)/totalCopies*100):0},
   monthly,topBooks,topMembers,categories,fine,overdue:overdue.slice(0,15),statusBreakdown
  });
 }catch(e){s.status(500).json({message:e.message})}
});

// ---- CSV export ----
const cell=v=>{
 let t=v==null?'':v instanceof Date?v.toISOString().slice(0,10):String(v);
 if(/^[=+\-@\t\r]/.test(t))t="'"+t; // neutralise spreadsheet formula injection
 return /[",\n\r]/.test(t)?`"${t.replace(/"/g,'""')}"`:t;
};
const csv=(head,rows)=>'﻿'+[head,...rows].map(r=>r.map(cell).join(',')).join('\r\n');

r.get('/export/:type',async(q,s)=>{
 try{
  const t=q.params.type;let head,rows;
  if(t==='books'){
   head=['Title','Author','ISBN','Category','Total copies','Available copies'];
   rows=(await Book.find().sort({title:1}).lean()).map(b=>[b.title,b.author,b.isbn,b.category,b.totalCopies,b.availableCopies]);
  }else if(t==='members'){
   head=['Name','Student ID','Email','Phone','Department','Status'];
   rows=(await Member.find().sort({name:1}).lean()).map(m=>[m.name,m.studentId,m.email,m.phone,m.department,m.status]);
  }else if(t==='loans'||t==='fines'){
   const all=await Loan.find().sort({createdAt:-1}).populate('book','title').populate('member','name studentId').lean();
   if(t==='loans'){
    head=['Book','Member','Student ID','Status','Issued','Due','Returned','Fine (INR)'];
    rows=all.map(l=>[l.book?.title,l.member?.name,l.member?.studentId,l.status,l.issuedAt,l.dueDate,l.returnedAt,l.fine||0]);
   }else{
    head=['Book','Member','Student ID','Due','Returned','Fine (INR)','Fine status'];
    rows=all.filter(l=>l.status==='returned'&&l.fine>0).map(l=>[l.book?.title,l.member?.name,l.member?.studentId,l.dueDate,l.returnedAt,l.fine,fineState(l)]);
   }
  }else return s.status(404).json({message:'Unknown export type'});
  s.setHeader('Content-Type','text/csv; charset=utf-8');
  s.setHeader('Content-Disposition',`attachment; filename="${t}-${new Date().toISOString().slice(0,10)}.csv"`);
  s.send(csv(head,rows));
 }catch(e){s.status(500).json({message:e.message})}
});
export default r;
