import React,{useEffect,useState} from 'react';
import {Routes,Route,NavLink,Navigate,useNavigate} from 'react-router-dom';
import {BookOpen,Users,LayoutDashboard,ArrowLeftRight,Library,LogOut,ClipboardList,Tags,Wallet,BarChart3,Bell} from 'lucide-react';
import api from './api';
import Login from './pages/Login';
import Books from './pages/Books';
import Categories from './pages/Categories';
import Members from './pages/Members';
import Loans from './pages/Loans';
import MyBooks from './pages/MyBooks';
import Fines from './pages/Fines';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import {Dashboard,UserDashboard} from './pages/Dashboard';
import NotificationBell from './components/NotificationBell';

function Layout({user,logout,children}){
 const admin=user.role==='admin';
 return <div className="layout"><aside className="sidebar">
  <div className="brand"><div className="brandMark"><Library size={25}/></div><div><h2>Libra<span>Space</span></h2><small>LIBRARY MANAGEMENT</small></div></div>
  <div className="navCaption">WORKSPACE</div>
  <NavLink to="/" end><LayoutDashboard/>Dashboard</NavLink>
  <NavLink to="/books"><BookOpen/>{admin?'Book collection':'Browse books'}</NavLink>
  {admin&&<NavLink to="/categories"><Tags/>Categories</NavLink>}
  {admin&&<NavLink to="/members"><Users/>Members</NavLink>}
  <div className="navCaption">CIRCULATION</div>
  {admin?<NavLink to="/loans"><ArrowLeftRight/>Issue & Return</NavLink>:<NavLink to="/my-books"><ClipboardList/>My requests</NavLink>}
  <NavLink to="/fines"><Wallet/>{admin?'Fines':'My fines'}</NavLink>
  {admin&&<><div className="navCaption">INSIGHTS</div><NavLink to="/reports"><BarChart3/>Reports</NavLink></>}
  <NavLink to="/notifications"><Bell/>Notifications</NavLink>
  <div className="sidebarFoot"><div className="profileMini"><div className="avatar">{(user.name||'U').charAt(0).toUpperCase()}</div><div><b>{user.name}</b><small>{admin?'Administrator':'Student / User'}</small></div></div><button className="signOut" onClick={logout}><LogOut size={16}/> Sign out</button></div>
 </aside><main className="mainArea"><header className="topbar"><div><small>LIBRARY PORTAL</small><strong>Good to see you, {user.name?.split(' ')[0]||'there'}</strong></div><div className="topRight"><span className="online"><i/> System online</span><NotificationBell/><div className="topAvatar">{(user.name||'U').charAt(0).toUpperCase()}</div><div className="topIdentity"><b>{user.name}</b><small>{admin?'Administrator':'Student account'}</small></div></div></header><div className="content">{children}</div></main></div>
}

export default function App(){
 const [user,U]=useState(null),[checking,C]=useState(true),nav=useNavigate();
 useEffect(()=>{if(sessionStorage.getItem('lib_token'))api.get('/auth/me').then(x=>U(x.data)).catch(()=>sessionStorage.removeItem('lib_token')).finally(()=>C(false));else C(false)},[]);
 function logout(){sessionStorage.removeItem('lib_token');U(null);nav('/')}
 if(checking)return <p className="loading">Loading...</p>;
 if(!user)return <Login done={U}/>;
 const admin=user.role==='admin';
 return <Layout user={user} logout={logout}><Routes>
  <Route path="/" element={admin?<Dashboard/>:<UserDashboard user={user}/>}/>
  <Route path="/books" element={<Books admin={admin}/>}/>
  <Route path="/fines" element={<Fines admin={admin}/>}/>
  <Route path="/notifications" element={<Notifications admin={admin}/>}/>
  {admin&&<><Route path="/categories" element={<Categories/>}/><Route path="/members" element={<Members/>}/><Route path="/loans" element={<Loans/>}/><Route path="/reports" element={<Reports/>}/></>}
  {!admin&&<Route path="/my-books" element={<MyBooks/>}/>}
  <Route path="*" element={<Navigate to="/"/>}/>
 </Routes></Layout>
}
