/* Tech Você Financeiro – conexão com Supabase (login, banco compartilhado em tempo real e comprovantes) */
(()=>{
const cfg=window.TV_SUPABASE||(()=>{try{return JSON.parse(localStorage.getItem("tv-sb-config")||"null")}catch(e){return null}})()||null;
let readyRes;const ready=new Promise(r=>readyRes=r);
const D={};const subs=new Set();const notify=()=>subs.forEach(f=>{try{f()}catch(e){}});
let sb=null,user=null;
const css=`#tvlog{position:fixed;inset:0;z-index:50;background:#1a0f1f;display:grid;place-items:center;padding:16px}#tvlog form{background:#241629;border-radius:12px;padding:24px;width:min(400px,100%);display:grid;gap:12px;color:#fff;font:15px Inter,system-ui,sans-serif}#tvlog h2{margin:0;font:500 22px "Inter Tight",Inter,sans-serif}#tvlog input{font:16px Inter;background:#2f1e35;color:#fff;border:1px solid #3d2a44;border-radius:8px;padding:10px;min-height:44px;width:100%}#tvlog button{background:#ff8fa3;color:#1a0f1f;border:0;border-radius:8px;min-height:44px;font:600 15px Inter;cursor:pointer}#tvlog p{margin:0;color:#bfb0c9;font-size:13px}#tvlog .err{color:#ff8fa3}#tvuser{position:fixed;top:8px;right:12px;z-index:40;font:12px Inter,sans-serif;color:#bfb0c9}#tvuser button{background:none;border:1px solid #3d2a44;color:#bfb0c9;border-radius:6px;padding:3px 8px;margin-left:6px;cursor:pointer}`;
function overlay(html,onsubmit){let o=document.getElementById("tvlog");if(!o){const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);o=document.createElement("div");o.id="tvlog";document.body.appendChild(o)}
  o.innerHTML=`<form>${html}</form>`;o.querySelector("form").onsubmit=async e=>{e.preventDefault();const m=o.querySelector(".msg");try{m&&(m.textContent="Aguarde…",m.className="msg");await onsubmit(Object.fromEntries(new FormData(e.target)))}catch(err){if(m){m.textContent=err.message||String(err);m.className="msg err"}}}}
function setupForm(){overlay(`<h2>Conectar ao banco de dados</h2><p>Cole a URL do projeto e a chave pública (anon) do Supabase. Fica salvo neste navegador.</p><input name="url" placeholder="https://xxxx.supabase.co" required><input name="key" placeholder="chave anon (eyJ...)" required><button>Salvar</button><p class="msg"></p>`,
  async f=>{localStorage.setItem("tv-sb-config",JSON.stringify({url:f.url.trim(),key:f.key.trim()}));location.reload()})}
function loginForm(){overlay(`<h2>Financeiro Tech Você</h2><p>Entre com o e-mail e a senha cadastrados.</p><input name="email" type="email" placeholder="e-mail" autocomplete="username" required><input name="pw" type="password" placeholder="senha" autocomplete="current-password" required><button>Entrar</button><p class="msg"></p>`,
  async f=>{const{data,error}=await sb.auth.signInWithPassword({email:f.email,password:f.pw});if(error)throw new Error("E-mail ou senha incorretos.");await start(data.user)})}
async function loadAll(){let from=0;for(;;){const{data,error}=await sb.from("docs").select("path,data").range(from,from+999);if(error)throw error;for(const r of data)D[r.path]=r.data;if(data.length<1000)break;from+=1000}}
async function start(u){user=u;document.getElementById("tvlog")?.remove();
  const b=document.createElement("div");b.id="tvuser";b.innerHTML=`<span></span><button>Sair</button>`;b.querySelector("span").textContent=u.email;b.querySelector("button").onclick=async()=>{await sb.auth.signOut();location.reload()};document.body.appendChild(b);
  await loadAll();
  sb.channel("docs").on("postgres_changes",{event:"*",schema:"public",table:"docs"},p=>{if(p.eventType==="DELETE")delete D[p.old.path];else D[p.new.path]=p.new.data;notify()}).subscribe();
  readyRes();notify();if(window.__setReal&&D["historico/real"])window.__setReal(D["historico/real"].rows||[])}
const colOf=p=>p.split("/").slice(0,-1).join("/");
const snap=(id,d)=>({id,exists:d!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}});
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=x=>JSON.parse(JSON.stringify(x));
async function put(p,d){D[p]=d;notify();const{error}=await sb.from("docs").upsert({path:p,collection:colOf(p),data:d,updated_at:new Date().toISOString()});if(error)throw{code:"unavailable",message:error.message}}
function doc(p){const id=p.split("/").pop();return{id,path:p,get:async()=>{await ready;return snap(id,D[p])},
  set:async d=>{await ready;await put(p,clone(d))},update:async d=>{await ready;if(!D[p])throw{code:"invalid_argument"};const n={...D[p],...clone(d)};for(const k in n)if(n[k]===null&&d[k]===null)n[k]=null;await put(p,n)},
  delete:async()=>{await ready;delete D[p];notify();const{error}=await sb.from("docs").delete().eq("path",p);if(error)throw{code:"unavailable"}},
  onSnapshot(n){const f=()=>n(snap(id,D[p]));ready.then(()=>{subs.add(f);f()});return()=>subs.delete(f)},collection:c=>coll(p+"/"+c)}}
