
import React,{useEffect,useState} from 'react';
import {Sparkles,ArrowUpRight,Plus,Trash2,GripVertical,Music2,Link as LinkIcon,Palette,Disc3,LogOut,User,Settings,Crown,X,Save,Eye} from 'lucide-react';

const API_URL='https://skit-api.gaygaygaygaybpoiii.workers.dev';
const TOKEN_KEY='skit-auth-token';

const FREE={storage:'1 GB',songs:2,links:3,discord:false};
const PREMIUM={storage:'5 GB',songs:10,links:15,discord:true};

const starter={
 username:'',
 display_name:'Your Name',
 bio:'welcome to my little corner of the internet ✦',
 avatar:'',
 background:'#171326',
 accent:'#c49cff',
 font:'Space Grotesk',
 links:[{title:'My socials',url:'https://example.com'}],
 songs:[],
 discord_name:'',
 discord_server:'',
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
 const headers={'Content-Type':'application/json',...(options.headers||{})};

 if(token) headers.Authorization='Bearer '+token;

 const response=await fetch(API_URL+path,{
  ...options,
  headers
 });

 let data={};
 try{data=await response.json()}catch{}

 if(!response.ok){
  throw new Error(data.error||'Something went wrong.');
 }

 return data;
}

function App(){
 const initialRedirect=new URLSearchParams(location.search).get('p');
 if(initialRedirect) history.replaceState({},'',initialRedirect);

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
  username: data.user.username,
  display_name:
    data.profile?.display_name &&
    data.profile.display_name !== 'Your Name'
      ? data.profile.display_name
      : data.user.username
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
  if(page&&mode==='public') loadPublic(page);
 },[page,mode]);

 async function loadPublic(name){
  try{
   const data=await api('/profiles/'+encodeURIComponent(name.toLowerCase()));
   setPublicProfile({...starter,...data.profile,username:data.user.username});
  }catch{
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
      ?{
        username:username.toLowerCase(),
        email,
        password
       }
      :{email,password}
    )
   });

   localStorage.setItem(TOKEN_KEY,data.token);
   setSession({user:data.user});

   if(isSignup){
    setProfile({
     ...starter,
     username:data.user.username,
     display_name:displayName||data.user.username
    });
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
  try{
   await api('/logout',{method:'POST'});
  }catch{}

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
  return <PublicPage
   profile={publicProfile}
   onBack={()=>go('/')}
   onEdit={()=>setMode('editor')}
  />;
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
  onStart={()=>setMode('auth')}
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
 />;
}

