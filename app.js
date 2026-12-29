import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/*
  INDSÆT DINE SUPABASE-OPLYSNINGER HER.
  Find dem i Supabase: Project Settings -> API.
*/
const SUPABASE_URL = "https://zvexrodbyzfrmmozedzi.supabase.co";
const SUPABASE_ANON_KEY = "th("INDSÆT_eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2ZXhyb2RieXpmcm1tb3plZHppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg0NTIxMzAsImV4cCI6MjExNDAyODEzMH0.2F2Z5jDzhzP6vnWs72Bj0c42CWw_kSS1KK9N5f2nBXM";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.startsWith("INDSÆT_");
const db = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const defaults = {
  hero_title: "God mad. God stemning.",
  hero_text: "Velkommen hos Rex Diner – stedet hvor burgere er saftige, milkshakes er kolde, og der altid er plads til én mere.",
  about_text: "Rex Diner er samlingspunktet for byens folk. Kig forbi med vennerne, snup en burger, eller slå dig ned til en hyggelig snak. Hos os handler det om god service, god mad og gode oplevelser.",
  address: "[Indsæt dinerens adresse]", hours: "[Indsæt åbningstider]", discord_url: ""
};
const starterMenu = [
  ["Rex Classic","Saftig bøf, cheddar, salat, tomat og husets dressing.","150","burgers"],
  ["Double Trouble","To bøffer, dobbelt cheddar og pickles.","210","burgers"],
  ["BBQ Bacon Burger","Cheddar, sprød bacon og BBQ-sauce.","190","burgers"],
  ["Chicken Deluxe","Sprød kylling, salat, tomat og dressing.","175","burgers"],
  ["Crispy Fries","Sprøde, gyldne pommes frites med salt.","60","sides"],
  ["Cheese Fries","Pommes frites toppet med ostesauce.","85","sides"],
  ["Onion Rings","Sprøde løgringe med dip.","70","sides"],
  ["Chicken Bites","Kyllingebidder med valgfri dip.","95","sides"],
  ["Classic Milkshake","Vanilje, jordbær eller chokolade.","75","drinks"],
  ["Rex Cola","Iskold cola.","45","drinks"],
  ["Lemonade","Frisk lemonade.","50","drinks"],
  ["Kaffe","En varm kop kaffe.","35","drinks"]
].map((x,i)=>({id:"demo-"+i,name:x[0],description:x[1],price:x[2],category:x[3],active:true}));

