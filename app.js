// 1. Data: each product is one object
const products = [
  ["White shirt","Top","Office",999,"S M L XL","👔"],
  ["Graphic tee","Top","Casual",599,"S M L","👕"],
  ["Cotton kurta","Top","Ethnic",1299,"M L XL","🥻"],
  ["Party top","Top","Party",1199,"S M","👚"],
  ["Blue jeans","Bottom","Casual",1499,"S M L XL","👖"],
  ["Formal trousers","Bottom","Office",1399,"M L XL","👖"],
  ["Shorts","Bottom","Casual",699,"S M L","🩳"],
  ["Sneakers","Footwear","Casual",1799,"M L XL","👟"],
  ["Formal shoes","Footwear","Office",2199,"M L","👞"],
  ["Heels","Footwear","Party",1599,"S M L","👠"],
  ["Sunglasses","Accessory","Casual",499,"S M L XL","🕶️"],
  ["Handbag","Accessory","Office",899,"S M L XL","👜"],
  ["Watch","Accessory","Party",1299,"S M L XL","⌚"]
].map(([name,category,occasion,price,sizes,icon], id) =>
  ({id,name,category,occasion,price,sizes:sizes.split(" "),icon}));

// 2. Storage: keeps data after refresh (this browser only)
const load = (key, empty) => JSON.parse(localStorage.getItem(key)) || empty;
const store = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let cart = load("cart", []), saved = load("saved", []), feedback = load("feedback", []);
let mySize = load("size", null), lastOrder = load("lastOrder", []), look = {};

const $ = id => document.getElementById(id);
const total = ids => ids.reduce((sum, id) => sum + products[id].price, 0);
const names = ids => ids.map(id => products[id].name).join(" + ");
function toast(text){ $("toast").textContent = text; setTimeout(() => $("toast").textContent = "", 2000); }

function showTab(tab){
  document.querySelectorAll("section").forEach(s => s.classList.toggle("on", s.id === tab));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => showTab(b.dataset.tab));

// 3. Catalog and filters
function renderProducts(){
  const text = $("search").value.toLowerCase();
  const list = products.filter(p =>
    p.name.toLowerCase().includes(text) &&
    (!$("category").value || p.category === $("category").value) &&
    (!$("occasion").value || p.occasion === $("occasion").value) &&
    (!$("sizeFilter").value || p.sizes.includes($("sizeFilter").value)) &&
    p.price <= Number($("budget").value));
  $("products").innerHTML = list.map(p => `<div class="card"><div class="pic"><img src="${p.id}.jpg" alt="${p.name}" onerror="this.outerHTML='${p.icon}'"></div>
    <b>${p.name}</b><p>₹${p.price}, ${p.sizes.join(" ")}</p>
    <button onclick="addToLook(${p.id})">Add to outfit</button>
    <button onclick="addToCart([${p.id}])">Add to cart</button></div>`).join("") || "No match. Change a filter.";
}
["search","category","occasion","sizeFilter","budget"].forEach(id => $(id).oninput = renderProducts);

// 4. Outfit builder: one item per category
function addToLook(id){ look[products[id].category] = id; renderLook(); toast("Added to outfit"); }
function renderLook(){
  const ids = Object.values(look);
  $("look").innerHTML = ["Top","Bottom","Footwear","Accessory"].map(c =>
    `<div class="row">${c}: ${c in look ? products[look[c]].name : "pick one in Shop"}</div>`).join("") +
    `<b>Total ₹${total(ids)}</b><br><button onclick="saveLook()">Save outfit</button>
     <button onclick="shareLook()">Copy link</button> <button onclick="addToCart(Object.values(look))">Add to cart</button>`;
  // Suggest items with the same occasion for the empty categories
  const occasions = ids.map(id => products[id].occasion);
  const ideas = products.filter(p => !(p.category in look) && occasions.includes(p.occasion));
  if (ideas.length) $("look").innerHTML += "<h2>Goes well with</h2>" + ideas.map(p =>
    `<div class="row">${p.icon} ${p.name}, ₹${p.price} <button onclick="addToLook(${p.id})">Add</button></div>`).join("");
  $("saved").innerHTML = saved.map(ids => `<div class="row">${names(ids)}, ₹${total(ids)}</div>`).join("") || "Nothing saved yet.";
}
function saveLook(){
  const ids = Object.values(look);
  if (!ids.length) return toast("Pick an item first");
  saved.push(ids); store("saved", saved); window.cloudSave?.("outfits", { items: ids }); renderLook(); renderStats(); toast("Outfit saved");
}
function shareLook(){
  const link = location.origin + location.pathname + "?look=" + Object.values(look).join(",");
  navigator.clipboard.writeText(link).then(() => toast("Link copied"));
}

