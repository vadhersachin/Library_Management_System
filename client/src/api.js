import axios from 'axios';
const API_URL=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
const api=axios.create({baseURL:API_URL});
api.interceptors.request.use(c=>{const t=sessionStorage.getItem('lib_token');if(t)c.headers.Authorization=`Bearer ${t}`;return c});
// Uploaded files (book covers) are served from the API origin, not from /api
export const fileUrl=p=>p?(/^https?:/.test(p)?p:API_URL.replace(/\/api\/?$/,'')+p):'';
export const errMsg=(e,fallback='Something went wrong')=>e?.response?.data?.message||fallback;
export const fmtDate=d=>d?new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'—';
export const money=n=>`₹${Number(n||0).toLocaleString('en-IN')}`;
export default api;
