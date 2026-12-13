import React,{useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {CheckCheck,Trash2,Megaphone,BellRing} from 'lucide-react';
import api,{errMsg} from '../api';
import {Head,Notice} from '../components/ui';
import {timeAgo} from '../components/NotificationBell';

export default function Notifications({admin}){
 const [d,S]=useState({unread:0,items:[]}),[only,OU]=useState(false),[msg,M]=useState({text:'',type:'ok'}),nav=useNavigate();
 const [b,B]=useState({title:'',message:'',memberId:''}),[members,Mem]=useState([]);
 const ping=()=>window.dispatchEvent(new Event('notifications-changed'));
 const load=()=>api.get('/notifications',{params:{limit:100,unread:only?1:undefined}}).then(x=>S(x.data)).catch(x=>M({text:errMsg(x,'Load failed'),type:'error'}));
 useEffect(()=>{load()},[only]);
 useEffect(()=>{if(admin)api.get('/members').then(x=>Mem(x.data.filter(m=>m.user))).catch(()=>{})},[admin]);
 async function open(n){if(!n.read){await api.patch(`/notifications/${n._id}/read`).catch(()=>{});ping()}if(n.link)nav(n.link);else load()}
 async function readAll(){await api.patch('/notifications/read-all');load();ping()}
 async function del(id){await api.delete('/notifications/'+id);load();ping()}
 async function send(e){e.preventDefault();try{const {data}=await api.post('/notifications/broadcast',b);M({text:`Announcement sent to ${data.sent} student(s)`,type:'ok'});B({title:'',message:'',memberId:''})}catch(x){M({text:errMsg(x,'Could not send'),type:'error'})}}
 async function remind(){try{const {data}=await api.post('/notifications/run-reminders');M({text:`Reminder check complete. ${data.sent} notification(s) sent.`,type:'ok'});ping()}catch(x){M({text:errMsg(x,'Failed'),type:'error'})}}
 return <><Head title="Notifications" sub="Requests, due dates, fines and announcements." actions={<button type="button" className="btnGhost" onClick={readAll} disabled={!d.unread}><CheckCheck size={16}/> Mark all read</button>}/>
  <Notice msg={msg.text} type={msg.type}/>
  <div className={admin?'twoCol':''}>
   <section><div className="tabs"><button type="button" className={!only?'on':''} onClick={()=>OU(false)}>All</button><button type="button" className={only?'on':''} onClick={()=>OU(true)}>Unread ({d.unread})</button></div>
    <ul className="notiList">{d.items.map(n=><li key={n._id} className={n.read?'':'unread'}><i className={`dot dot-${n.type}`}/><button type="button" className="notiMain" onClick={()=>open(n)}><b>{n.title}</b><span>{n.message}</span><em>{timeAgo(n.createdAt)}</em></button><button type="button" className="icon danger" aria-label="Delete" onClick={()=>del(n._id)}><Trash2 size={15}/></button></li>)}</ul>
    {!d.items.length&&<p className="empty">No notifications.</p>}</section>
   {admin&&<section className="composer"><h3><Megaphone size={17}/> Send announcement</h3><form className="modalForm" onSubmit={send}>
    <label>To<select value={b.memberId} onChange={e=>B({...b,memberId:e.target.value})}><option value="">All students</option>{members.map(m=><option key={m._id} value={m._id}>{m.name} / {m.studentId}</option>)}</select></label>
    <label>Title<input required maxLength="100" value={b.title} onChange={e=>B({...b,title:e.target.value})}/></label>
    <label>Message<textarea required rows="4" maxLength="500" value={b.message} onChange={e=>B({...b,message:e.target.value})}/></label>
    <button className="btnPrimary">Send</button></form>
    <hr/><h3><BellRing size={17}/> Automatic reminders</h3><p className="muted small">Due-soon (2 days) and overdue reminders run every hour. You can trigger a check now.</p><button type="button" className="btnGhost" onClick={remind}>Run reminder check</button></section>}
  </div></>;
}
