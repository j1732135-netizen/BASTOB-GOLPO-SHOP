// Supabase project settings: paste ONLY the Project URL and anon/public key here.
// Never paste a service_role key into this file.
const SUPABASE_URL = "https://phbkememtdhzinfqrbjm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_S497MGnXFmqOWYXZ8QbR0g_4oaunAGm";
const WHATSAPP_NUMBER = "8801319953864";
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.includes("PASTE_");
const db = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

let products = [], cart = [], editingId = null, currentUser = null;
const $ = (s) => document.querySelector(s);
const money = (v) => Number(v || 0).toLocaleString("en-BD");
const esc = (v="") => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2800)}
function showModal(id){$("#"+id).classList.remove("hidden")}
function hideModal(id){$("#"+id).classList.add("hidden")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
$("#cart-open").onclick=()=>{renderCart();showModal("cart-modal")};
$("#admin-open").onclick=()=>{showModal("admin-modal");if(!configured)$("#admin-message").textContent="প্রথমে app.js ফাইলে Supabase Project URL ও anon public key বসাতে হবে।";};
$("#year").textContent=new Date().getFullYear();

async function loadProducts(){
  if(!db){$("#products").innerHTML='<div class="empty">ওয়েবসাইট সংযোগের জন্য app.js ফাইলে Supabase URL ও anon key বসানো বাকি।</div>';$("#product-total").textContent="সেটআপ বাকি";return}
  const {data,error}=await db.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false});
  if(error){$("#products").innerHTML='<div class="empty">পণ্য লোড হয়নি। Supabase সেটিংস ও products টেবিল পরীক্ষা করুন।</div>';return}
  products=data||[];renderProducts();
}
function renderProducts(){
  const q=$("#search").value.trim().toLowerCase(),cat=$("#category").value;
  const list=products.filter(p=>(cat==="all"||p.category===cat)&&(`${p.name} ${p.details||""}`).toLowerCase().includes(q));
  $("#product-total").textContent=`${list.length}টি পণ্য`;
  $("#products").innerHTML=list.length?list.map(p=>`<article class="product-card">
    <img src="${esc(p.image_url||"")}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.visibility='hidden'">
    <div class="product-info"><span class="tag">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p>${esc(p.details||"বিস্তারিত জানতে যোগাযোগ করুন")}</p>
    <div><span class="price">৳${money(p.price)}</span>${p.old_price?`<span class="old-price">৳${money(p.old_price)}</span>`:""}</div>
    <div class="product-buttons"><button class="gold" onclick="addToCart(${Number(p.id)})">কার্টে যোগ</button><button class="outline" onclick="quickOrder(${Number(p.id)})">WhatsApp অর্ডার</button></div></div></article>`).join(""):'<div class="empty">এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই।</div>';
}
$("#search").addEventListener("input",renderProducts);$("#category").addEventListener("change",renderProducts);
window.addToCart=(id)=>{const p=products.find(x=>Number(x.id)===id);if(!p)return;const item=cart.find(x=>Number(x.id)===id);if(item)item.qty++;else cart.push({...p,qty:1});$("#cart-count").textContent=cart.reduce((a,x)=>a+x.qty,0);toast("কার্টে যোগ হয়েছে")};
window.quickOrder=(id)=>{const p=products.find(x=>Number(x.id)===id);if(!p)return;const msg=`আসসালামু আলাইকুম, আমি ${p.name} অর্ডার করতে চাই। দাম: ৳${money(p.price)}`;window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,"_blank","noopener")};
function renderCart(){
  $("#cart-items").innerHTML=cart.length?cart.map(p=>`<div class="cart-row"><img src="${esc(p.image_url||"")}" alt=""><div class="grow"><b>${esc(p.name)}</b><div class="muted">৳${money(p.price)} × ${p.qty}</div></div><button class="outline" onclick="changeQty(${Number(p.id)},-1)">−</button><button class="outline" onclick="changeQty(${Number(p.id)},1)">+</button></div>`).join(""):'<p class="muted">কার্ট খালি। পছন্দের পণ্য কার্টে যোগ করুন।</p>';
  $("#cart-total").textContent=money(cart.reduce((a,p)=>a+Number(p.price)*p.qty,0));
}
window.changeQty=(id,n)=>{const p=cart.find(x=>Number(x.id)===id);if(p){p.qty+=n;if(p.qty<=0)cart=cart.filter(x=>Number(x.id)!==id)}$("#cart-count").textContent=cart.reduce((a,x)=>a+x.qty,0);renderCart()};
$("#checkout-form").addEventListener("submit",async e=>{
  e.preventDefault();if(!cart.length){toast("আপনার কার্ট খালি");return}if(!db){toast("ওয়েবসাইটের Supabase সেটআপ বাকি");return}
  const f=new FormData(e.target),items=cart.map(p=>({product_id:p.id,name:p.name,price:Number(p.price),quantity:p.qty}));
  const total=cart.reduce((a,p)=>a+Number(p.price)*p.qty,0);
  const order={customer_name:f.get("customer_name").trim(),phone:f.get("phone").trim(),address:f.get("address").trim(),items,total,status:"pending"};
  const {error}=await db.from("orders").insert(order);
  if(error){toast("অর্ডার জমা হয়নি। আবার চেষ্টা করুন বা WhatsApp-এ অর্ডার দিন।");return}
  const msg=`নতুন অর্ডার%0Aনাম: ${encodeURIComponent(order.customer_name)}%0Aফোন: ${encodeURIComponent(order.phone)}%0Aঠিকানা: ${encodeURIComponent(order.address)}%0A${items.map(i=>`${encodeURIComponent(i.name)} × ${i.quantity} — ৳${i.price*i.quantity}`).join("%0A")}%0Aমোট: ৳${total}`;
  cart=[];$("#cart-count").textContent="0";e.target.reset();renderCart();hideModal("cart-modal");toast("অর্ডার জমা হয়েছে");window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`,"_blank","noopener");
});

function setAdmin(on){$("#login-area").classList.toggle("hidden",on);$("#dashboard").classList.toggle("hidden",!on);if(on){$("#admin-email").textContent=currentUser?.email||"";loadAdminData()}}
$("#login-form").addEventListener("submit",async e=>{e.preventDefault();if(!db)return;const f=new FormData(e.target);const {data,error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){$("#admin-message").textContent="লগইন হয়নি। ইমেইল/পাসওয়ার্ড পরীক্ষা করুন।";return}currentUser=data.user;setAdmin(true);e.target.reset();$("#admin-message").textContent=""});
$("#logout").onclick=async()=>{await db.auth.signOut();currentUser=null;setAdmin(false);toast("লগআউট হয়েছে")};
async function loadAdminData(){await loadAdminProducts();await loadOrders()}
async function loadAdminProducts(){
 const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
 if(error){$("#admin-products").textContent="পণ্য তালিকা লোড হয়নি।";return}
 $("#admin-products").innerHTML=(data||[]).map(p=>`<div class="admin-row"><div class="grow"><b>${esc(p.name)}</b><div class="muted">৳${money(p.price)} · ${esc(p.category)} · ${p.is_active?"সক্রিয়":"লুকানো"}</div></div><button class="outline" onclick="editProduct(${Number(p.id)})">এডিট</button><button class="outline" onclick="deleteProduct(${Number(p.id)})">ডিলিট</button></div>`).join("")||'<p class="muted">এখনো পণ্য যোগ করা হয়নি।</p>';
}
window.editProduct=(id)=>{const p=products.find(x=>Number(x.id)===id);if(!p){toast("পণ্যটি খুঁজে পাওয়া যায়নি");return}editingId=id;const f=$("#product-form");["name","category","price","old_price","details","stock"].forEach(k=>f.elements[k].value=p[k]??"");$("#product-form-title").textContent="পণ্য এডিট করুন";$("#cancel-edit").classList.remove("hidden");f.scrollIntoView({behavior:"smooth"})};
$("#cancel-edit").onclick=()=>{editingId=null;$("#product-form").reset();$("#product-form-title").textContent="নতুন পণ্য যোগ করুন";$("#cancel-edit").classList.add("hidden")};
$("#product-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=e.target,fd=new FormData(f),file=fd.get("image");let image_url=null;
 if(file&&file.size){if(file.size>5*1024*1024){toast("ছবির সাইজ ৫ MB-এর কম রাখুন");return}const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");const path=`${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;const up=await db.storage.from("product-images").upload(path,file,{upsert:false,contentType:file.type});if(up.error){$("#admin-message").textContent="ছবি আপলোড হয়নি। Storage policy পরীক্ষা করুন।";return}image_url=db.storage.from("product-images").getPublicUrl(path).data.publicUrl}
 const payload={name:fd.get("name").trim(),category:fd.get("category"),price:Number(fd.get("price")),old_price:fd.get("old_price")?Number(fd.get("old_price")):null,details:fd.get("details"),stock:Number(fd.get("stock")||0),is_active:true};
 if(image_url)payload.image_url=image_url;
 let result=editingId?await db.from("products").update(payload).eq("id",editingId):await db.from("products").insert(payload);
 if(result.error){$("#admin-message").textContent="পণ্য সংরক্ষণ হয়নি। টেবিলের policy পরীক্ষা করুন।";return}
 $("#admin-message").textContent="পণ্য সংরক্ষণ হয়েছে।";editingId=null;f.reset();$("#product-form-title").textContent="নতুন পণ্য যোগ করুন";$("#cancel-edit").classList.add("hidden");await loadProducts();await loadAdminProducts();toast("পণ্য সংরক্ষণ হয়েছে");
});
window.deleteProduct=async(id)=>{if(!confirm("এই পণ্যটি ডিলিট করবেন?"))return;const {error}=await db.from("products").delete().eq("id",id);if(error){toast("ডিলিট হয়নি");return}await loadProducts();await loadAdminProducts();toast("পণ্য ডিলিট হয়েছে")};
async function loadOrders(){
 const {data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(30);
 if(error){$("#admin-orders").textContent="অর্ডার লোড হয়নি।";return}
 $("#admin-orders").innerHTML=(data||[]).map(o=>`<div class="order-row"><div class="grow"><b>${esc(o.customer_name)}</b> · ${esc(o.phone)}<div class="muted">${esc(o.address)}</div><div class="muted">${(o.items||[]).map(i=>`${esc(i.name)} × ${i.quantity}`).join(", ")} · ৳${money(o.total)}</div></div><select aria-label="অর্ডারের অবস্থা" onchange="updateOrder(${Number(o.id)},this.value)"><option value="pending" ${o.status==="pending"?"selected":""}>নতুন</option><option value="processing" ${o.status==="processing"?"selected":""}>প্রসেসিং</option><option value="completed" ${o.status==="completed"?"selected":""}>সম্পন্ন</option><option value="cancelled" ${o.status==="cancelled"?"selected":""}>বাতিল</option></select></div>`).join("")||'<p class="muted">এখনো কোনো অর্ডার আসেনি।</p>';
}
window.updateOrder=async(id,status)=>{const {error}=await db.from("orders").update({status}).eq("id",id);toast(error?"অর্ডারের অবস্থা পরিবর্তন হয়নি":"অর্ডারের অবস্থা আপডেট হয়েছে")};
if(db){db.auth.getSession().then(({data})=>{currentUser=data.session?.user||null;if(currentUser)setAdmin(true)});loadProducts()}else{loadProducts()}
