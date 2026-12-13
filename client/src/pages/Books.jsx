import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Search,Pencil,Trash2,Plus,ImagePlus,Send,X} from 'lucide-react';
import api,{errMsg,fileUrl} from '../api';
import {Head,Table,Notice,Modal,Cover,Badge} from '../components/ui';

const blank={title:'',author:'',isbn:'',category:'General',totalCopies:1};

export default function Books({admin}){
 const [rows,S]=useState([]),[cats,C]=useState([]),[q,Q]=useState(''),[cat,CF]=useState(''),[onlyAvail,OA]=useState(false);
 const [msg,M]=useState({text:'',type:'ok'}),[form,F]=useState(blank),[edit,E]=useState(''),[open,O]=useState(false);
 const [file,setFile]=useState(null),[preview,setPreview]=useState(''),[removeCover,RC]=useState(false),[busy,B]=useState(false);
 const [myLoans,setMyLoans]=useState([]),fileInput=useRef(null);
 const flash=(text,type='ok')=>M({text,type});

 const load=()=>api.get('/books',{params:{q,category:cat||undefined,available:onlyAvail?1:undefined}}).then(x=>S(x.data)).catch(x=>flash(errMsg(x,'Load failed'),'error'));
 const loadMine=()=>{if(admin)return;api.get('/loans/my').then(x=>setMyLoans(x.data.filter(l=>['requested','issued'].includes(l.status)))).catch(()=>{})};
 useEffect(()=>{const t=setTimeout(load,200);return()=>clearTimeout(t)},[q,cat,onlyAvail]);
 useEffect(()=>{api.get('/categories').then(x=>C(x.data)).catch(()=>{});loadMine()},[]);
 useEffect(()=>()=>{if(preview.startsWith('blob:'))URL.revokeObjectURL(preview)},[preview]);

  const loanByBook=useMemo(()=>Object.fromEntries(myLoans.map(l=>[l.book?._id,l])),[myLoans]);

 function openForm(b){
  setFile(null);RC(false);if(fileInput.current)fileInput.current.value='';
  if(b){E(b._id);F({title:b.title,author:b.author,isbn:b.isbn||'',category:b.category||'General',totalCopies:b.totalCopies});setPreview(b.coverImage?b.coverImage:'')}
  else{E('');F({...blank,category:cats.find(c=>c.name==='General')?'General':cats[0]?.name||'General'});setPreview('')}
  O(true);
 }
 function pick(e){
  const f=e.target.files?.[0];if(!f)return;
  if(!/^image\/(jpeg|png|webp|gif)$/.test(f.type)){flash('Cover must be a JPG, PNG, WEBP or GIF image','error');e.target.value='';return}
  if(f.size>2*1024*1024){flash('Cover image must be 2 MB or smaller','error');e.target.value='';return}
  setFile(f);RC(false);setPreview(URL.createObjectURL(f));
 }
 async function save(e){
  e.preventDefault();B(true);
  const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,v));
  if(file)fd.append('cover',file);if(removeCover)fd.append('removeCover','true');
  try{
   if(edit)await api.put('/books/'+edit,fd);else await api.post('/books',fd);
   O(false);flash(edit?'Book updated':'Book added');load();api.get('/categories').then(x=>C(x.data));
  }catch(x){flash(errMsg(x,'Save failed'),'error')}
  finally{B(false)}
 }
 async function del(b){if(confirm(`Delete "${b.title}"?`))try{await api.delete('/books/'+b._id);flash('Book deleted');load()}catch(x){flash(errMsg(x,'Delete failed'),'error')}}
 async function requestBook(bookId){const dueDate=new Date(Date.now()+14*86400000).toISOString().slice(0,10);try{await api.post('/loans/request',{bookId,dueDate});flash('Book request sent to the administrator');load();loadMine()}catch(x){flash(errMsg(x,'Request failed'),'error')}}

 const filters=<div className="filterBar">
  <div className="search"><Search size={17}/><input placeholder="Search title, author, ISBN" value={q} onChange={e=>Q(e.target.value)}/></div>
  <select aria-label="Category" value={cat} onChange={e=>CF(e.target.value)}><option value="">All categories</option>{cats.map(c=><option key={c._id} value={c.name}>{c.name}</option>)}</select>
  <label className="check"><input type="checkbox" checked={onlyAvail} onChange={e=>OA(e.target.checked)}/> Available only</label>
 </div>;

 return <><Head title={admin?'Book collection':'Browse books'} sub={admin?'Add, update, search and manage books and their covers.':'Search the collection, request an available book.'} actions={admin&&<button type="button" className="btnPrimary" onClick={()=>openForm()}><Plus size={17}/> Add book</button>}/>
 <Notice msg={msg.text} type={msg.type}/>
 <section>{filters}
  {admin?<Table heads={['Cover','Title','Author','ISBN','Category','Available / Total']} rows={rows.map(b=>[<Cover book={b} size="sm"/>,<b className="cellTitle">{b.title}</b>,b.author,b.isbn,<span className="chip">{b.category}</span>,<Badge tone={b.availableCopies>0?'green':'rose'}>{b.availableCopies} / {b.totalCopies}</Badge>])}
    actions={rows.map(b=><><button type="button" className="icon" aria-label="Edit" onClick={()=>openForm(b)}><Pencil size={15}/></button><button type="button" className="icon danger" aria-label="Delete" onClick={()=>del(b)}><Trash2 size={15}/></button></>)}/>
  :<div className="bookGrid">{rows.map(b=>{
    const loan=loanByBook[b._id],free=b.availableCopies;
    let action;
    if(loan)action=<button type="button" disabled>{loan.status==='issued'?'Already issued':'Request pending'}</button>;
    else if(free>0)action=<button type="button" className="btnPrimary" onClick={()=>requestBook(b._id)}><Send size={15}/> Request book</button>;
    else action=<button type="button" disabled>Currently unavailable</button>;
    return <article className="bookTile" key={b._id}><Cover book={b}/><div className="bookInfo"><span className="chip">{b.category}</span><h3>{b.title}</h3><p>{b.author}</p>
     <small>{free>0?<Badge tone="green">{free} available</Badge>:<Badge tone="rose">All copies out</Badge>}</small></div>{action}</article>})}
   {!rows.length&&<p className="empty">No books match your search.</p>}</div>}
 </section>
 {open&&<Modal title={edit?'Update book':'Add new book'} onClose={()=>O(false)}>
  <form className="modalForm" onSubmit={save}>
   <div className="coverPick"><div className="coverPreview">{preview?<img src={preview.startsWith('blob:')?preview:fileUrl(preview)} alt="Cover preview"/>:<ImagePlus size={30}/>}</div>
    <div><b>Book cover</b><small>JPG, PNG, WEBP or GIF · max 2 MB</small>
     <div className="rowBtns"><label className="btnGhost fileBtn"><ImagePlus size={15}/> {preview?'Change':'Upload'}<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} hidden/></label>
      {preview&&<button type="button" className="btnGhost" onClick={()=>{setFile(null);setPreview('');RC(true);if(fileInput.current)fileInput.current.value=''}}><X size={15}/> Remove</button>}</div></div></div>
   <div className="formGrid">
    <label>Title<input required value={form.title} onChange={e=>F({...form,title:e.target.value})}/></label>
    <label>Author<input required value={form.author} onChange={e=>F({...form,author:e.target.value})}/></label>
    <label>ISBN<input value={form.isbn} onChange={e=>F({...form,isbn:e.target.value})}/></label>
    <label>Category<select required value={form.category} onChange={e=>F({...form,category:e.target.value})}>{cats.map(c=><option key={c._id} value={c.name}>{c.name}</option>)}</select></label>
    <label>Total copies<input required type="number" min="1" value={form.totalCopies} onChange={e=>F({...form,totalCopies:e.target.value})}/></label>
   </div>
   <div className="modalFoot"><button type="button" className="btnGhost" onClick={()=>O(false)}>Cancel</button><button className="btnPrimary" disabled={busy}>{busy?'Saving…':edit?'Update book':'Add book'}</button></div>
  </form></Modal>}
 </>;
}