function Home(props){
 const p=props;

 return <main className="landing">
  <nav className="nav">
   <a className="wordmark" href="/">SKIT<span>✳</span></a>
   <div>
    <a href="#features">Features</a>
    <a href="#plans">Plans</a>
    <button className="button small" onClick={()=>p.setMode('auth')}>Sign in <ArrowUpRight size={15}/></button>
   </div>
  </nav>

  <section className="hero">
   <div className="eyebrow"><Sparkles size={14}/> YOUR CORNER OF THE INTERNET</div>
   <h1>Your page.<br/><em>Your style.</em><br/>Your internet.</h1>
   <p className="hero-copy">A tiny home for everything you are. Make a page that feels like you, then share it with everyone.</p>
   <button className="button primary" onClick={()=>p.setMode('auth')}>Create your page <ArrowUpRight size={17}/></button>
   <div className="hero-foot">FREE TO START <span>✦</span> MADE TO BE YOURS</div>

   <div className="mock-window">
    <div className="mock-top"><span>● ● ●</span><span>skit.github.io / yourname</span><span>↗</span></div>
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
     ['✦','Make it yours','Custom colors, backgrounds, profile pictures and bios.'],
     ['♫','Music & links','Collect your favorite links and songs in one spot.'],
     ['⌘','Your people','Add Discord details and let people find your community.']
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
     <ul><li>1 GB storage</li><li>2 songs</li><li>3 links</li><li>Profile themes</li></ul>
     <button className="button" onClick={()=>p.setMode('auth')}>Get started <ArrowUpRight size={15}/></button>
    </div>

    <div className="plan premium-plan">
     <div className="plan-name">✦ SKIT PREMIUM</div>
     <div className="price">More<span> room to be you.</span></div>
     <p>For the ones who want a little extra.</p>
     <ul><li>5 GB storage</li><li>10 songs</li><li>15 links</li><li>Discord integration</li></ul>
     <button className="button primary" onClick={()=>p.setMode('auth')}>Create your page <ArrowUpRight size={15}/></button>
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

function Dashboard({profile,onEdit,onView,onLogout}){
 return <div className="app-shell">
  <Topbar onLogout={onLogout}/>
  <main className="dashboard">
   <div className="eyebrow">YOUR LITTLE CORNER / DASHBOARD</div>
   <h1>Hey, {profile.display_name||profile.username} <em>✳</em></h1>
   <p className="muted">Your page is yours. Make it feel like it.</p>

   <div className="dash-card">
    <div className="dash-avatar">{profile.avatar?<img src={profile.avatar}/>:profile.display_name?.[0]||'✳'}</div>
    <div className="dash-info">
     <h2>{profile.display_name}</h2>
     <p>@{profile.username}</p>
     <a href={'/'+profile.username} onClick={e=>{e.preventDefault();onView()}}>skit.github.io/{profile.username} ↗</a>
    </div>
    <span className="status">● LIVE PREVIEW</span>
   </div>

   <div className="dash-actions">
    <button className="button primary" onClick={onEdit}><Settings size={16}/> Edit your page</button>
    <button className="button" onClick={onView}><Eye size={16}/> View public page</button>
   </div>

   <div className="dash-limits">
    <div><b>{profile.links?.length||0}/ {profile.is_premium?15:3}</b><span>LINKS</span></div>
    <div><b>{profile.songs?.length||0}/ {profile.is_premium?10:2}</b><span>SONGS</span></div>
    <div><b>{profile.is_premium?'5 GB':'1 GB'}</b><span>STORAGE</span></div>
   </div>
  </main>
 </div>;
}

function Topbar({onLogout}){
 return <header className="topbar">
  <a className="wordmark" href="/">SKIT<span>✳</span></a>
  <button className="icon-button" onClick={onLogout} title="Log out"><LogOut size={17}/></button>
 </header>;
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

 return <div className="app-shell">
  <Topbar onLogout={onLogout}/>
  <main className="editor">
   <div className="editor-heading">
    <div><div className="eyebrow">THE PAGE BUILDER / 03</div><h1>Make it <em>you.</em></h1></div>
    <button className="button" onClick={onPreview}><Eye size={15}/> Preview</button>
   </div>

   {!dismissed&&!profile.is_premium&&<div className="premium-banner">
    <button className="banner-x" onClick={()=>{sessionStorage.setItem('skit-premium-dismissed','1');setDismissed(true)}} aria-label="Dismiss"><X size={17}/></button>
    <div className="banner-tag"><Crown size={13}/> SKIT PREMIUM</div>
    <h3>Unlock more with Premium</h3>
    <p>5 GB storage · 10 songs · 15 links · Discord</p>
    <button className="banner-cta" onClick={onPremium}>GET PREMIUM <ArrowUpRight size={15}/></button>
   </div>}

   <div className="editor-layout">
    <aside className="side-tabs">
     {[
      ['profile',User,'Profile'],
      ['links',LinkIcon,'Links'],
      ['music',Music2,'Music'],
      ['style',Palette,'Style'],
      ['discord',Disc3,'Discord']
     ].map(([id,Icon,label])=><button className={tab===id?'active':''} key={id} onClick={()=>setTab(id)}>
      <Icon size={16}/>{label}
     </button>)}
    </aside>

    <section className="edit-panel">
     {tab==='profile'&&<>
      <PanelTitle title="Your profile" desc="The first thing people see."/>
      <Field label="DISPLAY NAME"><input value={profile.display_name} onChange={e=>update('display_name',e.target.value)} maxLength="40"/></Field>
      <Field label="BIO"><textarea value={profile.bio} onChange={e=>update('bio',e.target.value)} maxLength="180" rows="3"/></Field>
      <Field label="PROFILE IMAGE URL"><input value={profile.avatar} onChange={e=>update('avatar',e.target.value)} placeholder="https://…"/></Field>
      <div className="field-hint">Paste a public image URL. File uploads can be enabled with storage.</div>
     </>}

     {tab==='links'&&<>
      <PanelTitle title="Your links" desc={`Add up to ${limit} links to your page.`}/>
      {profile.links.map((l,i)=><div className="repeat-card" key={i}>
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
      {profile.songs.map((s,i)=><div className="repeat-card" key={i}>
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
      <Field label="BACKGROUND COLOR">
       <div className="color-row">
        <input type="color" value={profile.background} onChange={e=>update('background',e.target.value)}/>
        <code>{profile.background}</code>
       </div>
      </Field>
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
      <div className="style-preview" style={{background:profile.background,color:'#fff',borderColor:profile.accent}}>
       <span style={{color:profile.accent}}>✳ YOUR PAGE PREVIEW</span>
       <h3>{profile.display_name}</h3><p>{profile.bio}</p>
      </div>
     </>}

     {tab==='discord'&&<>
      <PanelTitle title="Your community" desc="Add your Discord details to help people find you."/>
      {!profile.is_premium&&<div className="locked-note">
       <Crown size={17}/> Discord integration is a Premium feature.
       <button onClick={onPremium}>Get Premium ↗</button>
      </div>}
      <Field label="DISCORD USERNAME"><input disabled={!profile.is_premium} value={profile.discord_name} onChange={e=>update('discord_name',e.target.value)} placeholder="yourname"/></Field>
      <Field label="INVITE LINK"><input disabled={!profile.is_premium} value={profile.discord_server} onChange={e=>update('discord_server',e.target.value)} placeholder="https://discord.gg/…"/></Field>
     </>}
    </section>

    <aside className="live-preview">
     <div className="preview-label"><span>LIVE PREVIEW</span><span>↗</span></div>
     <MiniProfile profile={profile}/>
     <div className="preview-url">skit.github.io/{profile.username}</div>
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

function Field({label,children}){
 return <label className="field"><span>{label}</span>{children}</label>;
}

function PanelTitle({title,desc}){
 return <div className="panel-title"><h2>{title}</h2><p>{desc}</p></div>;
}

function MiniProfile({profile}){
 return <div className="mini-profile" style={{background:profile.background,borderColor:profile.accent}}>
  <div className="mini-avatar" style={{borderColor:profile.accent}}>
   {profile.avatar?<img src={profile.avatar}/>:profile.display_name?.[0]||'✳'}
  </div>
  <h3>{profile.display_name}</h3>
  <p>{profile.bio}</p>
  {profile.links?.map((l,i)=><a className="mini-link" key={i} href={l.url} target="_blank" rel="noreferrer" style={{borderColor:profile.accent,display:'block',color:'inherit',textDecoration:'none'}}>
   {l.title||l.url} ↗
  </a>)}
  {profile.songs?.map((song,i)=><div className="mini-music" key={i}>
   ♫ {song.title}
   {song.url&&/^https?:\/\//i.test(song.url)&&<audio controls preload="none" src={song.url}/>}
  </div>)}
 </div>;
}

function PublicPage({profile,onBack,onEdit}){
 if(!profile)return <div className="not-found">
  <a className="wordmark" href="/">SKIT✳</a>
  <h1>Page not found.</h1>
  <p>This little corner of the internet doesn't exist yet.</p>
  <button className="button" onClick={onBack}>Go home</button>
 </div>;

 return <div className="public-wrap" style={{background:profile.background,fontFamily:profile.font||'inherit'}}>
  <div className="public-top">
   <a className="wordmark" href="/">SKIT<span>✳</span></a>
   <span>YOUR PAGE. YOUR STYLE.</span>
  </div>
  <main className="public-card" style={{borderColor:profile.accent}}>
   <MiniProfile profile={profile}/>
   {profile.discord_server&&<a className="public-extra" href={profile.discord_server} target="_blank" rel="noreferrer">Join my Discord ↗</a>}
   <div className="public-footer">MADE WITH <b>SKIT ✳</b></div>
  </main>
 </div>;
}

function Premium({onBack}){
 return <div className="not-found">
  <a className="wordmark" href="/">SKIT✳</a>
  <div className="eyebrow"><Crown size={14}/> SKIT PREMIUM</div>
  <h1>More room<br/><em>to be you.</em></h1>
  <p>5 GB storage · 10 songs · 15 links · Discord integration.</p>
  <div className="notice wide">Premium checkout isn't connected yet. Add a payment provider and server-side checkout endpoint before accepting payments.</div>
  <button className="button" onClick={onBack}>Back to your page</button>
 </div>;
}

export default App;

