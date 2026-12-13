import React,{useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Bell,CheckCheck} from 'lucide-react';
import api,{fmtDate} from '../api';

export const timeAgo=d=>{
 const m=Math.floor((Date.now()-new Date(d))/60000);
 if(m<1)return 'just now';if(m<60)return `${m} min ago`;
 const h=Math.floor(m/60);if(h<24)return `${h} h ago`;
 const dd=Math.floor(h/24);return dd<7?`${dd} d ago`:fmtDate(d);
};

export default function NotificationBell(){
 const [open,O]=useState(false),[unread,U]=useState(0),[items,I]=useState([]),box=useRef(null),nav=useNavigate();
 const count=()=>api.get('/notifications/unread-count').then(x=>U(x.data.unread)).catch(()=>{});
 const load=()=>api.get('/notifications',{params:{limit:6}}).then(x=>{I(x.data.items);U(x.data.unread)}).catch(()=>{});
 useEffect(()=>{count();const t=setInterval(count,30000);const h=()=>count();window.addEventListener('notifications-changed',h);return()=>{clearInterval(t);window.removeEventListener('notifications-changed',h)}},[]);
 useEffect(()=>{if(open)load()},[open]);
 useEffect(()=>{const h=e=>{if(box.current&&!box.current.contains(e.target))O(false)};document.addEventListener('mousedown',h);return()=>document.removeEventListener('mousedown',h)},[]);
 async function openItem(n){
  if(!n.read)await api.patch(`/notifications/${n._id}/read`).catch(()=>{});
  O(false);count();if(n.link)nav(n.link);
 }
 async function readAll(){await api.patch('/notifications/read-all');load()}
 return <div className="bellBox" ref={box}>
  <button type="button" className="bellBtn" aria-label={`Notifications${unread?`, ${unread} unread`:''}`} onClick={()=>O(!open)}><Bell size={19}/>{unread>0&&<span className="bellCount">{unread>99?'99+':unread}</span>}</button>
  {open&&<div className="bellMenu"><div className="bellHead"><b>Notifications</b>{unread>0&&<button type="button" className="linkBtn" onClick={readAll}><CheckCheck size={14}/> Mark all read</button>}</div>
   <div className="bellList">{items.map(n=><button type="button" key={n._id} className={`bellItem ${n.read?'':'unread'}`} onClick={()=>openItem(n)}><i className={`dot dot-${n.type}`}/><span><b>{n.title}</b><small>{n.message}</small><em>{timeAgo(n.createdAt)}</em></span></button>)}
    {!items.length&&<p className="empty">You're all caught up.</p>}</div>
   <button type="button" className="bellFoot" onClick={()=>{O(false);nav('/notifications')}}>View all notifications</button></div>}
 </div>;
}
