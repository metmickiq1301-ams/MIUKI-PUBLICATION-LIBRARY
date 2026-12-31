const cfg=window.APP_CONFIG||{};
const configured=cfg.SUPABASE_URL.startsWith("https://")&&!cfg.SUPABASE_ANON_KEY.startsWith("PASTE_");
const client=configured?supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id);
const districtNames=["Angul","Balangir","Balasore","Bargarh","Bhadrak","Boudh","Cuttack","Deogarh","Dhenkanal","Gajapati","Ganjam","Jagatsinghpur","Jajpur","Jharsuguda","Kalahandi","Kandhamal","Kendrapara","Keonjhar","Khordha","Koraput","Malkangiri","Mayurbhanj","Nabarangpur","Nayagarh","Nuapada","Puri","Rayagada","Sambalpur","Subarnapur","Sundargarh"];
let locationData={};
async function init(){districtNames.forEach(d=>{const o=document.createElement("option");o.value=d;o.textContent=d;$("district").append(o)});try{const r=await fetch("locations.json");locationData=await r.json()}catch(e){$("locationHint").textContent="Location list could not be loaded."}
$("district").addEventListener("change",()=>{const d=$("district").value,items=locationData[d]||[];const s=$("locality");s.innerHTML='<option value="">Select town / village</option>';items.forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;s.append(o)});s.disabled=!d||items.length===0;$("locationHint").textContent=items.length?`${items.length} locations available. Start typing to find one.`:"The full town/village list for this district has not yet been imported. Please complete the locations.json dataset before publishing registration.";});
$("registrationForm").addEventListener("submit",submitRegistration);$("backBtn").addEventListener("click",()=>{$("libraryPanel").classList.add("hidden");$("registrationPanel").classList.remove("hidden")});
if(!configured)$("formMessage").textContent="Setup required: add your Supabase URL and anon key in config.js.";
}
async function submitRegistration(e){e.preventDefault();if(!client){$("formMessage").textContent="Website setup is incomplete. Configure Supabase first.";return}const district=$("district").value,locality=$("locality").value;if(!locality){$("formMessage").textContent="Choose a town or village from the list.";return}
$("submitBtn").disabled=true;$("formMessage").textContent="Submitting…";
const record={full_name:$("name").value.trim(),institution:$("institution").value.trim(),district,locality};
const {error}=await client.from("registrations").insert(record);
$("submitBtn").disabled=false;if(error){$("formMessage").textContent="Could not submit. Please try again.";return}
$("registrationPanel").classList.add("hidden");$("libraryPanel").classList.remove("hidden");await loadBooks();}
async function loadBooks(){const root=$("books");root.innerHTML='<p class="muted">Loading books…</p>';const {data,error}=await client.from("books").select("id,title,description,file_path,created_at").eq("published",true).order("created_at",{ascending:false});if(error){root.textContent="Books could not be loaded.";return}root.innerHTML="";if(!data.length){root.innerHTML='<p class="muted">No books have been published yet.</p>';return}data.forEach(b=>{const {data:u}=client.storage.from("books").getPublicUrl(b.file_path);const card=document.createElement("article");card.className="book";const h=document.createElement("h3");h.textContent=b.title;const p=document.createElement("p");p.textContent=b.description||"PDF book";const actions=document.createElement("div");actions.className="book-actions";const a=document.createElement("a");a.href=u.publicUrl;a.target="_blank";a.rel="noopener";a.textContent="Open PDF";const dl=document.createElement("a");dl.href=u.publicUrl;dl.download="";dl.textContent="Download";actions.append(a,dl);card.append(h,p,actions);root.append(card)})}
init();
