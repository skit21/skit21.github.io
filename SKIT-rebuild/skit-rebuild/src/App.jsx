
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

 // SKIT community user counter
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

function Topbar({onLogout}){
 return <header className="topbar">
  <a className="wordmark" href="/">SKIT<span>✳</span></a>
  <button className="icon-button" onClick={onLogout} title="Log out"><LogOut size={17}/></button>
 </header>;
}

function Dashboard({profile,onEdit,onView,onLogout}){
 return <div className="app-shell">
  <Topbar onLogout={onLogout}/>
  <main className="dashboard">
   <div className="eyebrow">YOUR LITTLE CORNER / DASHBOARD</div>
   <h1>Hey, {profile.display_name||profile.username} <em>✳</em></h1>
   <p className="muted">Your page is yours. Make it feel like it.</p>

   <div className="dash-card">
    <div className="dash-avatar">
     {profile.avatar?<img src={profile.avatar} alt=""/>:profile.display_name?.[0]||'✳'}
    </div>
    <div className="dash-info">
     <h2>{profile.display_name}</h2>
     <p>@{profile.username}</p>
     <a href={'/'+profile.username} onClick={e=>{e.preventDefault();onView()}}>
      skit21.github.io/{profile.username} ↗
     </a>
    </div>
    <span className="status">● LIVE PREVIEW</span>
   </div>

   <div className="dash-actions">
    <button className="button primary" onClick={onEdit}><Settings size={16}/> Edit your page</button>
    <button className="button" onClick={onView}><Eye size={16}/> View public page</button>
   </div>

   <div className="dash-limits">
    <div><b>{profile.links?.length||0}/{profile.is_premium?15:3}</b><span>LINKS</span></div>
    <div><b>{profile.songs?.length||0}/{profile.is_premium?10:2}</b><span>SONGS</span></div>
    <div><b>{profile.is_premium?'5 GB':'1 GB'}</b><span>STORAGE</span></div>
   </div>
  </main>
 </div>;
}

function Field({label,children}){
 return <label className="field"><span>{label}</span>{children}</label>;
}

function PanelTitle({title,desc}){
 return <div className="panel-title"><h2>{title}</h2><p>{desc}</p></div>;
}

