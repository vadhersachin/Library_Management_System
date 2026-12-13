import React,{useEffect} from 'react';
import {Link} from 'react-router-dom';
import {X} from 'lucide-react';
import {fileUrl} from '../api';

export function Head({title,sub,actions}){return <div className="head"><div><div className="eyebrow">LIBRARY WORKSPACE</div><h1>{title}</h1><p>{sub}</p></div>{actions&&<div className="headActions">{actions}</div>}</div>}

export function Table({heads,rows,actions,empty='No records found.'}){
 return <div className="scroll"><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}{actions&&<th>Actions</th>}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??'—'}</td>)}{actions&&<td className="actionCell">{actions[i]}</td>}</tr>)}</tbody></table>{!rows.length&&<p className="empty">{empty}</p>}</div>;
}

const TONES={issued:'blue',requested:'amber',returned:'green',rejected:'rose',waiting:'amber',ready:'green',fulfilled:'blue',cancelled:'gray',expired:'gray',pending:'amber',paid:'green',waived:'violet',accruing:'rose',active:'green',inactive:'gray'};
export function Badge({status,children,tone}){return <span className={`badge badge-${tone||TONES[status]||'gray'}`}>{children||status}</span>}

export function Notice({msg,type}){if(!msg)return null;return <p className={`flash ${type==='error'?'flashError':'flashOk'}`} role="status">{msg}</p>}

export function Modal({title,onClose,children}){
 useEffect(()=>{const h=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[onClose]);
 return <div className="modalBack" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal" role="dialog" aria-modal="true"><div className="modalHead"><h3>{title}</h3><button type="button" className="ghost iconOnly" aria-label="Close" onClick={onClose}><X size={18}/></button></div>{children}</div></div>;
}

export function StatCard({label,value,hint,tone='statBlue',icon,to}){const body=<><div className="statTop"><small>{label}</small>{icon||<span className="statDot"/>}</div><strong>{value??'—'}</strong><em>{hint}</em></>;return to?<Link to={to} className={`stat statLink ${tone}`}>{body}</Link>:<div className={`stat ${tone}`}>{body}</div>}

const PALETTE=['#5268df','#20a579','#e69b36','#e36c7b','#9271d8','#2ba3c7','#8b97b5'];
export const colorAt=i=>PALETTE[i%PALETTE.length];

// Book cover with a graceful placeholder
export function Cover({book,size='md'}){
 const src=fileUrl(book?.coverImage);
 return <div className={`cover cover-${size}`} style={!src?{background:`linear-gradient(145deg,${colorAt((book?.title||'').length)},#1b3155)`}:undefined}>
  {src?<img src={src} alt={`Cover of ${book?.title||'book'}`} loading="lazy"/>:<span>{(book?.title||'?').trim().charAt(0).toUpperCase()}</span>}
 </div>;
}

// Horizontal bars
export function BarList({data,color='#5268df',unit=''}){
 const max=Math.max(1,...data.map(d=>d.value));
 if(!data.length)return <p className="empty">No data yet.</p>;
 return <ul className="barList">{data.map((d,i)=><li key={i}><div className="barLabel"><span title={d.label}>{d.label}</span><b>{d.value}{unit}</b></div><div className="barTrack"><i style={{width:`${Math.max(3,d.value/max*100)}%`,background:d.color||color}}/></div>{d.sub&&<small>{d.sub}</small>}</li>)}</ul>;
}

// Grouped columns for two series
export function ColumnChart({data,series}){
 const max=Math.max(1,...data.flatMap(d=>series.map(s=>d[s.key])));
 const H=150;
 return <div className="chartWrap"><div className="legend">{series.map(s=><span key={s.key}><i style={{background:s.color}}/>{s.label}</span>)}</div>
  <div className="columns">{data.map(d=><div className="colGroup" key={d.label}><div className="colBars">{series.map(s=><div key={s.key} className="col" title={`${s.label}: ${d[s.key]}`} style={{height:Math.max(2,d[s.key]/max*H),background:s.color}}><em>{d[s.key]||''}</em></div>)}</div><small>{d.label}</small></div>)}</div></div>;
}

export function Donut({data,center}){
 const total=data.reduce((a,d)=>a+d.value,0);
 const R=52,C=2*Math.PI*R;let off=0;
 return <div className="donutWrap"><svg viewBox="0 0 140 140" className="donut" role="img" aria-label="Distribution chart"><circle cx="70" cy="70" r={R} fill="none" stroke="var(--line)" strokeWidth="18"/>
  {total>0&&data.map((d,i)=>{const len=d.value/total*C,el=<circle key={i} cx="70" cy="70" r={R} fill="none" stroke={d.color||colorAt(i)} strokeWidth="18" strokeDasharray={`${len} ${C-len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)"/>;off+=len;return el})}
  <text x="70" y="68" textAnchor="middle" className="donutNum">{total}</text><text x="70" y="85" textAnchor="middle" className="donutCap">{center}</text></svg>
  <ul className="donutLegend">{data.map((d,i)=><li key={i}><i style={{background:d.color||colorAt(i)}}/><span>{d.label}</span><b>{d.value}</b></li>)}</ul></div>;
}
