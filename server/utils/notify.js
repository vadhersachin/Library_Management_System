import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Member from '../models/Member.js';

export async function notify(userId,{title,message='',type='info',link=''}){
  if(!userId)return;
  try{await Notification.create({user:userId,title,message,type,link})}
  catch(e){console.error('Notification failed:',e.message)}
}
export async function notifyAdmins(payload){
  const admins=await User.find({$or:[{role:'admin'},{role:{$exists:false}}]}).select('_id');
  await Promise.all(admins.map(a=>notify(a._id,payload)));
}
export async function notifyMember(memberId,payload){
  const m=await Member.findById(memberId).select('user');
  if(m?.user)await notify(m.user,payload);
}
