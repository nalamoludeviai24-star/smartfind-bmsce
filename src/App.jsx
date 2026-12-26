import{useEffect,useMemo,useState}from'react';import{supabase}from'./supabase';import{matches}from'./matching';import{PackageSearch,Search,Plus,LogOut,MapPin,CalendarDays,MessageCircle,Sparkles,ShieldCheck,ImagePlus}from'lucide-react';
const cats=['Electronics','ID Card','Wallet','Keys','Books','Clothing','Accessories','Other'],ok=e=>/^[^@]+@bmsce\.ac\.in$/i.test(e||''),date=d=>d?new Date(d).toLocaleDateString():'Date not provided';
export default function App(){const[sess,S]=useState(null),[ready,R]=useState(false),[mode,M]=useState('signin'),[email,E]=useState(''),[pass,P]=useState(''),[name,N]=useState(''),[note,Q]=useState(''),[items,I]=useState([]),[page,V]=useState('home'),[term,T]=useState(''),[kind,K]=useState('all'),[type,Y]=useState('lost'),[form,F]=useState({title:'',category:'Electronics',item_date:'',location:'',description:''}),[photo,H]=useState(null),[busy,B]=useState(false),[active,A]=useState(null),[msgs,G]=useState([]),[msg,Z]=useState(''),[threads,ST]=useState([]);
useEffect(()=>{if(!supabase){R(true);return}supabase.auth.getSession().then(({data})=>{S(data.session);R(true)});const{data:{subscription}}=supabase.auth.onAuthStateChange((_,s)=>S(s));return()=>subscription.unsubscribe()},[]);
useEffect(()=>{if(sess)load()},[sess]);useEffect(()=>{if(sess&&page==='inbox')loadThreads()},[sess,page]);async function load(){const{data,error}=await supabase.from('items').select('*').order('created_at',{ascending:false});if(error)Q(error.message);else I(data||[])}
async function auth(e){e.preventDefault();Q('');if(!ok(email))return Q('Use your @bmsce.ac.in email address.');B(true);const r=mode==='signup'?await supabase.auth.signUp({email,password:pass,options:{data:{full_name:name},emailRedirectTo:location.origin}}):await supabase.auth.signInWithPassword({email,password:pass});B(false);if(r.error)Q(r.error.message);else if(mode==='signup')Q('Check your BMSCE inbox to confirm your email, then sign in.')}
async function publish(e){e.preventDefault();B(true);let image_url=null;if(photo){const path=`${sess.user.id}/${Date.now()}-${photo.name}`;const r=await supabase.storage.from('item-photos').upload(path,photo);if(r.error){B(false);return Q(r.error.message)}image_url=supabase.storage.from('item-photos').getPublicUrl(path).data.publicUrl}const{error}=await supabase.from('items').insert({...form,item_type:type,user_id:sess.user.id,image_url});B(false);if(error)Q(error.message);else{Q('Report published for the BMSCE community.');F({title:'',category:'Electronics',item_date:'',location:'',description:''});H(null);await load();V('feed')}}
async function loadThreads(){
  const uid=sess.user.id;
  const {data:all,error}=await supabase.from('messages').select('*')
    .or(`sender_id.eq.${uid},recipient_id.eq.${uid}`)
    .order('created_at',{ascending:false});
  if(error){Q(error.message);return}
  const rows=all||[];
  if(!rows.length){ST([]);return}
  const itemIds=[...new Set(rows.map(m=>m.item_id).filter(Boolean))];
  const {data:itemRows}=itemIds.length
    ?await supabase.from('items').select('id,title,user_id').in('id',itemIds)
    :{data:[]};
  const itemMap=new Map((itemRows||[]).map(x=>[x.id,x]));
  const grouped=new Map();
  rows.forEach(m=>{
    const otherId=m.sender_id===uid?m.recipient_id:m.sender_id;
    const key=`${m.item_id}:${otherId}`;
    const item=itemMap.get(m.item_id);
    if(!grouped.has(key)){
      grouped.set(key,{
        item_id:m.item_id,
        title:item?.title||'Item conversation',
        owner_id:item?.user_id||null,
        other_user_id:otherId,
        other_name:m.sender_id===uid?'Other student':(m.sender_name||'Other student'),
        last_message:m.body,
        created_at:m.created_at
      });
    }else if(m.sender_id!==uid&&m.sender_name){
      grouped.get(key).other_name=m.sender_name;
    }
  });
  ST([...grouped.values()]);
}
async function loadConversation(target){
  const otherId=target.other_user_id;
  const {data,error}=await supabase.from('messages').select('*')
    .or(`and(sender_id.eq.${sess.user.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${sess.user.id})`)
    .eq('item_id',target.id)
    .order('created_at');
  if(error)Q(error.message);
  else G(data||[]);
}
async function contact(x){
  const target={...x,other_user_id:x.user_id};
  A(target);
  V('inbox');
  await loadConversation(target);
}
async function openThread(t){
  const target={id:t.item_id,title:t.title,user_id:t.owner_id,other_user_id:t.other_user_id,other_name:t.other_name};
  A(target);
  await loadConversation(target);
}
async function send(e){
  e.preventDefault();
  if(!msg.trim()||!active||!active.other_user_id)return;
  const senderName=sess.user.user_metadata?.full_name||
    sess.user.email?.split('@')[0]||'Student';
  const {error}=await supabase.from('messages').insert({
    sender_id:sess.user.id,
    recipient_id:active.other_user_id,
    item_id:active.id,
    sender_name:senderName,
    body:msg.trim()
  });
  if(error)Q(error.message);
  else{
    Z('');
    await loadConversation(active);
    await loadThreads();
  }
}
async function status(x){const st=x.status==='returned'?'open':'returned';const{error}=await supabase.from('items').update({status:st}).eq('id',x.id);if(error)Q(error.message);else{await load();A({...x,status:st})}}
const shown=useMemo(()=>items.filter(x=>(kind==='all'||x.item_type===kind)&&(page!=='mine'||x.user_id===sess?.user?.id)&&`${x.title} ${x.category} ${x.location} ${x.description}`.toLowerCase().includes(term.toLowerCase())),[items,kind,page,term,sess]);
if(!supabase)return <div className="center"><h1>Connect SmartFind to Supabase</h1><p>Copy .env.example to .env, add your project URL and anon key, then follow README.md.</p></div>;if(!ready)return <div className="center">Loading…</div>;
if(!sess)return <div className="auth"><section><b>▣ SmartFind <small>BMSCE</small></b><div><label>CAMPUS COMMUNITY</label><h1>Good things find their way <i>back home.</i></h1><p>Helping BMSCE students reconnect with lost belongings.</p></div></section><form onSubmit={auth}><b>▣ SmartFind <small>BMSCE</small></b><label>WELCOME TO SMARTFIND</label><h2>{mode==='signin'?'Welcome back':'Create your account'}</h2>{mode==='signup'&&<input placeholder="Full name" value={name} onChange={e=>N(e.target.value)} required/>}<input type="email" placeholder="you@bmsce.ac.in" value={email} onChange={e=>E(e.target.value)} required/><input type="password" placeholder="Password (min 6 characters)" minLength="6" value={pass} onChange={e=>P(e.target.value)} required/><button className="primary" disabled={busy}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'}</button>{note&&<p>{note}</p>}<p>{mode==='signin'?'New here?':'Already registered?'} <a onClick={()=>M(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create account':'Sign in'}</a></p><small>Verified @bmsce.ac.in accounts only</small></form></div>;
return <div><header><b onClick={()=>V('home')}>▣ SmartFind <small>BMSCE</small></b><nav>{[['home','Home'],['feed','Browse'],['report','Report item'],['mine','My reports'],['inbox','Inbox']].map(([p,l])=><button className={page===p?'active':''} onClick={()=>V(p)}>{l}</button>)}</nav><button onClick={()=>supabase.auth.signOut()}><LogOut size={17}/></button></header><main>{note&&<p className="notice" onClick={()=>Q('')}>{note} ×</p>}
{page==='home'&&<><section className="hero"><label>BMSCE CAMPUS COMMUNITY</label><h1>Lost something?<br/><i>Find it here.</i></h1><p>A smarter way to reconnect lost belongings with their owners across campus.</p><button className="primary" onClick={()=>V('report')}><Plus size={17}/> Report an item</button> <button onClick={()=>V('feed')}>Browse items</button><div className="stats"><span><b>{items.length}</b> Campus reports</span><span><b>{items.filter(x=>x.status==='returned').length}</b> Returned</span><span><b>{items.filter(x=>x.status==='open').length}</b> Still looking</span></div></section><h2>Recently reported</h2><Cards items={items.slice(0,3)} open={A} contact={contact} me={sess.user.id} status={status}/></>}
{['feed','mine'].includes(page)&&<><label> CAMPUS LISTINGS</label><h1>{page==='mine'?'My reports':'Browse items'}</h1><div className="toolbar"><div><Search/><input placeholder="Search item or location…" value={term} onChange={e=>T(e.target.value)}/></div><select value={kind} onChange={e=>K(e.target.value)}><option value="all">All reports</option><option value="lost">Lost</option><option value="found">Found</option></select></div><Cards items={shown} open={A} contact={contact} own={page==='mine'} me={sess.user.id} status={status}/></>}
{page==='report'&&<><label>MAKE A REPORT</label><h1>Report an item</h1><form className="report" onSubmit={publish}><div className="switch"><button type="button" className={type==='lost'?'chosen':''} onClick={()=>Y('lost')}>I lost something</button><button type="button" className={type==='found'?'chosen':''} onClick={()=>Y('found')}>I found something</button></div>{[['Item name','title'],['Location','location']].map(([l,k])=><label>{l}<input required value={form[k]} onChange={e=>F({...form,[k]:e.target.value})}/></label>)}<div className="two"><label>Category<select value={form.category} onChange={e=>F({...form,category:e.target.value})}>{cats.map(c=><option>{c}</option>)}</select></label><label>Date<input type="date" value={form.item_date} onChange={e=>F({...form,item_date:e.target.value})}/></label></div><label>Description<textarea required rows="4" value={form.description} onChange={e=>F({...form,description:e.target.value})}/></label><label className="upload"><ImagePlus/> {photo?photo.name:'Add photo (optional)'}<input type="file" accept="image/*" onChange={e=>H(e.target.files?.[0])}/></label><button className="primary" disabled={busy}>{busy?'Publishing…':'Publish report'}</button></form></>}
{page==='inbox'&&<>
  <label>PRIVATE MESSAGES</label>
  <h1>Inbox</h1>
  {!active?
    <section className="report" style={{maxWidth:'850px',width:'100%'}}>
      <h3>Your conversations</h3>
      {threads.length===0?<p>No conversations yet. Open Browse and select Contact on an item to start one.</p>:
        threads.map((t,i)=><button type="button" key={`${t.item_id}-${t.other_user_id}-${i}`}
          onClick={()=>openThread(t)}
          style={{display:'block',width:'100%',textAlign:'left',padding:'15px',margin:'5px 0',border:'1px solid #e0e8ee',borderRadius:'9px',background:'#f7fafc',color:'#19334a'}}>
          <b>{t.title}</b>
          <p style={{margin:'7px 0 3px'}}>Conversation with {t.other_name}</p>
          <small>{t.last_message||'No messages'}</small>
        </button>)}
    </section>:
    <section className="report" style={{maxWidth:'850px',width:'100%'}}>
      <button type="button" onClick={()=>{A(null);G([]);loadThreads()}}
        style={{justifySelf:'start',border:0,background:'none',color:'#176ba7',fontWeight:700,cursor:'pointer'}}>← All conversations</button>
      <h3>Item: {active.title}</h3>
      <p>Conversation with {active.other_name||'Other student'}</p>
      {msgs.length===0&&<p>No messages yet. Start the conversation below.</p>}
      {msgs.map((m,i)=><div className="bubble" key={m.id||i}>
        <b>{m.sender_id===sess.user.id?'You':m.sender_name||active.other_name||'Other student'}</b>
        <p>{m.body}</p>
        <small>{new Date(m.created_at).toLocaleString()}</small>
      </div>)}
      <form onSubmit={send} className="toolbar">
        <input value={msg} onChange={e=>Z(e.target.value)} placeholder="Write a message…"/>
        <button className="primary">Send</button>
      </form>
    </section>
  }
</>}
</main><footer>SmartFind BMSCE · Built for a more connected campus.</footer>
{active&&page!=='inbox'&&<div className="shade" onClick={()=>A(null)}><section className="modal" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>A(null)}>×</button>{active.image_url&&<img src={active.image_url}/>}<label>{active.item_type} · {active.status}</label><h2>{active.title}</h2><p>{active.description}</p><p><MapPin size={15}/> {active.location}　<CalendarDays size={15}/> {date(active.item_date)}</p><p>{active.category}</p>{active.user_id===sess.user.id?<button className="primary" onClick={()=>status(active)}>{active.status==='returned'?'Reopen report':'Mark as returned'}</button>:<button className="primary" onClick={()=>contact(active)}><MessageCircle size={16}/> Contact reporter</button>}<h3><Sparkles size={16}/> Suggested matches</h3>{matches(items,active).map(m=><p>{m.item.title} — {m.score}% text similarity</p>)}</section></div>}</div>}
function Cards({items,open,contact,own,me,status}){return <div className="cards">{items.map(x=><article onClick={()=>open(x)}>{x.image_url?<img src={x.image_url}/>:<div className="placeholder"><PackageSearch size={35}/></div>}<div><label className={x.item_type}>{x.item_type}</label><small>{x.status}</small><h3>{x.title}</h3><p>{x.category} · {x.location}</p><p><CalendarDays size={13}/> {date(x.item_date)}</p>{x.user_id===me?(own?<button onClick={e=>{e.stopPropagation();status(x)}}>{x.status==='returned'?'Reopen':'Mark returned'}</button>:<small>Your report</small>):<button onClick={e=>{e.stopPropagation();contact(x)}}><MessageCircle size={14}/> Contact</button>}</div></article>)}</div>}