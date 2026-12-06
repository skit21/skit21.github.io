
import React,{useEffect,useState} from 'react';
import {
 Sparkles,ArrowUpRight,Plus,Trash2,GripVertical,Music2,
 Link as LinkIcon,Palette,Disc3,LogOut,User,Settings,Crown,
 X,Save,Eye,Upload,Download,File,RefreshCw,ExternalLink,
 HardDrive,Server,Lock
} from 'lucide-react';

const API_URL='https://skit-api.gaygaygaygaybpoiii.workers.dev';
const TOKEN_KEY='skit-auth-token';

const FREE={storage:'1 GB',songs:2,links:3,discord:false,gradients:false};
const PREMIUM={storage:'5 GB',songs:10,links:15,discord:true,gradients:true};

const starter={
 username:'',
 display_name:'Your Name',
 bio:'welcome to my little corner of the internet ✦',
 avatar:'',
 background:'#171326',
 background_mode:'solid',
 background_gradient:'linear-gradient(135deg,#171326,#48316f,#bd79cf)',
 accent:'#c49cff',
 font:'Space Grotesk',
 links:[{title:'My socials',url:'https://example.com'}],
 songs:[],
 discord_name:'',
 discord_server:'',
 discord_servers:[],
 is_premium:false
};

function slug(){
 return location.pathname.split('/').filter(Boolean)[0]||'';
}

function validUsername(v){
 return /^[a-z0-9_]{3,20}$/.test(v);
}

async function api(path,options={}){
 const token=localStorage.getItem(TOKEN_KEY);
 const headers={
  'Content-Type':'application/json',
  ...(options.headers||{})
 };

 if(token)headers.Authorization='Bearer '+token;

 const response=await fetch(API_URL+path,{...options,headers});
 let data={};

 try{data=await response.json()}catch{}

 if(!response.ok){
  throw new Error(data.error||'Something went wrong.');
 }

 return data;
}

async function fileRequest(path,options={}){
 const token=localStorage.getItem(TOKEN_KEY);
 const headers={...(options.headers||{})};

 if(token)headers.Authorization='Bearer '+token;

 const response=await fetch(API_URL+path,{...options,headers});

 if(!response.ok){
  let message='File request failed.';
  try{
   const data=await response.json();
   message=data.error||message;
  }catch{}
  throw new Error(message);
 }

 return response;
}

function formatBytes(bytes){
 if(!bytes)return '0 B';
 const units=['B','KB','MB','GB'];
 const i=Math.min(Math.floor(Math.log(bytes)/Math.log(1024)),3);
 return `${(bytes/Math.pow(1024,i)).toFixed(i===0?0:1)} ${units[i]}`;
}

function profileBackground(profile){
 if(profile.background_mode==='gradient'&&profile.is_premium){
  return profile.background_gradient||starter.background_gradient;
 }
 return profile.background||starter.background;
}

