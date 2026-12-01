const $ = (id) => document.getElementById(id);
const money = (value) => "Rs. " + Number(value || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 });
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function todayText() {
  $("todayLabel").textContent = new Date().toLocaleString("en-PK", { weekday:"short", day:"2-digit", month:"short", year:"numeric" });
}
async function refreshDashboard() {
  const d = await window.shopAPI.dashboard();
  $("todaySales").textContent = money(d.sales);
  $("stockUnits").textContent = Number(d.units).toLocaleString();
  $("productCount").textContent = `${d.products} product types`;
  $("receivables").textContent = money(d.receivable);
  $("lowStock").textContent = d.lowStock;
  const sales = await window.shopAPI.sales.list();
  $("recentSales").innerHTML = sales.length ? sales.slice(0,8).map(s => `<tr><td>${escapeHtml(s.invoice_no)}</td><td>${escapeHtml(s.customer_name || "Walk-in Customer")}</td><td>${escapeHtml(s.created_at)}</td><td>${money(s.total)}</td><td>${money(s.received)}</td><td>${money(s.total-s.received)}</td></tr>`).join("") : '<tr><td colspan="6" class="empty">No sales recorded yet. Create your first sale.</td></tr>';
}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setPage(page) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  if (page === "dashboard") { $("pageContent").innerHTML = dashboardMarkup(); refreshDashboard(); }
  else if (page === "products") renderProducts();
  else if (page === "customers") renderCustomers();
  else if (page === "sales") renderSales();
  else if (page === "pos") renderPOS();
  else if (page === "settings") renderSettings();
}
function dashboardMarkup(){return `<div class="welcome-banner"><div><span class="eyebrow">SMART SHOP MANAGEMENT</span><h1>Welcome to AL FAJAR MOBILE</h1><p>Your Business, Our Priority</p></div><div class="banner-art">AFM</div></div><div class="metric-grid"><article class="metric-card"><div class="metric-icon">▣</div><div><span>Today's Sales</span><strong id="todaySales">Rs. 0</strong><small>Live from local records</small></div></article><article class="metric-card"><div class="metric-icon">▤</div><div><span>Products in Stock</span><strong id="stockUnits">0</strong><small id="productCount">0 product types</small></div></article><article class="metric-card"><div class="metric-icon">♙</div><div><span>Receivables</span><strong id="receivables">Rs. 0</strong><small>Unpaid invoice balances</small></div></article><article class="metric-card alert-card"><div class="metric-icon">!</div><div><span>Low Stock Alerts</span><strong id="lowStock">0</strong><small>Products at minimum stock</small></div></article></div><div class="content-grid"><article class="panel"><div class="panel-heading"><div><h2>Quick Actions</h2><p>Common shop operations</p></div></div><div class="quick-grid"><button class="quick-action" data-go="pos"><span>＋</span><b>New Sale</b></button><button class="quick-action" data-go="products"><span>▤</span><b>Add Product</b></button><button class="quick-action" data-go="customers"><span>♙</span><b>Add Customer</b></button><button class="quick-action" data-go="sales"><span>▧</span><b>Sales History</b></button></div></article><article class="panel"><div class="panel-heading"><div><h2>Shop Information</h2><p>Business profile</p></div></div><div class="shop-info"><strong>AL FAJAR MOBILE</strong><span>الفجر موبائل شاپ</span><p>☎ 0301-7525978 — Waqar</p><p>☎ 0322-6848681 — Akram Ramzan</p><p>⌖ Tulamba, Punjab, Pakistan</p></div></article></div><article class="panel table-panel"><div class="panel-heading"><div><h2>Recent Transactions</h2><p>Your latest invoices</p></div><button class="text-button" data-go="sales">View all →</button></div><div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Received</th><th>Balance</th></tr></thead><tbody id="recentSales"></tbody></table></div></article>`;}
function pageHeader(title,desc,action=""){return `<div class="panel-heading"><div><h2>${title}</h2><p>${desc}</p></div>${action}</div>`;}
async function renderProducts(){
 const rows=await window.shopAPI.products.list();
 $("pageContent").innerHTML=`<article class="panel">${pageHeader("Inventory","Manage mobile phones and accessories",'<button class="text-button" id="addProduct">＋ Add Product</button>')}<div class="table-wrap"><table><thead><tr><th>Name</th><th>Category</th><th>SKU / IMEI</th><th>Purchase</th><th>Sale</th><th>Qty</th><th>Status</th></tr></thead><tbody>${rows.map(p=>`<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${escapeHtml(p.sku||p.imei1||"—")}</td><td>${money(p.purchase_price)}</td><td>${money(p.sale_price)}</td><td>${p.quantity}</td><td>${p.quantity<=p.min_stock?"Low stock":"In stock"}</td></tr>`).join("")||'<tr><td colspan="7" class="empty">No products yet. Add your first product.</td></tr>'}</tbody></table></div></article>`;
 $("addProduct").onclick=showAddProduct;
}
function showAddProduct(){
 const name=prompt("Product name:"); if(!name)return;
 const category=prompt("Category (Mobile / Accessory):","Accessory")||"Accessory";
 const quantity=Number(prompt("Opening quantity:","1")||0);
 const purchase_price=Number(prompt("Purchase price (PKR):","0")||0);
 const sale_price=Number(prompt("Sale price (PKR):","0")||0);
 window.shopAPI.products.add({name,category,quantity,purchase_price,sale_price}).then(()=>{toast("Product saved.");renderProducts();}).catch(e=>toast(e.message));
}
async function renderCustomers(){
 const rows=await window.shopAPI.customers.list();
 $("pageContent").innerHTML=`<article class="panel">${pageHeader("Customers & Khata","Customer profiles and opening balances",'<button class="text-button" id="addCustomer">＋ Add Customer</button>')}<div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Opening Balance</th><th>Created</th></tr></thead><tbody>${rows.map(c=>`<tr><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.phone||"—")}</td><td>${money(c.opening_balance)}</td><td>${escapeHtml(c.created_at)}</td></tr>`).join("")||'<tr><td colspan="4" class="empty">No customers added yet.</td></tr>'}</tbody></table></div></article>`;
 $("addCustomer").onclick=async()=>{const name=prompt("Customer name:");if(!name)return;const phone=prompt("Phone number:","")||"";const opening_balance=Number(prompt("Opening balance (PKR):","0")||0);try{await window.shopAPI.customers.add({name,phone,opening_balance});toast("Customer saved.");renderCustomers();}catch(e){toast(e.message)}};
}
async function renderSales(){
 const rows=await window.shopAPI.sales.list();
 $("pageContent").innerHTML=`<article class="panel">${pageHeader("Sales History","Latest saved invoices",'<button class="text-button" data-go="pos">＋ New Sale</button>')}<div class="table-wrap"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Total</th><th>Received</th><th>Balance</th><th>Method</th></tr></thead><tbody>${rows.map(s=>`<tr><td>${escapeHtml(s.invoice_no)}</td><td>${escapeHtml(s.customer_name||"Walk-in")}</td><td>${escapeHtml(s.created_at)}</td><td>${money(s.total)}</td><td>${money(s.received)}</td><td>${money(s.total-s.received)}</td><td>${escapeHtml(s.payment_method)}</td></tr>`).join("")||'<tr><td colspan="7" class="empty">No invoices found.</td></tr>'}</tbody></table></div></article>`;
}
async function renderPOS(){
 const products=await window.shopAPI.products.list(); const customers=await window.shopAPI.customers.list();
 $("pageContent").innerHTML=`<article class="panel">${pageHeader("New Sale / POS","Create a customer invoice") }<div class="form-grid"><label>Customer<select id="posCustomer"><option value="">Walk-in Customer</option>${customers.map(c=>`<option value="${c.id}">${escapeHtml(c.name)} — ${escapeHtml(c.phone||"")}</option>`).join("")}</select></label><label>Product<select id="posProduct">${products.map(p=>`<option value="${p.id}" data-rate="${p.sale_price}" data-name="${escapeHtml(p.name)}">${escapeHtml(p.name)} (Stock: ${p.quantity}) — ${money(p.sale_price)}</option>`).join("")}</select></label><label>Quantity<input id="posQty" type="number" min="1" value="1"></label><label>Discount (PKR)<input id="posDiscount" type="number" min="0" value="0"></label><label>Received (PKR)<input id="posReceived" type="number" min="0" value="0"></label><label>Payment Method<select id="posMethod"><option>Cash</option><option>Credit</option><option>Partial Payment</option><option>JazzCash</option><option>Easypaisa</option><option>Bank Transfer</option></select></label></div><p class="hint">This starter POS currently creates a sale with one selected product. Multi-item cart and printable invoice are planned next.</p><button class="primary-button" id="saveSale" ${products.length?"":"disabled"}>Save Sale</button></article>`;
 $("saveSale").onclick=async()=>{try{const sel=$("posProduct").selectedOptions[0];if(!sel)throw new Error("Add a product first.");const result=await window.shopAPI.sales.create({customer_id:$("posCustomer").value||null,discount:Number($("posDiscount").value),received:Number($("posReceived").value),payment_method:$("posMethod").value,items:[{product_id:Number($("posProduct").value),quantity:Number($("posQty").value),rate:Number(sel.dataset.rate)}]});toast(`Saved ${result.invoice} — ${money(result.total)}`);setPage("dashboard");}catch(e){toast(e.message)}};
}
function renderSettings(){$("pageContent").innerHTML=`<article class="panel">${pageHeader("Settings","Shop profile and application preferences")}<div class="shop-info"><strong>AL FAJAR MOBILE</strong><p>0301-7525978 — Waqar</p><p>0322-6848681 — Akram Ramzan</p><p>Tulamba, Punjab, Pakistan</p><p class="hint">Printer setup, Google Drive OAuth backup, Urdu translation and editable shop address will be added in upcoming development phases.</p></div></article>`;}
document.addEventListener("click",e=>{const nav=e.target.closest("[data-page]");if(nav)setPage(nav.dataset.page);const go=e.target.closest("[data-go]");if(go)setPage(go.dataset.go);});
$("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("afm-theme",document.body.classList.contains("dark")?"dark":"light");});
$("languageToggle").addEventListener("click",()=>toast("Urdu interface is planned for the localization phase."));
$("globalSearch").addEventListener("keydown",e=>{if(e.key==="Enter"){const q=e.target.value.toLowerCase();setPage("products");toast(q?`Inventory opened — search: ${q}`:"Inventory opened.");}});
if(localStorage.getItem("afm-theme")==="dark")document.body.classList.add("dark");
todayText();refreshDashboard().catch(e=>toast(e.message));
