import React,{useState} from 'react';
import {BookOpen,Users,Library,Mail,Lock,Eye,EyeOff,ShieldCheck,Phone,GraduationCap,BookMarked,ArrowRight,UserCircle} from 'lucide-react';
import api from '../api';

function Login({done}){
 const [role,R]=useState('user'),[mode,M]=useState('login');
 const [f,F]=useState({name:'',email:'',password:'',phone:'',studentId:'',department:''}),[err,E]=useState(''),[showPassword,SP]=useState(false),[busy,B]=useState(false);
 function changeRole(v){R(v);M('login');E('');}
 async function go(e){
  e.preventDefault();E('');
  if(role==='user'&&mode==='register'&&!/^[0-9]{10}$/.test(f.phone)){E('Phone number must be exactly 10 digits');return}
  B(true);
  try{
   const endpoint=mode==='register'?(role==='admin'?'/auth/register':'/auth/register-user'):'/auth/login';
   const {data}=await api.post(endpoint,f);
   if(data.user.role!==role){E('This account belongs to another portal. Choose the correct login.');return}
   sessionStorage.setItem('lib_token',data.token);done(data.user);
  }catch(x){E(x.response?.data?.message||'Server connection failed')}
  finally{B(false)}
 }
 const isRegister=mode==='register';
 return <main className="authShell">
  <section className="authVisual">
   <div className="authVisualTop"><div className="authLogo"><Library size={23}/></div><div><b>LibraSpace</b><small>LIBRARY MANAGEMENT SYSTEM</small></div></div>
   <div className="authVisualContent"><span className="authPill"><span/> YOUR DIGITAL LIBRARY</span><h1>Discover a world<br/>of <em>knowledge.</em></h1><p>One simple place to explore books, manage borrowing and stay connected with your library.</p>
    <div className="authFeature"><div><BookOpen size={19}/></div><span><b>Explore your collection</b><small>Find the books that inspire you.</small></span></div>
    <div className="authFeature"><div><ShieldCheck size={19}/></div><span><b>One secure library portal</b><small>Your library activity, all in one place.</small></span></div>
   </div>
   <div className="authVisualBottom"><span>READ · LEARN · GROW</span><span>© 2026 LibraSpace</span></div>
  </section>
  <section className="authFormSide"><form className="authCard" onSubmit={go}>
   <div className="authMobileBrand"><div className="authLogo"><Library size={22}/></div><b>LibraSpace</b></div>
   <div className="authHeading"><span className="authEyebrow">{isRegister?'GET STARTED':'WELCOME TO LIBRASPACE'}</span><h2>{isRegister?'Create your account':'Welcome back'}</h2><p>{isRegister?'Fill in your details to get started.':'Enter your details to access your library portal.'}</p></div>
   <div className="roleTabs"><button type="button" className={role==='user'?'selected':''} onClick={()=>changeRole('user')}> <Users size={16}/> Student</button><button type="button" className={role==='admin'?'selected':''} onClick={()=>changeRole('admin')}><ShieldCheck size={16}/> Administrator</button></div>
   {isRegister&&<label className="authField"><span>Full name</span><div className="authInputWrap"><UserCircle size={17}/><input placeholder="Enter your full name" autoComplete="name" required value={f.name} onChange={e=>F({...f,name:e.target.value})}/></div></label>}
   <label className="authField"><span>Email address</span><div className="authInputWrap"><Mail size={17}/><input type="email" placeholder="name@example.com" autoComplete="email" required value={f.email} onChange={e=>F({...f,email:e.target.value})}/></div></label>
   <label className="authField"><span>Password</span><div className="authInputWrap"><Lock size={17}/><input type={showPassword?'text':'password'} placeholder="Enter your password" autoComplete={isRegister?'new-password':'current-password'} minLength="6" required value={f.password} onChange={e=>F({...f,password:e.target.value})}/><button className="passwordToggle" type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>SP(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
   {role==='user'&&isRegister&&<>
    <label className="authField"><span>Phone number</span><div className="authInputWrap"><Phone size={17}/><input type="tel" placeholder="10-digit mobile number" inputMode="numeric" pattern="[0-9]{10}" maxLength="10" required value={f.phone} onChange={e=>F({...f,phone:e.target.value.replace(/\D/g,'').slice(0,10)})}/></div></label>
    <div className="authTwoFields"><label className="authField"><span>Student ID</span><div className="authInputWrap"><GraduationCap size={17}/><input placeholder="e.g. MCA-010" required value={f.studentId} onChange={e=>F({...f,studentId:e.target.value})}/></div></label><label className="authField"><span>Department</span><div className="authInputWrap"><BookMarked size={17}/><input placeholder="e.g. MCA" value={f.department} onChange={e=>F({...f,department:e.target.value})}/></div></label></div>
   </>}
   {err&&<p className="authError"><ShieldCheck size={15}/>{err}</p>}
   <button className="authSubmit" disabled={busy}>{busy?'Please wait…':isRegister?(role==='admin'?'Create administrator account':'Create student account'):'Sign in to portal'}<ArrowRight size={17}/></button>
   <p className="authSwitch">{isRegister?'Already have an account?':'New to the library?'} <a onClick={()=>{M(isRegister?'login':'register');E('')}}>{isRegister?'Sign in':'Create account'}</a></p>
   {role==='admin'&&isRegister&&<small className="hint">Admin setup works only when no admin account exists. Existing admin accounts can sign in normally.</small>}
   <div className="authSecure"><Lock size={13}/> Secure access · Your information is protected</div>
  </form></section>
 </main>
}

export default Login;