function coll(p,fl=[]){const depth=p.split("/").length+1;const list=()=>Object.keys(D).filter(k=>k.startsWith(p+"/")&&k.split("/").length===depth).filter(k=>fl.every(({f,op,v})=>op==="in"?v.includes(D[k][f]):op==="=="?D[k][f]===v:true)).map(k=>snap(k.split("/").pop(),D[k]));
  const qs=()=>{const docs=list();return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false}}};
  return{path:p,where:(f,op,v)=>coll(p,[...fl,{f,op,v}]),orderBy:()=>coll(p,fl),limit:()=>coll(p,fl),get:async()=>{await ready;return qs()},
    onSnapshot(n){const f=()=>n(qs());ready.then(()=>{subs.add(f);f()});return()=>subs.delete(f)},doc:id=>doc(p+"/"+(id||rid())),add:async d=>{const r=doc(p+"/"+rid());await r.set(d);return r}}}
const assets={upload:async f=>{await ready;const path=`${new Date().toISOString().slice(0,10)}/${rid()}-${f.name.replace(/[^\w.\-]/g,"_")}`;const{error}=await sb.storage.from("comprovantes").upload(path,f,{contentType:f.type});if(error)throw{code:"unavailable",message:error.message};return{id:"sb:"+path,url:"sb:"+path,sizeBytes:f.size,contentType:f.type}}};
document.addEventListener("click",async e=>{const a=e.target.closest("a.anx");if(!a)return;const id=a.dataset.asset||"";if(!id.startsWith("sb:"))return;e.preventDefault();const w=window.open("","_blank");const{data,error}=await sb.storage.from("comprovantes").createSignedUrl(id.slice(3),300);if(error||!data){w&&w.close();alert("Não foi possível abrir o comprovante.");return}if(w)w.location=data.signedUrl;else location.href=data.signedUrl});
window.__tvCap={db:{doc,collection:p=>coll(p)},assets,user:{can:async()=>true}};
window.addEventListener("DOMContentLoaded",async()=>{
  if(!cfg||!cfg.url||!cfg.key){setupForm();return}
  if(!window.supabase){overlay(`<h2>Sem conexão</h2><p>Não foi possível carregar a biblioteca do banco de dados. Verifique a internet e recarregue.</p>`,async()=>{});return}
  sb=window.supabase.createClient(cfg.url,cfg.key);
  const{data:{session}}=await sb.auth.getSession();if(!session)return loginForm();
  try{await start(session.user)}catch(err){overlay(`<h2>Não foi possível carregar os dados</h2><p class="msg err"></p><button>Tentar de novo</button>`,async()=>location.reload());document.querySelector("#tvlog .msg").textContent=(err&&err.message)||"Verifique se o script de estrutura foi executado no Supabase."}});
})();