function MiniProfile({profile}){
 const background=profileBackground(profile);

 return <div className="mini-profile" style={{
  background,
  borderColor:profile.accent,
  fontFamily:profile.font||'inherit'
 }}>
  <div className="mini-avatar" style={{borderColor:profile.accent}}>
   {profile.avatar?<img src={profile.avatar} alt=""/>:profile.display_name?.[0]||'✳'}
  </div>
  <h3>{profile.display_name}</h3>
  <p>{profile.bio}</p>

  {profile.links?.map((l,i)=><a
   className="mini-link"
   key={i}
   href={l.url}
   target="_blank"
   rel="noreferrer"
   style={{borderColor:profile.accent,display:'block',color:'inherit',textDecoration:'none'}}
  >
   {l.title||l.url} ↗
  </a>)}

  {profile.songs?.map((song,i)=><div className="mini-music" key={i}>
   ♫ {song.title}
   {song.url&&/^https?:\/\//i.test(song.url)&&<audio controls preload="none" src={song.url}/>}
  </div>)}
 </div>;
}

function Editor({profile,update,save,busy,notice,tab,setTab,onPreview,onLogout,onPremium}){
 const [dismissed,setDismissed]=useState(()=>sessionStorage.getItem('skit-premium-dismissed')==='1');

 const limit=profile.is_premium?15:3;
 const songLimit=profile.is_premium?10:2;

 function patchLink(i,k,v){
  update('links',profile.links.map((l,n)=>n===i?{...l,[k]:v}:l));
 }

 function patchSong(i,k,v){
  update('songs',profile.songs.map((l,n)=>n===i?{...l,[k]:v}:l));
 }

 const tabs=[
  ['profile',User,'Profile'],
  ['links',LinkIcon,'Links'],
  ['music',Music2,'Music'],
  ['style',Palette,'Style'],
  ['files',HardDrive,'Files'],
  ['discord',Disc3,'Discord']
 ];

 return <div className="app-shell">
  <Topbar onLogout={onLogout}/>
  <main className="editor">
   <div className="editor-heading">
    <div>
     <div className="eyebrow">THE PAGE BUILDER / 03</div>
     <h1>Make it <em>you.</em></h1>
    </div>
    <button className="button" onClick={onPreview}><Eye size={15}/> Preview</button>
   </div>

   {!dismissed&&!profile.is_premium&&<div className="premium-banner">
    <button className="banner-x" onClick={()=>{sessionStorage.setItem('skit-premium-dismissed','1');setDismissed(true)}} aria-label="Dismiss"><X size={17}/></button>
    <div className="banner-tag"><Crown size={13}/> SKIT PREMIUM</div>
    <h3>Unlock more with Premium</h3>
    <p>5 GB storage · 10 songs · 15 links · Discord · gradients</p>
    <button className="banner-cta" onClick={onPremium}>GET PREMIUM <ArrowUpRight size={15}/></button>
   </div>}

   <div className="editor-layout">
    <aside className="side-tabs">
     {tabs.map(([id,Icon,label])=><button className={tab===id?'active':''} key={id} onClick={()=>setTab(id)}>
      <Icon size={16}/>{label}
      {id==='files'&&<span className="tab-premium"> </span>}
     </button>)}
    </aside>

    <section className="edit-panel">
     {tab==='profile'&&<>
      <PanelTitle title="Your profile" desc="The first thing people see."/>
      <Field label="DISPLAY NAME">
       <input value={profile.display_name} onChange={e=>update('display_name',e.target.value)} maxLength="40"/>
      </Field>
      <Field label="BIO">
       <textarea value={profile.bio} onChange={e=>update('bio',e.target.value)} maxLength="180" rows="3"/>
      </Field>
      <Field label="PROFILE IMAGE URL">
       <input value={profile.avatar} onChange={e=>update('avatar',e.target.value)} placeholder="https://…"/>
      </Field>
      <div className="field-hint">Paste a public image URL. You can also upload files in the Files tab.</div>
     </>}

     {tab==='links'&&<>
      <PanelTitle title="Your links" desc={`Add up to ${limit} links to your page.`}/>
      {(profile.links||[]).map((l,i)=><div className="repeat-card" key={i}>
       <div className="repeat-head">
        <span><GripVertical size={15}/> LINK {i+1}</span>
        <button className="icon-button" onClick={()=>update('links',profile.links.filter((_,n)=>n!==i))}><Trash2 size={15}/></button>
       </div>
       <Field label="TITLE"><input value={l.title} onChange={e=>patchLink(i,'title',e.target.value)}/></Field>
       <Field label="URL"><input value={l.url} onChange={e=>patchLink(i,'url',e.target.value)} placeholder="https://example.com"/></Field>
      </div>)}
      <button className="button add-button" disabled={profile.links.length>=limit} onClick={()=>update('links',[...profile.links,{title:'New link',url:'https://'}])}>
       <Plus size={16}/> Add a link <span>{profile.links.length}/{limit}</span>
      </button>
     </>}

     {tab==='music'&&<>
      <PanelTitle title="Your soundtrack" desc={`Add up to ${songLimit} songs. Use a public audio URL or an embed link.`}/>
      {(profile.songs||[]).map((s,i)=><div className="repeat-card" key={i}>
       <div className="repeat-head">
        <span><Music2 size={15}/> TRACK {i+1}</span>
        <button className="icon-button" onClick={()=>update('songs',profile.songs.filter((_,n)=>n!==i))}><Trash2 size={15}/></button>
       </div>
       <Field label="SONG TITLE"><input value={s.title} onChange={e=>patchSong(i,'title',e.target.value)}/></Field>
       <Field label="ARTIST"><input value={s.artist||''} onChange={e=>patchSong(i,'artist',e.target.value)}/></Field>
       <Field label="AUDIO / EMBED URL"><input value={s.url} onChange={e=>patchSong(i,'url',e.target.value)}/></Field>
      </div>)}
      <button className="button add-button" disabled={profile.songs.length>=songLimit} onClick={()=>update('songs',[...profile.songs,{title:'New song',artist:'',url:''}])}>
       <Plus size={16}/> Add a song <span>{profile.songs.length}/{songLimit}</span>
      </button>
     </>}

     {tab==='style'&&<>
      <PanelTitle title="Set the scene" desc="Pick the colors and vibe for your page."/>

      <Field label="BACKGROUND STYLE">
       <select
        value={profile.background_mode||'solid'}
        onChange={e=>{
         if(e.target.value==='gradient'&&!profile.is_premium){
          onPremium();
          return;
         }
         update('background_mode',e.target.value);
        }}
       >
        <option value="solid">Solid color</option>
        <option value="gradient">Gradient (Premium)</option>
       </select>
      </Field>

      {profile.background_mode==='gradient'&&profile.is_premium?<>
       <Field label="GRADIENT PRESET">
        <select value={profile.background_gradient||starter.background_gradient} onChange={e=>update('background_gradient',e.target.value)}>
         <option value="linear-gradient(135deg,#171326,#48316f,#bd79cf)">Purple dream</option>
         <option value="linear-gradient(135deg,#101827,#155e75,#67e8f9)">Ocean</option>
         <option value="linear-gradient(135deg,#2b102d,#9d174d,#f9a8d4)">Pink sunset</option>
         <option value="linear-gradient(135deg,#10251e,#166534,#86efac)">Forest</option>
         <option value="linear-gradient(135deg,#171717,#525252,#d4d4d4)">Silver</option>
         <option value="linear-gradient(135deg,#27120c,#9a3412,#fdba74)">Ember</option>
         <option value="linear-gradient(135deg,#111827,#3730a3,#a5b4fc)">Midnight</option>
        </select>
       </Field>
       <div className="style-preview" style={{background:profile.background_gradient,color:'#fff',borderColor:profile.accent}}>
        <span>✳ GRADIENT PREVIEW</span>
        <h3>{profile.display_name}</h3>
        <p>{profile.bio}</p>
       </div>
      </>:<>
       <Field label="BACKGROUND COLOR">
        <div className="color-row">
         <input type="color" value={profile.background} onChange={e=>update('background',e.target.value)}/>
         <code>{profile.background}</code>
        </div>
       </Field>
       {!profile.is_premium&&<div className="locked-note"><Crown size={17}/> Custom gradient backgrounds are a Premium feature.<button onClick={onPremium}>Get Premium ↗</button></div>}
      </>}

      <Field label="ACCENT COLOR">
       <div className="color-row">
        <input type="color" value={profile.accent} onChange={e=>update('accent',e.target.value)}/>
        <code>{profile.accent}</code>
       </div>
      </Field>

      <Field label="FONT">
       <select value={profile.font} onChange={e=>update('font',e.target.value)}>
        <option>Space Grotesk</option><option>Arial</option><option>Georgia</option><option>Courier New</option>
       </select>
      </Field>

      <div className="style-preview" style={{background:profileBackground(profile),color:'#fff',borderColor:profile.accent}}>
       <span style={{color:profile.accent}}>✳ YOUR PAGE PREVIEW</span>
       <h3>{profile.display_name}</h3><p>{profile.bio}</p>
      </div>
     </>}

     {tab==='files'&&<FileManager profile={profile} onPremium={onPremium}/>}

     {tab==='discord'&&<DiscordManager profile={profile} onPremium={onPremium}/>}
    </section>

    <aside className="live-preview">
     <div className="preview-label"><span>LIVE PREVIEW</span><span>↗</span></div>
     <MiniProfile profile={profile}/>
     <div className="preview-url">skit21.github.io/{profile.username}</div>
    </aside>
   </div>

   <div className="savebar">
    {notice&&<span className="save-notice">{notice}</span>}
    <button className="button primary" onClick={save} disabled={busy}>
     <Save size={15}/>{busy?'Saving…':'Save changes'}
    </button>
   </div>
  </main>
 </div>;
}

function FileManager({profile,onPremium}){
 const [files,setFiles]=useState([]);
 const [used,setUsed]=useState(0);
 const [loading,setLoading]=useState(true);
 const [uploading,setUploading]=useState(false);
 const [message,setMessage]=useState('');
 const [refresh,setRefresh]=useState(0);

 const limit=profile.is_premium?5*1024*1024*1024:1024*1024*1024;

 useEffect(()=>{
  let active=true;

  async function load(){
   setLoading(true);
   try{
    const data=await api('/files');
    if(!active)return;
    setFiles(data.files||[]);
    setUsed(Number(data.used||data.storage_used||0));
   }catch(e){
    if(active)setMessage(e.message);
   }finally{
    if(active)setLoading(false);
   }
  }

  load();
  return ()=>{active=false};
 },[refresh]);

 async function upload(e){
  const selected=Array.from(e.target.files||[]);
  e.target.value='';
  if(!selected.length)return;

  setMessage('');
  setUploading(true);

  try{
   for(const file of selected){
    if(file.size>100*1024*1024){
     throw Error(`${file.name} is larger than the 100 MB per-file limit.`);
    }

    const response=await fileRequest('/files',{
     method:'POST',
     headers:{
      'Content-Type':file.type||'application/octet-stream',
      'X-Filename':encodeURIComponent(file.name)
     },
     body:file
    });

    if(!response.ok)throw Error('Upload failed for '+file.name);
   }

   setMessage('Upload complete!');
   setRefresh(v=>v+1);
  }catch(err){
   setMessage(err.message);
  }finally{
   setUploading(false);
  }
 }

 async function download(file){
  try{
   const id=file.id||file.file_id;
   const response=await fileRequest('/files/'+encodeURIComponent(id));
   const blob=await response.blob();
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');
   a.href=url;
   a.download=file.filename||file.name||'download';
   document.body.appendChild(a);
   a.click();
   a.remove();
   URL.revokeObjectURL(url);
  }catch(e){
   setMessage(e.message);
  }
 }

 async function remove(file){
  if(!window.confirm(`Delete ${file.filename||file.name||'this file'}?`))return;

  try{
   const id=file.id||file.file_id;
   await fileRequest('/files/'+encodeURIComponent(id),{method:'DELETE'});
   setFiles(current=>current.filter(f=>(f.id||f.file_id)!==id));
   setUsed(current=>Math.max(0,current-Number(file.size||0)));
   setMessage('File deleted.');
  }catch(e){
   setMessage(e.message);
  }
 }

 return <div>
  <PanelTitle title="Your files" desc="Upload and manage your stored files."/>

  <div className="storage-card">
   <div className="storage-top">
    <HardDrive size={20}/>
    <div><b>{formatBytes(used)} used</b><span> of {profile.is_premium?'5 GB':'1 GB'}</span></div>
   </div>
   <div className="storage-track">
    <div style={{width:Math.min(100,used/limit*100)+'%'}}/>
   </div>
   <div className="field-hint">{profile.is_premium?'Premium storage':'Free storage'} · 100 MB maximum per file</div>
  </div>

  {!profile.is_premium&&<div className="locked-note">
   <Crown size={17}/> Upgrade to Premium for 5 GB of storage.
   <button onClick={onPremium}>Get Premium ↗</button>
  </div>}

  <label className="button upload-button">
   <Upload size={16}/>{uploading?'Uploading…':'Choose files to upload'}
   <input type="file" multiple hidden disabled={uploading} onChange={upload}/>
  </label>

  {message&&<div className="notice">{message}</div>}

  <div className="files-heading">
   <h3>Your uploads</h3>
   <button className="icon-button" title="Refresh files" onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={16}/></button>
  </div>

  {loading?<p className="muted">Loading files…</p>:
   files.length===0?<p className="muted">No files uploaded yet.</p>:
   <div className="file-list">
    {files.map((file,i)=><div className="file-row" key={file.id||file.file_id||i}>
     <File size={19}/>
     <div className="file-info">
      <b>{file.filename||file.name||'Untitled file'}</b>
      <span>{formatBytes(Number(file.size||0))}</span>
     </div>
     <button className="icon-button" title="Download" onClick={()=>download(file)}><Download size={16}/></button>
     <button className="icon-button" title="Delete" onClick={()=>remove(file)}><Trash2 size={16}/></button>
    </div>)}
   </div>
  }
 </div>;
}

function DiscordManager({profile,onPremium}){
 const [servers,setServers]=useState(profile.discord_servers||[]);
 const [loading,setLoading]=useState(false);
 const [message,setMessage]=useState('');

 async function loadServers(){
  setLoading(true);
  setMessage('');

  try{
   const data=await api('/discord/servers');
   setServers(data.servers||[]);
  }catch(e){
   setMessage(e.message);
  }finally{
   setLoading(false);
  }
 }

 useEffect(()=>{
  if(profile.is_premium)loadServers();
 },[]);

 async function connect(){
  setLoading(true);
  setMessage('');

  try{
   const data=await api('/discord/connect',{method:'POST'});
   if(!data.url)throw Error('The server did not return a Discord authorization link.');
   location.href=data.url;
  }catch(e){
   setMessage(e.message);
   setLoading(false);
  }
 }

 async function removeServer(server){
  const id=server.guild_id||server.id;
  if(!id)return;

  if(!window.confirm(`Remove ${server.name||'this server'} from your profile?`))return;

  try{
   await api('/discord/servers/'+encodeURIComponent(id),{method:'DELETE'});
   setServers(current=>current.filter(s=>(s.guild_id||s.id)!==id));
   setMessage('Server removed.');
  }catch(e){
   setMessage(e.message);
  }
 }

 if(!profile.is_premium){
  return <div>
   <PanelTitle title="Your community" desc="Connect Discord servers to your SKIT profile."/>
   <div className="locked-note">
    <Lock size={17}/> Discord integration is a Premium feature.
    <button onClick={onPremium}>Get Premium ↗</button>
   </div>
  </div>;
 }

 return <div>
  <PanelTitle title="Your community" desc="Connect Discord servers to your SKIT profile."/>

  <div className="discord-connect-card">
   <div className="discord-icon"><Disc3 size={27}/></div>
   <div>
    <h3>Connect a Discord server</h3>
    <p>Authorize the SKIT bot to add a server to your public profile.</p>
   </div>
   <button className="button primary" onClick={connect} disabled={loading}>
    <Plus size={16}/> Add server
   </button>
  </div>

  <div className="files-heading">
   <h3>Connected servers</h3>
   <button className="icon-button" onClick={loadServers} title="Refresh"><RefreshCw size={16}/></button>
  </div>

  {message&&<div className="notice">{message}</div>}

  {loading?<p className="muted">Loading…</p>:
   servers.length===0?<p className="muted">No Discord servers connected yet.</p>:
   <div className="file-list">
    {servers.map((server,i)=>{
     const id=server.guild_id||server.id;
     return <div className="file-row" key={id||i}>
      {server.icon?
       <img className="server-icon" src={`https://cdn.discordapp.com/icons/${id}/${server.icon}.png`} alt=""/>:
       <div className="server-placeholder"><Server size={18}/></div>
      }
      <div className="file-info">
       <b>{server.name||'Discord server'}</b>
       <span>{server.member_count?`${server.member_count} members`:'Connected to SKIT'}</span>
      </div>
      <button className="icon-button" title="Remove server" onClick={()=>removeServer(server)}><Trash2 size={16}/></button>
     </div>;
    })}
   </div>
  }
 </div>;
}

function PublicPage({profile,onBack}){
 if(!profile)return <div className="not-found">
  <a className="wordmark" href="/">SKIT✳</a>
  <h1>Loading page…</h1>
  <p>If this takes too long, the profile could not be loaded.</p>
  <button className="button" onClick={onBack}>Go home</button>
 </div>;

 const background=profileBackground(profile);

 return <div className="public-wrap" style={{background,fontFamily:profile.font||'inherit'}}>
  <div className="public-top">
   <a className="wordmark" href="/">SKIT<span>✳</span></a>
   <span>YOUR PAGE. YOUR STYLE.</span>
  </div>

  <main className="public-card" style={{borderColor:profile.accent}}>
   <MiniProfile profile={profile}/>

   {profile.discord_server&&<a className="public-extra" href={profile.discord_server} target="_blank" rel="noreferrer">Join my Discord ↗</a>}

   {profile.discord_servers?.map((server,i)=>{
    const id=server.guild_id||server.id;
    return <div className="public-extra" key={id||i}>
     {server.icon&&<img className="server-icon" src={`https://cdn.discordapp.com/icons/${id}/${server.icon}.png`} alt=""/>}
     {server.name||'Discord server'}
    </div>;
   })}

   <div className="public-footer">MADE WITH <b>SKIT ✳</b></div>
  </main>
 </div>;
}

function Premium({onBack}){
 return <div className="not-found">
  <a className="wordmark" href="/">SKIT✳</a>
  <div className="eyebrow"><Crown size={14}/> SKIT PREMIUM</div>
  <h1>More room<br/><em>to be you.</em></h1>
  <p>5 GB storage · 10 songs · 15 links · Discord integration · Gradient backgrounds.</p>
  <div className="notice wide">
   Premium checkout isn't connected yet. Add a payment provider and secure server-side checkout before accepting payments.
  </div>
  <button className="button" onClick={onBack}>Back to your page</button>
 </div>;
}

export default App;