let settings = {...defaults}, menuItems = [...starterMenu], currentUser = null, currentRole = null;
const $ = id => document.getElementById(id);
const show = id => $(id).classList.remove("hidden");
const hide = id => $(id).classList.add("hidden");
function toast(message){$("toast").textContent=message;show("toast");setTimeout(()=>hide("toast"),3200)}
function setStatus(id,msg){$(id).textContent=msg}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function categoryName(c){return ({burgers:"Burgere",sides:"Sides",drinks:"Drikkevarer"})[c]||c}
function renderMenu(cat="burgers"){
 const items=menuItems.filter(x=>x.active!==false&&x.category===cat);
 $("menu-items").innerHTML=items.length?items.map(x=>`<article class="menu-item"><div><h3>${escapeHtml(x.name)}</h3><p>${escapeHtml(x.description||"")}</p></div><span class="price">${escapeHtml(x.price)} kr.</span></article>`).join(""):'<p>Der er ingen varer i denne kategori lige nu.</p>';
}
document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tabs button").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderMenu(b.dataset.cat)}));
function renderPublic(){
 $("hero-title").textContent=settings.hero_title||defaults.hero_title;
 $("hero-text").textContent=settings.hero_text||defaults.hero_text;
 $("about-text").textContent=settings.about_text||defaults.about_text;
 $("address").textContent=settings.address||"Kontakt os for placering";
 $("hours").textContent=settings.hours||"Se vores Discord for åbningstider";
 for(const id of ["discord-public","discord-cta"]){$(id).href=settings.discord_url||"#";$(id).style.opacity=settings.discord_url?1:.55}
 renderMenu(document.querySelector(".tabs button.active")?.dataset.cat||"burgers");
}
async function loadPublic(){
 if(!db){renderPublic();return}
 const {data:s}=await db.from("site_settings").select("*").eq("id",1).maybeSingle();
 if(s)settings={...defaults,...s};
 const {data:m,error}=await db.from("menu_items").select("*").eq("active",true).order("sort_order");
 if(!error&&m?.length)menuItems=m;
 renderPublic();
}
function openAuth(){show("auth-modal");setStatus("auth-status",configured?"":"Systemet mangler Supabase-opsætning. Se SETUP.md i projektet.")}
$("admin-link").addEventListener("click",e=>{e.preventDefault();openAuth()});
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hide(b.dataset.close)));
$("hamburger").addEventListener("click",()=>$("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>$("nav").classList.remove("open")));

$("auth-form").addEventListener("submit",async e=>{
 e.preventDefault();if(!db)return setStatus("auth-status","Supabase er ikke sat op endnu.");
 setStatus("auth-status","Logger ind…");
 const {error}=await db.auth.signInWithPassword({email:$("auth-email").value,password:$("auth-password").value});
 if(error)return setStatus("auth-status",error.message);
 await checkSession();
});
$("signup-btn").addEventListener("click",async()=>{
 if(!db)return setStatus("auth-status","Supabase er ikke sat op endnu.");
 const email=$("auth-email").value,password=$("auth-password").value;
 if(!email||password.length<8)return setStatus("auth-status","Indtast e-mail og en adgangskode på mindst 8 tegn.");
 setStatus("auth-status","Opretter konto…");
 const {error}=await db.auth.signUp({email,password});
 setStatus("auth-status",error?error.message:"Konto oprettet. Ejeren skal godkende din medarbejderadgang.");
});
async function checkSession(){
 if(!db)return;
 const {data:{user}}=await db.auth.getUser();
 if(!user)return;
 const {data:profile,error}=await db.from("profiles").select("role,email").eq("id",user.id).single();
 if(error||!profile||!["owner","staff"].includes(profile.role)){
  await db.auth.signOut();setStatus("auth-status","Din konto afventer ejerens godkendelse.");return;
 }
 currentUser=user;currentRole=profile.role;hide("auth-modal");show("admin-panel");
 $("admin-user").textContent=user.email+(profile.role==="owner"?" · Ejer":" · Medarbejder");
 document.querySelectorAll(".owner-only").forEach(el=>el.classList.toggle("hidden",profile.role!=="owner"));
 await loadAdmin();
}
async function loadPublic() {
  if (!db) {
    console.error("Supabase er ikke konfigureret.");
    renderPublic();
    return;
  }

  console.log("Forbinder til Supabase...");

  const { data: s, error: settingsError } = await db
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (settingsError) {
    console.error("Fejl i site_settings:", settingsError);
  } else if (s) {
    settings = { ...defaults, ...s };
  }

  const { data: m, error: menuError } = await db
    .from("menu_items")
    .select("*")
    .eq("active", true)
    .order("sort_order");

  if (menuError) {
    console.error("Fejl i menu_items:", menuError);
  } else {
    menuItems = m ?? [];
  }

  if (!settingsError && !menuError) {
    console.log("Supabase forbindelse virker!");
  }

  renderPublic();
}
$("save-settings").addEventListener("click",async()=>{
 const patch={hero_title:$("edit-hero-title").value,hero_text:$("edit-hero-text").value,about_text:$("edit-about").value,address:$("edit-address").value,hours:$("edit-hours").value,discord_url:$("edit-discord").value};
 const {error}=await db.from("site_settings").upsert({id:1,...patch});
 if(error)return setStatus("settings-status",error.message);
 settings={...settings,...patch};renderPublic();setStatus("settings-status","Ændringerne er gemt.");toast("Hjemmesiden er opdateret.");
});
function renderAdminMenu(){
 $("admin-menu-list").innerHTML=menuItems.map(item=>`<div class="admin-row"><div><b>${escapeHtml(item.name)}</b><small>${categoryName(item.category)} · ${escapeHtml(item.price)} kr. ${item.active===false?"· Skjult":""}</small></div><div><button class="small-btn" data-edit="${item.id}">Rediger</button><button class="small-btn danger" data-delete="${item.id}">Slet</button></div></div>`).join("")||"<p>Ingen menupunkter.</p>";
 $("admin-menu-list").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteMenu(b.dataset.delete)));
 $("admin-menu-list").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editMenu(b.dataset.edit)));
}
$("add-menu-form").addEventListener("submit",async e=>{
 e.preventDefault();const row={name:$("new-name").value,category:$("new-category").value,description:$("new-description").value,price:$("new-price").value,active:true,sort_order:menuItems.length};
 const {error}=await db.from("menu_items").insert(row);if(error)return toast(error.message);
 e.target.reset();const {data}=await db.from("menu_items").select("*").order("sort_order");menuItems=data||[];renderAdminMenu();renderPublic();toast("Produkt tilføjet.");
});
async function deleteMenu(id){if(!confirm("Vil du slette dette menupunkt?"))return;const {error}=await db.from("menu_items").delete().eq("id",id);if(error)return toast(error.message);menuItems=menuItems.filter(x=>x.id!==id);renderAdminMenu();renderPublic();toast("Produkt slettet.");}
async function editMenu(id){
 const item=menuItems.find(x=>String(x.id)===String(id));if(!item)return;
 const name=prompt("Produktnavn:",item.name);if(name===null)return;
 const price=prompt("Pris i kr.:",item.price);if(price===null)return;
 const description=prompt("Beskrivelse:",item.description||"");if(description===null)return;
 const {error}=await db.from("menu_items").update({name,price,description}).eq("id",id);
 if(error)return toast(error.message);
 item.name=name;item.price=price;item.description=description;renderAdminMenu();renderPublic();toast("Produkt opdateret.");
}
async function loadStaff(){
 const {data,error}=await db.from("profiles").select("id,email,role,created_at").order("created_at");
 if(error)return $("staff-list").textContent=error.message;
 $("staff-list").innerHTML=(data||[]).map(p=>`<div class="admin-row"><div><b>${escapeHtml(p.email||"Ukendt konto")}</b><small>${p.role==="owner"?"Ejer":p.role==="staff"?"Medarbejder":"Afventer godkendelse"}</small></div><div>${p.role==="pending"?`<button class="small-btn" data-approve="${p.id}">Godkend</button>`:""}${p.role==="staff"?`<button class="small-btn danger" data-revoke="${p.id}">Fjern adgang</button>`:""}</div></div>`).join("")||"<p>Ingen medarbejdere endnu.</p>";
 $("staff-list").querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",()=>setRole(b.dataset.approve,"staff")));
 $("staff-list").querySelectorAll("[data-revoke]").forEach(b=>b.addEventListener("click",()=>setRole(b.dataset.revoke,"pending")));
}
async function setRole(id,role){const {error}=await db.from("profiles").update({role}).eq("id",id);if(error)return toast(error.message);await loadStaff();toast(role==="staff"?"Medarbejderen er godkendt.":"Medarbejderadgangen er fjernet.");}
async function loadApplications(){
 const {data,error}=await db.from("job_applications").select("*").order("created_at",{ascending:false});
 if(error)return $("applications-list").textContent="Ansøgningslisten kunne ikke indlæses.";
 $("applications-list").innerHTML=(data||[]).map(a=>`<div class="admin-row"><div><b>${escapeHtml(a.name)}</b><small>${escapeHtml(a.email)} · ${escapeHtml(a.created_at||"")}</small><p>${escapeHtml(a.message||"")}</p></div></div>`).join("")||"<p>Der er ingen ansøgninger endnu.</p>";
}
document.querySelectorAll(".side-tab").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".side-tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");
 document.querySelectorAll(".admin-view").forEach(x=>x.classList.add("hidden"));
 $("panel-"+b.dataset.panel).classList.remove("hidden");$("panel-title").textContent=b.textContent;
}));
$("logout").addEventListener("click",async()=>{await db.auth.signOut();currentUser=null;hide("admin-panel");toast("Du er logget ud.");});
if(db){db.auth.onAuthStateChange((_event,session)=>{if(session?.user&&!currentUser)setTimeout(checkSession,0)});loadPublic();checkSession();}
else{renderPublic();$("admin-link").title="Opsæt Supabase for at aktivere login";}
$("year").textContent=new Date().getFullYear();
