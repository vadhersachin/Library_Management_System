import React,{useEffect,useState} from 'react';
import {Wallet,Clock,CheckCircle2,HandCoins} from 'lucide-react';
import {Head,Table,Badge,Notice,StatCard,Modal} from '../components/ui';
import api,{errMsg,fmtDate,money} from '../api';

const FILTERS=['all','pending','accruing','paid','waived'];
export default function Fines({admin}){
 const [d,S]=useState({rate:5,totals:{pending:0,paid:0,waived:0,accruing:0},items:[]}),[st,ST]=useState('all'),[msg,M]=useState({text:'',type:'ok'}),[dlg,D]=useState(null),[note,N]=useState('');
 const load=()=>api.get(admin?'/fines':'/fines/my',{params:admin?{status:st}:{}}).then(x=>S(x.data)).catch(x=>M({text:errMsg(x,'Load failed'),type:'error'}));
 useEffect(()=>{load()},[st]);
 async function settle(){
  try{await api.patch(`/fines/${dlg.item._id}/${dlg.kind}`,{note});M({text:dlg.kind==='pay'?'Payment recorded':'Fine waived',type:'ok'});D(null);N('');load()}
  catch(x){M({text:errMsg(x,'Action failed'),type:'error'})}
 }
 const items=admin?d.items:d.items.filter(i=>st==='all'||i.status===st),t=d.totals;
 return <><Head title={admin?'Fine management':'My fines'} sub={`Late returns are charged ${money(d.rate)} per day. ${admin?'Record payments or waive fines after the book is returned.':'Pay at the library desk; the librarian will record it.'}`}/>
  <Notice msg={msg.text} type={msg.type}/>
  <div className="stats"><StatCard label="Pending" value={money(t.pending)} hint="Returned, unpaid" tone="statRose" icon={<Wallet size={18}/>}/><StatCard label="Accruing" value={money(t.accruing)} hint="Overdue, not returned" tone="statAmber" icon={<Clock size={18}/>}/><StatCard label="Collected" value={money(t.paid)} hint="Paid fines" tone="statGreen" icon={<CheckCircle2 size={18}/>}/><StatCard label="Waived" value={money(t.waived)} hint="Forgiven" tone="statViolet" icon={<HandCoins size={18}/>}/></div>
  <section><div className="tabs">{FILTERS.map(f=><button type="button" key={f} className={st===f?'on':''} onClick={()=>ST(f)}>{f}</button>)}</div>
   <Table empty="No fines in this view." heads={admin?['Book','Member','Due','Returned','Days late','Fine','Status']:['Book','Due','Returned','Days late','Fine','Status']}
    rows={items.map(i=>{const base=[<b>{i.book?.title}</b>,fmtDate(i.dueDate),i.returnedAt?fmtDate(i.returnedAt):'Not returned',i.daysLate,<b>{money(i.amount)}</b>,<><Badge status={i.status}/>{i.paidAt&&<small className="muted"> {fmtDate(i.paidAt)}</small>}</>];return admin?[base[0],<>{i.member?.name}<br/><small className="muted">{i.member?.studentId}</small></>,...base.slice(1)]:base})}
    actions={admin?items.map(i=>i.status==='pending'?<><button type="button" className="return" onClick={()=>D({item:i,kind:'pay'})}>Mark paid</button> <button type="button" className="btnGhost small" onClick={()=>D({item:i,kind:'waive'})}>Waive</button></>:i.status==='accruing'?<small className="muted">Return the book first</small>:'—'):undefined}/></section>
  {dlg&&<Modal title={dlg.kind==='pay'?'Record payment':'Waive fine'} onClose={()=>D(null)}><div className="modalForm"><p className="modalText">{dlg.kind==='pay'?'Confirm that ':'Waive '}<b>{money(dlg.item.amount)}</b>{dlg.kind==='pay'?' was received from ':' for '}<b>{dlg.item.member?.name}</b> for “{dlg.item.book?.title}”.</p><label>{dlg.kind==='pay'?'Receipt / note (optional)':'Reason (optional)'}<input maxLength="200" value={note} onChange={e=>N(e.target.value)}/></label><div className="modalFoot"><button type="button" className="btnGhost" onClick={()=>D(null)}>Cancel</button><button type="button" className="btnPrimary" onClick={settle}>{dlg.kind==='pay'?'Confirm payment':'Waive fine'}</button></div></div></Modal>}</>;
}
