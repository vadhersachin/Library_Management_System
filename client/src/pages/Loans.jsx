import React,{useEffect,useState} from 'react';
import {Search,Trash2,Pencil} from 'lucide-react';
import api,{errMsg,fmtDate,money} from '../api';
import {Head,Table,Badge,Cover} from '../components/ui';

function Loans(){
 const[loans,S]=useState([]),[books,B]=useState([]),[members,M]=useState([]),[f,F]=useState({bookId:'',memberId:'',dueDate:''}),[msg,X]=useState('');
 const load=()=>api.get('/loans').then(x=>S(x.data)).catch(x=>X(x.response?.data?.message||'Could not load loans'));
 useEffect(()=>{load();api.get('/books').then(x=>B(x.data));api.get('/members').then(x=>M(x.data))},[]);
 async function issue(e){e.preventDefault();try{await api.post('/loans',f);F({bookId:'',memberId:'',dueDate:''});load();api.get('/books').then(x=>B(x.data));X('Book issued')}catch(x){X(x.response?.data?.message||'Issue failed')}}
 async function action(id,what){try{await api.patch(`/loans/${id}/${what}`);load();api.get('/books').then(x=>B(x.data));X(what==='return'?'Book returned':what==='approve'?'Request approved':'Request rejected')}catch(e){X(e.response?.data?.message||'Action failed')}}
 return <><Head title="Issue & Return" sub="Approve requests, issue books, record returns and calculate fines."/><section><h3>Issue a book directly</h3><form className="grid" onSubmit={issue}><label>Book<select required value={f.bookId} onChange={e=>F({...f,bookId:e.target.value})}><option value="">Choose book</option>{books.filter(b=>b.availableCopies>0).map(b=><option key={b._id} value={b._id}>{b.title} ({b.availableCopies} available)</option>)}</select></label><label>Member<select required value={f.memberId} onChange={e=>F({...f,memberId:e.target.value})}><option value="">Choose member</option>{members.filter(m=>m.status==='active').map(m=><option key={m._id} value={m._id}>{m.name} / {m.studentId}</option>)}</select></label><label>Due date<input type="date" required min={new Date().toISOString().slice(0,10)} value={f.dueDate} onChange={e=>F({...f,dueDate:e.target.value})}/></label><button>Issue book</button></form>{msg&&<p className="notice">{msg}</p>}</section><section><h3>Requests & loan history</h3><Table heads={['Book','Member','Issued','Due','Status','Fine']} rows={loans.map(l=>[<span className="withCover"><Cover book={l.book} size="xs"/><b>{l.book?.title}</b></span>,l.member?.name,fmtDate(l.issuedAt),(l.status==='requested'?<span className="muted">Set on approval</span>:fmtDate(l.dueDate)),<Badge status={l.status}/>,l.status==='issued'&&l.accruedFine?<span className="fineLive">{money(l.accruedFine)} so far</span>:money(l.fine)])} actions={loans.map(l=>l.status==='requested'?<><button type="button" className="return" onClick={()=>action(l._id,'approve')}>Approve</button> <button type="button" className="reject" onClick={()=>action(l._id,'reject')}>Reject</button></>:l.status==='issued'?<button type="button" className="return" onClick={()=>action(l._id,'return')}>Return</button>:'—')}/></section></>
}

export default Loans;