function App(){
 const initialRedirect=new URLSearchParams(location.search).get('p');
 if(initialRedirect)history.replaceState({},'',initialRedirect);

 const [session,setSession]=useState(null);
 const [profile,setProfile]=useState(null);
 const [page,setPage]=useState(slug());
 const [mode,setMode]=useState(slug()?'public':'home');
 const [tab,setTab]=useState('profile');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [username,setUsername]=useState('');
 const [displayName,setDisplayName]=useState('');
 const [isSignup,setIsSignup]=useState(true);
 const [publicProfile,setPublicProfile]=useState(null);

 // Community counter: starts at 13,947 until the Worker returns its total.
 const [userCount,setUserCount]=useState(13947);

 useEffect(()=>{
  let active=true;

  api('/stats')
   .then(data=>{
    if(active&&typeof data.userCount==='number'){
     setUserCount(data.userCount);
    }
   })
   .catch(error=>console.error('Could not load SKIT user count:',error));

  return ()=>{active=false};
 },[]);

 useEffect(()=>{
  const onPop=()=>{
   const current=slug();
   setPage(current);
   setMode(current?'public':'home');
  };

  window.addEventListener('popstate',onPop);

  const token=localStorage.getItem(TOKEN_KEY);

  if(token){
   api('/me')
    .then(data=>{
     setSession({user:data.user});
     setProfile({
      ...starter,
      ...data.profile,
      username:data.user.username,
      display_name:
       data.profile?.display_name&&
       data.profile.display_name!=='Your Name'
        ?data.profile.display_name
        :data.user.username
     });
    })
    .catch(()=>{
     localStorage.removeItem(TOKEN_KEY);
     setSession(null);
    });
  }

  return ()=>window.removeEventListener('popstate',onPop);
 },[]);

 useEffect(()=>{
  if(page&&mode==='public'){
   loadPublic(page);
  }
 },[page,mode]);

 async function loadPublic(name){
  try{
   setPublicProfile(null);

   const data=await api(
    '/profiles/'+encodeURIComponent(name.toLowerCase())
   );

   const loadedUsername=
    data.user?.username||
    data.username||
    data.profile?.username||
    name;

   setPublicProfile({
    ...starter,
    ...(data.profile||{}),
    username:loadedUsername,
    discord_servers:
     data.discord_servers||
     data.profile?.discord_servers||
     []
   });
  }catch(error){
   console.error('Failed to load public profile:',error);
   setPublicProfile(null);
  }
 }

 function go(path){
  history.pushState({},'',path);
  setPage(slug());
  setMode(path==='/'?'home':'public');
  window.scrollTo(0,0);
 }

 async function auth(e){
  e.preventDefault();
  setBusy(true);
  setNotice('');

  try{
   if(isSignup){
    if(!validUsername(username.toLowerCase())){
     throw Error('Username must be 3–20 characters: letters, numbers, underscores.');
    }
    if(password.length<8){
     throw Error('Password must be at least 8 characters.');
    }
   }

   const data=await api(isSignup?'/signup':'/login',{
    method:'POST',
    body:JSON.stringify(
     isSignup
      ?{username:username.toLowerCase(),email,password}
      :{email,password}
    )
   });

   localStorage.setItem(TOKEN_KEY,data.token);
   setSession({user:data.user});

   const me=isSignup?null:await api('/me');

   setProfile({
    ...starter,
    ...(me?.profile||{}),
    username:data.user.username,
    display_name:isSignup
     ?(displayName||data.user.username)
     :(me?.profile?.display_name||data.user.username)
   });

   if(isSignup){
    setUserCount(count=>count+1);
   }

   setNotice(isSignup?'Account created!':'Welcome back!');
   setMode('dashboard');
  }catch(err){
   setNotice(err.message||'Something went wrong.');
  }finally{
   setBusy(false);
  }
 }

 async function saveProfile(){
  if(!profile)return;

  setBusy(true);
  setNotice('');

  try{
   const data=await api('/profile',{
    method:'PUT',
    body:JSON.stringify({profile})
   });

   setProfile({...starter,...data.profile});
   setNotice('Your page is saved ✦');
  }catch(e){
   setNotice(e.message);
  }finally{
   setBusy(false);
  }
 }

 async function logout(){
  try{await api('/logout',{method:'POST'})}catch{}

  localStorage.removeItem(TOKEN_KEY);
  setSession(null);
  setProfile(null);
  setPublicProfile(null);
  go('/');
 }

 function update(k,v){
  setProfile(p=>({...p,[k]:v}));
 }

 const isOwner=!!session&&!!profile;

 if(page==='premium'||location.pathname==='/premium'){
  return <Premium onBack={()=>go('/')}/>;
 }

 if(mode==='public'){
  return <PublicPage profile={publicProfile} onBack={()=>go('/')}/>;
 }

 if(isOwner&&mode!=='editor'){
  return <Dashboard
   profile={profile}
   onEdit={()=>setMode('editor')}
   onView={()=>go('/'+profile.username)}
   onLogout={logout}
  />;
 }

 if(isOwner&&mode==='editor'){
  return <Editor
   profile={profile}
   update={update}
   save={saveProfile}
   busy={busy}
   notice={notice}
   tab={tab}
   setTab={setTab}
   onPreview={()=>go('/'+profile.username)}
   onLogout={logout}
   onPremium={()=>go('/premium')}
  />;
 }

 return <Home
  mode={mode}
  setMode={setMode}
  email={email}
  setEmail={setEmail}
  password={password}
  setPassword={setPassword}
  username={username}
  setUsername={setUsername}
  displayName={displayName}
  setDisplayName={setDisplayName}
  isSignup={isSignup}
  setIsSignup={setIsSignup}
  auth={auth}
  busy={busy}
  notice={notice}
  userCount={userCount}
 />;
}