// 5. Size advisor: BMI picks a base size, fit preference shifts it
$("sizeForm").onsubmit = e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const bmi = f.get("weight") / (f.get("height") / 100) ** 2;
  let i = bmi < 19 ? 0 : bmi < 23 ? 1 : bmi < 27 ? 2 : 3;
  if (f.get("fit") === "Slim") i--;
  if (f.get("fit") === "Relaxed") i++;
  const size = ["S","M","L","XL"][Math.max(0, Math.min(3, i))];
  // Confidence drops when BMI is close to a boundary between sizes
  const gap = Math.min(...[19,23,27].map(edge => Math.abs(bmi - edge)));
  mySize = { size, confidence: Math.round(70 + Math.min(gap, 2) * 10) };
  store("size", mySize); renderSize();
};
function renderSize(){
  if (mySize) $("sizeResult").textContent = `Recommended: ${mySize.size}, fit confidence ${mySize.confidence}% (clothing estimate)`;
}

// 6. Cart, mock checkout and feedback
function addToCart(ids){
  if (!ids.length) return toast("Pick an item first");
  cart.push(...ids); store("cart", cart); renderCart(); toast("Added to cart");
}
function removeItem(i){ cart.splice(i, 1); store("cart", cart); renderCart(); }
function renderCart(){
  $("cartList").innerHTML = (mySize ? `<p>Your size: ${mySize.size} (${mySize.confidence}%)</p>` : "<p>Check My size before ordering.</p>") +
    cart.map((id, i) => `<div class="row">${products[id].name}, ₹${products[id].price} <button onclick="removeItem(${i})">Remove</button></div>`).join("") +
    `<b>Total ₹${total(cart)}</b><br><button onclick="placeOrder()">Place order</button>
    ` + (lastOrder.length ? `<h2>Feedback for your last order</h2><p>${names(lastOrder)}</p>
    <select id="reason"><option>Fits well</option><option>Too small</option><option>Too large</option><option>Poor quality</option></select>
    <button onclick="sendFeedback()">Send feedback</button>` : "");
}
function placeOrder(){
  if (!cart.length) return toast("Your cart is empty");
  window.cloudSave?.("orders", { items: cart, total: total(cart) });
  lastOrder = [...cart]; store("lastOrder", lastOrder);
  cart = []; store("cart", cart); renderCart(); toast("Order placed (demo)");
}
function sendFeedback(){
  feedback.push($("reason").value); store("feedback", feedback); window.cloudSave?.("feedback", { reason: $("reason").value, items: lastOrder });
  lastOrder = []; store("lastOrder", lastOrder); renderCart(); renderStats(); toast("Feedback sent");
}

// 7. Store insights
function count(list){
  const c = {};
  list.forEach(x => c[x] = (c[x] || 0) + 1);
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="row">${k}: ${n}</div>`).join("") || "No data yet.";
}
function renderStats(){
  // Use online data when it has loaded, otherwise this browser's data
  const outfits = window.cloud?.outfits?.map(o => o.items) ?? saved;
  const reasons = window.cloud?.feedback?.map(f => f.reason) ?? feedback;
  $("stats").innerHTML = "<h2>Most saved outfits</h2>" + count(outfits.map(names)) + "<h2>Fit feedback</h2>" + count(reasons);
}

// 8. Start: open a shared outfit link if there is one
const shared = new URLSearchParams(location.search).get("look");
if (shared) shared.split(",").forEach(id => products[id] && (look[products[id].category] = Number(id)));
renderProducts(); renderLook(); renderSize(); renderCart(); renderStats();
showTab(shared ? "outfit" : "shop");
