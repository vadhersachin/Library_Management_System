import React,{useEffect,useState} from 'react';
import {Search,Trash2,Pencil} from 'lucide-react';
import api,{errMsg,fmtDate,money} from '../api';
import {Head,Table,Badge,Cover} from '../components/ui';

function MyBooks(){
 const[loans,S]=useState([]),[msg,M]=useState('');
 useEffect(()=>{api.get('/loans/my').then(x=>S(x.data)).catch(x=>M(x.response?.data?.message||'Could not load requests'))},[]);
 return <><Head title="My Book Requests" sub="Track your requests, issued books, due dates and fines."/>{msg&&<p className="error">{msg}</p>}<section><h3>My library activity</h3><Table heads={['Book','Author','Request / Issue date','Due date','Status','Fine']} rows={loans.map(l=>[l.book?.title,l.book?.author,l.issuedAt?fmtDate(l.issuedAt):'Request pending',(l.status==='requested'?<span className="muted">Set on approval</span>:fmtDate(l.dueDate)),<Badge status={l.status}/>,l.status==='issued'&&l.accruedFine?<span className="fineLive">{money(l.accruedFine)} so far</span>:money(l.fine)])}/></section></>
}

export default MyBooks;
