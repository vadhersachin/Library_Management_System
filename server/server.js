import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import {fileURLToPath} from 'url';
import auth from './routes/auth.js';
import books from './routes/books.js';
import members from './routes/members.js';
import loans from './routes/loans.js';
import categories from './routes/categories.js';
import fines from './routes/fines.js';
import reports from './routes/reports.js';
import notifications from './routes/notifications.js';
import {protect,adminOnly} from './middleware/auth.js';
import Book from './models/Book.js';
import Member from './models/Member.js';
import Loan from './models/Loan.js';
import {seedCategories,calcFine} from './utils/library.js';
import {startJobs} from './utils/jobs.js';
dotenv.config();
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const app=express();
app.use(cors({origin:(process.env.CLIENT_URL||'http://localhost:5173').split(',')}));
app.use(express.json());
// Uploaded book covers (public, read-only)
app.use('/uploads',express.static(path.join(__dirname,'uploads'),{maxAge:'7d',index:false,dotfiles:'deny'}));
app.get('/',(q,s)=>s.json({message:'Library API running'}));
app.use('/api/auth',auth);
app.use('/api/books',protect,books);
app.use('/api/members',protect,adminOnly,members);
app.use('/api/loans',protect,loans);
app.use('/api/categories',protect,categories);
app.use('/api/fines',protect,fines);
app.use('/api/reports',protect,adminOnly,reports);
app.use('/api/notifications',protect,notifications);
app.get('/api/dashboard',protect,adminOnly,async(q,s)=>{
 try{
  const [books,members,activeLoans,overdue,recent,pending,unpaid]=await Promise.all([
   Book.countDocuments(),Member.countDocuments({status:'active'}),
   Loan.countDocuments({status:'issued'}),Loan.countDocuments({status:'issued',dueDate:{$lt:new Date()}}),
   Loan.find({status:{$in:['issued','requested']}}).sort({createdAt:-1}).limit(6).populate('book','title').populate('member','name'),
   Loan.countDocuments({status:'requested'}),
   Loan.find({status:'returned',fine:{$gt:0},finePaid:{$ne:true},fineWaived:{$ne:true}}).select('fine')
  ]);
  const overdueLoans=await Loan.find({status:'issued',dueDate:{$lt:new Date()}}).select('dueDate');
  s.json({books,members,activeLoans,overdue,pending,recent,
   unpaidFines:unpaid.reduce((a,l)=>a+l.fine,0)+overdueLoans.reduce((a,l)=>a+calcFine(l.dueDate),0)});
 }catch(e){s.status(500).json({message:e.message})}
});
// JSON error handler (last)
app.use((err,q,s,next)=>{console.error(err);s.status(500).json({message:err.message||'Server error'})});
mongoose.connect(process.env.MONGO_URI)
 .then(async()=>{await seedCategories();startJobs();app.listen(process.env.PORT||5000,()=>console.log('API running'))})
 .catch(e=>{console.error(e.message);process.exit(1)});
