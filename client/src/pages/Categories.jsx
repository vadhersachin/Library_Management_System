import React,{useEffect,useState} from 'react';
import {Pencil,Trash2,Plus,Tags} from 'lucide-react';
import api,{errMsg} from '../api';
import {Head,Notice,Modal} from '../components/ui';

const SWATCHES=['#5268df','#20a579','#e69b36','#e36c7b','#9271d8','#2ba3c7','#64748b'];
const blank={name:'',description:'',color:'#5268df'};

export default function Categories(){
 const [rows,S]=useState([]),[f,F]=useState(blank),[edit,E]=useState(''),[open,O]=useState(false),[msg,M]=useState({text:'',type:'ok'}),[q,Q]=useState('');
 const load=()=>api.get('/categories').then(x=>S(x.data)).catch(x=>M({text:errMsg(x,'Load failed'),type:'error'}));
 useEffect(()=>{load()},[]);
 const show=c=>{E(c?._id||'');F(c?{name:c.name,description:c.description||'',color:c.color||'#5268df'}:blank);O(true)};
 async function save(e){e.preventDefault();try{if(edit)await api.put('/categories/'+edit,f);else await api.post('/categories',f);O(false);M({text:edit?'Category updated':'Category added',type:'ok'});load()}catch(x){M({text:errMsg(x,'Save failed'),type:'error'})}}
 async function del(c){if(confirm(`Delete category "${c.name}"?`))try{await api.delete('/categories/'+c._id);M({text:'Category deleted',type:'ok'});load()}catch(x){M({text:errMsg(x,'Delete failed'),type:'error'})}}
 const list=rows.filter(c=>c.name.toLowerCase().includes(q.toLowerCase()));
 return <><Head title="Categories" sub="Organise the collection into categories. Books pick from this list." actions={<button type="button" className="btnPrimary" onClick={()=>show()}><Plus size={17}/> New category</button>}/>
  <Notice {...{msg:msg.text,type:msg.type}}/>
  <div className="filterBar plain"><input className="searchInput" placeholder="Search categories" value={q} onChange={e=>Q(e.target.value)}/><span className="muted">{rows.length} categories · {rows.reduce((a,c)=>a+c.bookCount,0)} books</span></div>
  <div className="catGrid">{list.map(c=><article className="catCard" key={c._id} style={{'--cat':c.color}}>
   <div className="catIcon"><Tags size={20}/></div>
   <div className="catBody"><h3>{c.name}</h3><p>{c.description||'No description'}</p></div>
   <div className="catFoot"><b>{c.bookCount}</b><small>{c.bookCount===1?'book':'books'}</small><span className="grow"/>
    <button type="button" className="icon" aria-label={`Edit ${c.name}`} onClick={()=>show(c)}><Pencil size={15}/></button>
    <button type="button" className="icon danger" aria-label={`Delete ${c.name}`} onClick={()=>del(c)}><Trash2 size={15}/></button></div>
  </article>)}{!list.length&&<p className="empty">No categories found.</p>}</div>
  {open&&<Modal title={edit?'Edit category':'New category'} onClose={()=>O(false)}><form className="modalForm" onSubmit={save}>
   <label>Name<input required maxLength="60" autoFocus value={f.name} onChange={e=>F({...f,name:e.target.value})}/></label>
   <label>Description<textarea rows="3" maxLength="300" value={f.description} onChange={e=>F({...f,description:e.target.value})}/></label>
   <div><span className="fieldLabel">Colour</span><div className="swatches">{SWATCHES.map(c=><button type="button" key={c} aria-label={c} className={f.color===c?'sel':''} style={{background:c}} onClick={()=>F({...f,color:c})}/>)}</div></div>
   <div className="modalFoot"><button type="button" className="btnGhost" onClick={()=>O(false)}>Cancel</button><button className="btnPrimary">{edit?'Save changes':'Add category'}</button></div>
  </form></Modal>}</>;
}
