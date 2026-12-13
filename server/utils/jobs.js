import Loan from '../models/Loan.js';
import {notifyMember} from './notify.js';
import {calcFine,finePerDay} from './library.js';

const startOfDay=()=>{const d=new Date();d.setHours(0,0,0,0);return d};

export async function runReminders(){
  const now=new Date(),soon=new Date(now.getTime()+2*86400000);
  let sent=0;
  const dueSoon=await Loan.find({status:'issued',dueSoonNotified:{$ne:true},dueDate:{$gte:now,$lte:soon}}).populate('book','title');
  for(const l of dueSoon){
    await notifyMember(l.member,{title:'Book due soon',message:`"${l.book?.title}" is due on ${l.dueDate.toLocaleDateString()}.`,type:'warning',link:'/my-books'});
    l.dueSoonNotified=true;await l.save();sent++;
  }
  const overdue=await Loan.find({status:'issued',dueDate:{$lt:now},$or:[{overdueNotifiedAt:null},{overdueNotifiedAt:{$lt:startOfDay()}}]}).populate('book','title');
  for(const l of overdue){
    await notifyMember(l.member,{title:'Book overdue',message:`"${l.book?.title}" is overdue. Fine so far: ₹${calcFine(l.dueDate)} (₹${finePerDay()}/day).`,type:'danger',link:'/fines'});
    l.overdueNotifiedAt=new Date();await l.save();sent++;
  }
  return sent;
}

export function startJobs(){
  const tick=()=>runReminders().catch(e=>console.error('Reminder job failed:',e.message));
  setTimeout(tick,5000).unref();
  setInterval(tick,60*60*1000).unref(); // hourly
}