function Home(p){
 return <main className="landing">
  <nav className="nav">
   <a className="wordmark" href="/">SKIT<span>✳</span></a>
   <div>
    <a href="#features">Features</a>
    <a href="#plans">Plans</a>
    <button className="button small" onClick={()=>p.setMode('auth')}>
     Sign in <ArrowUpRight size={15}/>
    </button>
   </div>
  </nav>

  <section className="hero">
   <div className="eyebrow"><Sparkles size={14}/> YOUR CORNER OF THE INTERNET</div>
   <h1>Your page.<br/><em>Your style.</em><br/>Your internet.</h1>
   <p className="hero-copy">A tiny home for everything you are. Make a page that feels like you, then share it with everyone.</p>
   <button className="button primary" onClick={()=>p.setMode('auth')}>
    Create your page <ArrowUpRight size={17}/>
   </button>

   {/* SKIT community counter */}
   <div className="user-counter">
    <div className="user-counter-number">
     {p.userCount.toLocaleString('en-US')}
    </div>
    <div className="user-counter-label">
     PEOPLE ARE ON SKIT ✳
    </div>
   </div>

   <div className="hero-foot">FREE TO START <span>✦</span> MADE TO BE YOURS</div>

   <div className="mock-window">
    <div className="mock-top"><span>● ● ●</span><span>skit21.github.io / yourname</span><span>↗</span></div>
    <div className="mock-profile">
     <div className="mock-avatar">✳</div>
     <h3>your name</h3>
     <p>just a person on the internet ✦</p>
     <div className="mock-link">instagram ↗</div>
     <div className="mock-link">my playlist ♫</div>
     <div className="mock-link">say hello ↗</div>
    </div>
   </div>
  </section>

  <section className="features" id="features">
   <div className="section-kicker">THE GOOD STUFF / 01</div>
   <h2>Everything in<br/><em>one little place.</em></h2>
   <div className="feature-grid">
    {[
     ['◈','Your own URL','A public profile at /yourname, made to share.'],
     ['✦','Make it yours','Custom colors, gradients, profile pictures and bios.'],
     ['♫','Music & links','Collect your favorite links and songs in one spot.'],
     ['⌘','Your people','Connect Discord servers and share your community.'],
     ['▤','File storage','Upload and manage your files in one place.']
    ].map(([i,t,d])=><article className="feature" key={t}>
     <span>{i}</span><h3>{t}</h3><p>{d}</p>
    </article>)}
   </div>
  </section>

  <section className="plans" id="plans">
   <div className="section-kicker">PICK YOUR VIBE / 02</div>
   <h2>Start free.<br/><em>Go bigger.</em></h2>
   <div className="plan-grid">
    <div className="plan">
     <div className="plan-name">FREE</div>
     <div className="price">$0</div>
     <p>Everything you need to get started.</p>
     <ul><li>1 GB storage</li><li>2 songs</li><li>3 links</li><li>Standard backgrounds</li></ul>
     <button className="button" onClick={()=>p.setMode('auth')}>Get started <ArrowUpRight size={15}/></button>
    </div>

    <div className="plan premium-plan">
     <div className="plan-name">✦ SKIT PREMIUM</div>
     <div className="price">More<span> room to be you.</span></div>
     <p>For the ones who want a little extra.</p>
     <ul>
      <li>5 GB storage</li><li>10 songs</li><li>15 links</li>
      <li>Discord integration</li><li>Custom gradient backgrounds</li>
     </ul>
     <button className="button primary" onClick={()=>p.setMode('auth')}>
      Create your page <ArrowUpRight size={15}/>
     </button>
    </div>
   </div>
  </section>

  <footer>
   <a className="wordmark" href="/">SKIT<span>✳</span></a>
   <span>YOUR PAGE. YOUR STYLE. YOUR INTERNET.</span>
  </footer>

  {p.mode==='auth'&&<AuthModal {...p}/>}
 </main>;
}

function AuthModal(p){
 return <div className="modal-shade">
  <form className="auth-card" onSubmit={p.auth}>
   <button type="button" className="close" onClick={()=>p.setMode('home')}><X/></button>
   <div className="eyebrow">✳ JOIN THE INTERNET AGAIN</div>
   <h2>{p.isSignup?'Make it yours.':'Welcome back.'}</h2>
   <p>{p.isSignup?'Create your free SKIT page.':'Sign in to edit your page.'}</p>

   {p.isSignup&&<>
    <label>USERNAME
     <input required value={p.username} onChange={e=>p.setUsername(e.target.value.toLowerCase())} placeholder="yourname" minLength="3" maxLength="20"/>
    </label>
    <label>DISPLAY NAME
     <input value={p.displayName} onChange={e=>p.setDisplayName(e.target.value)} placeholder="Your Name"/>
    </label>
   </>}

   <label>EMAIL
    <input type="email" required value={p.email} onChange={e=>p.setEmail(e.target.value)} placeholder="you@example.com"/>
   </label>
   <label>PASSWORD
    <input type="password" required minLength="8" value={p.password} onChange={e=>p.setPassword(e.target.value)} placeholder="At least 8 characters"/>
   </label>

   {p.notice&&<div className="notice">{p.notice}</div>}

   <button className="button primary full" disabled={p.busy}>
    {p.busy?'One sec…':p.isSignup?'Create account':'Sign in'} <ArrowUpRight size={16}/>
   </button>
   <button type="button" className="text-button" onClick={()=>p.setIsSignup(!p.isSignup)}>
    {p.isSignup?'Already have an account? Sign in':'New here? Create an account'}
   </button>
  </form>
 </div>;
}

// Keep your existing Topbar, Dashboard, Field, PanelTitle, MiniProfile,
// Editor, FileManager, DiscordManager, PublicPage and Premium components
// exactly as they are in your original App.jsx.

export default App;
