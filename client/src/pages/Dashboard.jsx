import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Search,Bell,Wallet} from 'lucide-react';
import api,{errMsg,fmtDate,money} from '../api';
import {Head,Table,Badge,Cover,StatCard} from '../components/ui';

export function Dashboard(){
 const [d,S]=useState(null),[err,E]=useState('');
 useEffect(()=>{api.get('/dashboard').then(x=>S(x.data)).catch(x=>E(errMsg(x,'Could not load dashboard')))},[]);
 return <><Head title="Admin Dashboard" sub="Overview of your library activity."/>
  <div className="stats">{[['Books',d?.books,'Total titles','statBlue','/books'],['Active members',d?.members,'Registered readers','statGreen','/members'],['Issued',d?.activeLoans,'Currently borrowed','statAmber','/loans'],['Overdue',d?.overdue,'Needs attention','statRose','/loans'],['Pending requests',d?.pending,'Awaiting approval','statViolet','/loans'],['Unpaid fines',d?money(d.unpaidFines):undefined,'Pending + accruing','statRose','/fines']].map(([a,b,c,cl,to])=><StatCard key={a} label={a} value={b} hint={c} tone={cl} to={to}/>)}</div>
  {err&&<p className="error">{err}</p>}
  <div className="quick"><Link to="/loans">Review requests</Link><Link to="/books">Books</Link><Link to="/members">Members</Link><Link to="/fines">Fines</Link><Link to="/reports">Reports</Link></div>
  <section className="activityPanel"><div className="sectionHeading"><div><div className="eyebrow">LATEST UPDATES</div><h3>Recent activity</h3></div><span className="liveTag">Live overview</span></div>
   <Table heads={['Book','Member','Due date','Status']} rows={(d?.recent||[]).map(x=>[x.book?.title,x.member?.name,(x.status==='requested'?'On approval':fmtDate(x.dueDate)),<Badge status={x.status}/>])}/></section></>;
}

export function UserDashboard({user}){
 const [books,B]=useState([]),[loans,L]=useState([]),[fines,Fi]=useState(null),[q,Q]=useState(''),[unread,U]=useState(0);
 useEffect(()=>{api.get('/books',{params:{q}}).then(x=>B(x.data));},[q]);
 useEffect(()=>{api.get('/loans/my').then(x=>L(x.data));api.get('/fines/my').then(x=>Fi(x.data));api.get('/notifications/unread-count').then(x=>U(x.data.unread))},[]);
 const due=loans.filter(l=>l.status==='issued').sort((a,b)=>new Date(a.dueDate)-new Date(b.dueDate));
 const owed=(fines?.totals.pending||0)+(fines?.totals.accruing||0);
 return <><Head title={`Welcome, ${user.name}`} sub="Find books and manage your library requests."/>
  <div className="stats">
   <StatCard label="Available titles" value={books.filter(b=>b.availableCopies>0).length} hint="Ready to borrow" to="/books"/>
   <StatCard label="My active books" value={due.length} hint="Currently borrowed" tone="statAmber" to="/my-books"/>
   <StatCard label="Pending requests" value={loans.filter(x=>x.status==='requested').length} hint="Awaiting approval" tone="statViolet" to="/my-books"/>
   <StatCard label="Fines due" value={money(owed)} hint={owed?'See My fines':'All clear'} tone="statRose" icon={<Wallet size={18}/>} to="/fines"/>
   <StatCard label="Unread alerts" value={unread} hint="Notifications" tone="statBlue" icon={<Bell size={18}/>} to="/notifications"/>
  </div>
  {due.length>0&&<section><h3>Due soon</h3><div className="dueList">{due.slice(0,4).map(l=>{const late=new Date(l.dueDate)<new Date();return <div key={l._id} className="dueItem"><Cover book={l.book} size="xs"/><div><b>{l.book?.title}</b><small>Due {fmtDate(l.dueDate)}</small></div>{late?<Badge tone="rose">Overdue</Badge>:<Badge tone="blue">On loan</Badge>}</div>})}</div></section>}
  <section><h3>Find a book</h3><div className="search"><Search size={17}/><input placeholder="Search title, author or category" value={q} onChange={e=>Q(e.target.value)}/></div>
   <div className="bookStrip">{books.slice(0,8).map(b=><div className="miniBook" key={b._id}><Cover book={b}/><b>{b.title}</b><small>{b.author}</small><Badge tone={b.availableCopies>0?'green':'rose'}>{b.availableCopies>0?`${b.availableCopies} available`:'Unavailable'}</Badge></div>)}</div>
   <Link className="moreLink" to="/books">Browse all books →</Link></section>
  <section><h3>My latest requests</h3><Table heads={['Book','Due date','Status','Fine']} rows={loans.slice(0,5).map(l=>[l.book?.title,l.status==='requested'?'On approval':fmtDate(l.dueDate),<Badge status={l.status}/>,money(l.fine||l.accruedFine)])}/></section></>;
}
