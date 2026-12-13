import {Router} from 'express';
import Notification from '../models/Notification.js';
import Member from '../models/Member.js';
import User from '../models/User.js';
import {adminOnly} from '../middleware/auth.js';
import {notify} from '../utils/notify.js';
import {runReminders} from '../utils/jobs.js';
const r=Router();
const mine=q=>({user:q.user.id});

r.get('/',async(q,s)=>{
 try{
  const cond={...mine(q),...(q.query.unread==='1'?{read:false}:{})};
  const limit=Math.min(100,Number(q.query.limit)||50);
  const [items,unread]=await Promise.all([Notification.find(cond).sort({createdAt:-1}).limit(limit),Notification.countDocuments({...mine(q),read:false})]);
  s.json({unread,items});
 }catch(e){s.status(500).json({message:e.message})}
});
r.get('/unread-count',async(q,s)=>{try{s.json({unread:await Notification.countDocuments({...mine(q),read:false})})}catch(e){s.status(500).json({message:e.message})}});
r.patch('/read-all',async(q,s)=>{try{await Notification.updateMany({...mine(q),read:false},{read:true});s.json({message:'ok'})}catch(e){s.status(500).json({message:e.message})}});
r.patch('/:id/read',async(q,s)=>{try{await Notification.updateOne({_id:q.params.id,...mine(q)},{read:true});s.json({message:'ok'})}catch(e){s.status(400).json({message:e.message})}});
r.delete('/:id',async(q,s)=>{try{await Notification.deleteOne({_id:q.params.id,...mine(q)});s.json({message:'Deleted'})}catch(e){s.status(400).json({message:e.message})}});

// Admin: announcement to all students, or to a single member
r.post('/broadcast',adminOnly,async(q,s)=>{
 try{
  const title=String(q.body.title||'').trim().slice(0,100),message=String(q.body.message||'').trim().slice(0,500);
  if(!title||!message)return s.status(400).json({message:'Enter a title and message'});
  let userIds;
  if(q.body.memberId){const m=await Member.findById(q.body.memberId);if(!m?.user)return s.status(400).json({message:'This member has no student login to notify'});userIds=[m.user]}
  else userIds=(await User.find({role:'user'}).select('_id')).map(u=>u._id);
  await Promise.all(userIds.map(id=>notify(id,{title,message,type:q.body.type==='warning'?'warning':'info'})));
  s.status(201).json({sent:userIds.length});
 }catch(e){s.status(500).json({message:e.message})}
});
// Admin: run due-date / overdue reminders right now (also runs automatically every hour)
r.post('/run-reminders',adminOnly,async(q,s)=>{try{s.json({sent:await runReminders()})}catch(e){s.status(500).json({message:e.message})}});
export default r;
