import React,{useEffect,useState} from 'react';
import {Download,Printer,BookOpen,Users,ArrowLeftRight,AlertTriangle,Gauge} from 'lucide-react';
import api,{errMsg,fmtDate,money} from '../api';
import {Head,Table,Notice,StatCard,BarList,ColumnChart,Donut,Badge} from '../components/ui';

const EXPORTS=[['loans','Loans'],['books','Books'],['members','Members'],['fines','Fines']];
export default function Reports(){
 const [d,S]=useState(null),[months,MO]=useState(6),[err,E]=useState('');
 useEffect(()=>{api.get('/reports/overview',{params:{months}}).then(x=>S(x.data)).catch(x=>E(errMsg(x,'Could not load reports')))},[months]);
 async function exportCsv(type){
  try{const r=await api.get(`/reports/export/${type}`,{responseType:'blob'});const u=URL.createObjectURL(r.data),a=document.createElement('a');a.href=u;a.download=`${type}-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u)}
  catch(x){E('Export failed')}
 }
 if(err&&!d)return <><Head title="Reports & Analytics" sub=""/><Notice msg={err} type="error"/></>;
 if(!d)return <p className="loading">Loading reports…</p>;
 const t=d.totals,f=d.fine;
 return <div className="report"><Head title="Reports & Analytics" sub={`Library performance overview · generated ${fmtDate(d.generatedAt)}`} actions={<><select aria-label="Period" value={months} onChange={e=>MO(Number(e.target.value))}>{[3,6,12].map(m=><option key={m} value={m}>Last {m} months</option>)}</select><button type="button" className="btnGhost" onClick={()=>window.print()}><Printer size={16}/> Print</button></>}/>
  <Notice msg={err} type="error"/>
  <div className="stats">
   <StatCard label="Titles" value={t.titles} hint={`${t.copies} copies · ${t.categories} categories`} icon={<BookOpen size={18}/>}/>
   <StatCard label="Members" value={t.activeMembers} hint={`${t.members} registered`} tone="statGreen" icon={<Users size={18}/>}/>
   <StatCard label="Total loans" value={t.loans} hint={`${t.activeLoans} currently out`} tone="statViolet" icon={<ArrowLeftRight size={18}/>}/>
   <StatCard label="Overdue" value={t.overdue} hint="Need follow-up" tone="statRose" icon={<AlertTriangle size={18}/>}/>
   <StatCard label="Utilisation" value={`${t.utilisation}%`} hint="Copies on loan" tone="statAmber" icon={<Gauge size={18}/>}/>
  </div>
  <div className="twoCol wide">
   <section><h3>Circulation trend</h3><ColumnChart data={d.monthly} series={[{key:'issued',label:'Issued',color:'#5268df'},{key:'returned',label:'Returned',color:'#20a579'}]}/></section>
   <section><h3>Fines overview</h3><Donut center="INR" data={[{label:'Collected',value:f.collected,color:'#20a579'},{label:'Pending',value:f.pending,color:'#e36c7b'},{label:'Accruing',value:f.accruing,color:'#e69b36'},{label:'Waived',value:f.waived,color:'#9271d8'}]}/></section>
  </div>
  <div className="twoCol">
   <section><h3>Most borrowed books</h3><BarList data={d.topBooks.map(b=>({label:b.title,value:b.count,sub:b.author}))}/></section>
   <section><h3>Most active members</h3><BarList color="#20a579" data={d.topMembers.map(m=>({label:m.name,value:m.count,sub:m.studentId}))}/></section>
  </div>
  <div className="twoCol">
   <section><h3>Loans by category</h3><Donut center="loans" data={d.categories.filter(c=>c.loans>0).map(c=>({label:c.name,value:c.loans,color:c.color}))}/></section>
   <section><h3>Collection by category</h3><BarList data={[...d.categories].sort((a,b)=>b.books-a.books).map(c=>({label:c.name,value:c.books,color:c.color}))} unit=" titles"/></section>
  </div>
  <section><h3>Overdue books</h3><Table empty="No overdue books. 🎉" heads={['Book','Member','Due date','Days late','Fine so far']} rows={d.overdue.map(o=>[<b>{o.book}</b>,<>{o.member}<small className="muted"> {o.studentId}</small></>,fmtDate(o.dueDate),<Badge tone="rose">{o.daysLate} days</Badge>,money(o.fine)])}/></section>
  <section className="noPrint"><h3>Export data (CSV)</h3><div className="rowBtns">{EXPORTS.map(([k,l])=><button type="button" key={k} className="btnGhost" onClick={()=>exportCsv(k)}><Download size={15}/> {l}</button>)}</div></section>
 </div>;
}
