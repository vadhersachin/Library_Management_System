import React,{useEffect,useState} from 'react';
import {Search,Trash2,Pencil} from 'lucide-react';
import api,{errMsg,fmtDate,money} from '../api';
import {Head,Table,Badge,Cover} from '../components/ui';

function Members(){
 const[rows,S]=useState([]),[q,Q]=useState(''),[f,F]=useState({name:'',email:'',phone:'',studentId:'',department:''}),[edit,E]=useState(''),[msg,M]=useState('');
 const load=()=>api.get('/members',{params:{q}}).then(x=>S(x.data)).catch(x=>M(x.response?.data?.message||'Load failed'));useEffect(()=>{load()},[q]);
 async function save(e){e.preventDefault();M('');if(!/^[0-9]{10}$/.test(f.phone)){M('Phone number must be exactly 10 digits');return}try{if(edit)await api.put('/members/'+edit,f);else await api.post('/members',f);F({name:'',email:'',phone:'',studentId:'',department:''});E('');load();M('Member saved successfully')}catch(x){M(x.response?.data?.message||'Save failed')}}
 async function del(id){if(confirm('Delete member?'))try{await api.delete('/members/'+id);load()}catch(x){M(x.response?.data?.message||'Delete failed')}}
 return <><Head title="Members" sub="Register and maintain student members."/><section><h3>{edit?'Edit member':'Register member'}</h3><form className="grid" onSubmit={save}>{[['name','Name'],['email','Email'],['phone','Phone'],['studentId','Student ID'],['department','Department']].map(([k,l])=><label key={k}>{l}<input required={k!=='department'} type={k==='email'?'email':'text'} inputMode={k==='phone'?'numeric':undefined} maxLength={k==='phone'?10:undefined} value={f[k]} onChange={e=>F({...f,[k]:k==='phone'?e.target.value.replace(/\D/g,'').slice(0,10):e.target.value})}/>{k==='phone'&&<small>{f.phone.length}/10 digits</small>}</label>)}<button>{edit?'Update':'Add member'}</button></form>{msg&&<p className="error">{msg}</p>}</section><section><div className="bar"><h3>Member directory</h3><input placeholder="Search members" value={q} onChange={e=>Q(e.target.value)}/></div><Table heads={['Name','Student ID','Email','Phone','Department']} rows={rows.map(m=>[m.name,m.studentId,m.email,m.phone,m.department])} actions={rows.map(m=><><button type="button" className="icon" onClick={()=>{E(m._id);F({name:m.name,email:m.email,phone:m.phone,studentId:m.studentId,department:m.department||''});M('')}}><Pencil size={15}/></button><button type="button" className="icon" onClick={()=>del(m._id)}><Trash2 size={15}/></button></>)}/></section></>
}

export default Members;
