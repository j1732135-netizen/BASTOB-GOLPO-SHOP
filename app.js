// ==========================================
// BASTOB GOLPO SHOP - MAIN APP
// ==========================================

// Supabase public browser settings
const SUPABASE_URL = "https://phbkememtdhzinfqrbjm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_S497MGnXFmqOWYXZ8QbR0g_4oaunAGm";
const WHATSAPP_NUMBER = "8801319953864";
const ADMIN_UID = "7269e51b-ddfd-4c29-8bf2-69c09f06c413";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const $ = s => document.querySelector(s);

const money = v =>
  Number(v || 0).toLocaleString("en-BD");

const esc = (v = "") =>
  String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const page = document.body.dataset.page;

function toast(msg) {
  const el = $("#toast");
  if (!el) {
    console.log(msg);
    return;
  }
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}

function imageList(p) {
  let a = Array.isArray(p.image_urls) ? p.image_urls : [];
  if (!a.length && p.image_url) a = [p.image_url];
  return a.filter(Boolean);
}

// ==========================================
// CART
// ==========================================

function getCart() {
  try {
    return JSON.parse(localStorage.getItem("bgs_cart") || "[]");
  } catch {
    return [];
  }
}

let cart = getCart();

function saveCart() {
  localStorage.setItem("bgs_cart", JSON.stringify(cart));

  const n = cart.reduce((a, x) => a + Number(x.qty || 0), 0);

  document.querySelectorAll("#cart-count").forEach(e => {
    e.textContent = n;
  });
}

function showModal(id) {
  $("#" + id)?.classList.remove("hidden");
}

function hideModal(id) {
  $("#" + id)?.classList.add("hidden");
}

document.querySelectorAll("[data-close]").forEach(b => {
  b.addEventListener("click", () => hideModal(b.dataset.close));
});

document.querySelectorAll("#cart-open").forEach(b => {
  b.addEventListener("click", () => {
    renderCart();
    showModal("cart-modal");
  });
});

function addItem(p, qty = 1) {
  const found = cart.find(x => Number(x.id) === Number(p.id));

  if (found) {
    found.qty += qty;
  } else {
    cart.push({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      image_url: imageList(p)[0] || p.image_url || "",
      qty
    });
  }

  saveCart();
  toast("কার্টে যোগ হয়েছে");
}

function renderCart() {
  const box = $("#cart-items");
  if (!box) return;

  box.innerHTML = cart.length
    ? cart.map(p => `
      <div class="cart-row">
        <img src="${esc(p.image_url)}" alt="">
        <div class="grow">
          <b>${esc(p.name)}</b>
          <div class="muted">৳${money(p.price)} × ${p.qty}</div>
        </div>
        <button class="outline" data-minus="${p.id}">−</button>
        <button class="outline" data-plus="${p.id}">+</button>
      </div>
    `).join("")
    : '<p class="muted">কার্ট খালি। পছন্দের পণ্য যোগ করুন।</p>';

  box.querySelectorAll("[data-minus]").forEach(b => {
    b.onclick = () => qtyChange(b.dataset.minus, -1);
  });

  box.querySelectorAll("[data-plus]").forEach(b => {
    b.onclick = () => qtyChange(b.dataset.plus, 1);
  });

  const total = cart.reduce((a, p) => a + p.price * p.qty, 0);

  if ($("#cart-total")) {
    $("#cart-total").textContent = money(total);
  }
}

function qtyChange(id, n) {
  const p = cart.find(x => String(x.id) === String(id));

  if (p) {
    p.qty += n;

    if (p.qty <= 0) {
      cart = cart.filter(x => x !== p);
    }
  }

  saveCart();
  renderCart();
}

// ==========================================
// CHECKOUT
// ==========================================

function checkoutForm() {
  const f = $("#checkout-form");
  if (!f) return;

  f.addEventListener("submit", async e => {
    e.preventDefault();

    if (!cart.length) {
      toast("আপনার কার্ট খালি");
      return;
    }

    const fd = new FormData(f);

    const customerName = String(fd.get("customer_name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const district = String(fd.get("district") || "").trim();
    const upazila = String(fd.get("upazila") || "").trim();
    const area = String(fd.get("area") || "").trim();

    if (!customerName || !phone || !district || !upazila || !area) {
      toast("সবগুলো তথ্য পূরণ করুন");
      return;
    }

    const address =
      "জেলা: " + district +
      "\nউপজেলা: " + upazila +
      "\nবাজার / এলাকা: " + area;

    const items = cart.map(p => ({
      product_id: p.id,
      name: p.name,
      price: Number(p.price),
      quantity: p.qty
    }));

    const total = cart.reduce(
      (a, p) => a + p.price * p.qty,
      0
    );

    const order = {
      customer_name: customerName,
      phone,
      address,
      items,
      total,
      status: "pending"
    };

    const btn = f.querySelector('button[type="submit"]');

    if (btn) {
      btn.disabled = true;
      btn.textContent = "জমা হচ্ছে…";
    }

    try {
      const { data, error } = await db.rpc(
        "place_order",
        { p_order: order }
      );

      if (error) throw error;

      cart = [];
      saveCart();
      renderCart();
      f.reset();
      hideModal("cart-modal");

      toast("অর্ডার সফলভাবে জমা হয়েছে");

      const msg =
        `নতুন অর্ডার%0A` +
        `অর্ডার নম্বর: ${encodeURIComponent(data)}%0A` +
        `নাম: ${encodeURIComponent(customerName)}%0A` +
        `ফোন: ${encodeURIComponent(phone)}%0A` +
        `জেলা: ${encodeURIComponent(district)}%0A` +
        `উপজেলা: ${encodeURIComponent(upazila)}%0A` +
        `বাজার/এলাকা: ${encodeURIComponent(area)}%0A` +
        `${items.map(i =>
          `${encodeURIComponent(i.name)} × ${i.quantity}`
        ).join("%0A")}%0A` +
        `মোট: ৳${total}`;

      window.open(
        `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`,
        "_blank",
        "noopener"
      );

    } catch (err) {
      console.error("Order submission failed:", err);

      toast(
        err.message?.includes("STOCK")
          ? "দুঃখিত, পর্যাপ্ত স্টক নেই। কার্ট আপডেট করুন।"
          : "অর্ডার জমা হয়নি। আবার চেষ্টা করুন।"
      );

    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "অর্ডার নিশ্চিত করুন (Cash on Delivery)";
      }
    }
  });
}

saveCart();
checkoutForm();

// ==========================================
// HOME PAGE
// ==========================================

let homeProducts = [];
let homeCategories = [];

function renderCategories() {
  const female = $("#female-categories");
  const male = $("#male-categories");

  if (female) {
    const list = homeCategories.filter(c => c.gender === "female");

    female.innerHTML = list.length
      ? list.map(c => `
        <button class="category-card" data-category="${esc(c.name)}">
          <img src="${esc(c.image_url || "")}"
               alt="${esc(c.name)}" loading="lazy">
          <h3>${esc(c.name)}</h3>
        </button>
      `).join("")
      : '<p class="empty-state">ক্যাটাগরি পাওয়া যায়নি।</p>';
  }

  if (male) {
    const list = homeCategories.filter(c => c.gender === "male");

    male.innerHTML = list.length
      ? list.map(c => `
        <button class="category-card" data-category="${esc(c.name)}">
          <img src="${esc(c.image_url || "")}"
               alt="${esc(c.name)}" loading="lazy">
          <h3>${esc(c.name)}</h3>
        </button>
      `).join("")
      : '<p class="empty-state">ক্যাটাগরি পাওয়া যায়নি।</p>';
  }

  document.querySelectorAll("[data-category]").forEach(b => {
    b.addEventListener("click", () => {
      const select = $("#category");

      if (select) {
        select.value = b.dataset.category;
        renderProducts();
        $("#products")?.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  const select = $("#category");

  if (select) {
    select.innerHTML =
      '<option value="all">সকল ক্যাটাগরি</option>' +
      homeCategories.map(c => `
        <option value="${esc(c.name)}">${esc(c.name)}</option>
      `).join("");
  }
}

function renderProducts() {
  const box = $("#products");
  if (!box) return;

  const q = ($("#search")?.value || "").trim().toLowerCase();
  const cat = $("#category")?.value || "all";

  const list = homeProducts.filter(p =>
    (cat === "all" || p.category === cat) &&
    (`${p.name} ${p.details || ""}`).toLowerCase().includes(q)
  );

  if ($("#product-total")) {
    $("#product-total").textContent = `${list.length}টি পণ্য`;
  }

  box.innerHTML = list.length
    ? list.map(p => {
        const imgs = imageList(p);
        const inStock = Number(p.stock) > 0;

        return `
          <div class="product-card">
            <a href="product.html?id=${encodeURIComponent(p.id)}">
              <img src="${esc(imgs[0] || "")}"
                   alt="${esc(p.name)}" loading="lazy">
            </a>

            <div class="product-info">
              <h3>${esc(p.name)}</h3>
              <div class="price">৳${money(p.price)}</div>
              <div class="stock">
                ${inStock ? `স্টক: ${p.stock}টি` : "স্টক শেষ"}
              </div>

              <div class="product-actions">
                <button class="add-cart" data-add="${p.id}"
                  ${!inStock ? "disabled" : ""}>Add to Cart</button>

                <button class="buy-now" data-buy="${p.id}"
                  ${!inStock ? "disabled" : ""}>Buy Now</button>

                <button class="whatsapp-btn" data-wa="${p.id}">
                  WhatsApp
                </button>
              </div>
            </div>
          </div>
        `;
      }).join("")
    : '<p class="empty-state">এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই।</p>';

  box.querySelectorAll("[data-add]").forEach(b => {
    b.onclick = () => {
      const p = homeProducts.find(x => String(x.id) === b.dataset.add);
      if (p) addItem(p);
    };
  });

  box.querySelectorAll("[data-buy]").forEach(b => {
    b.onclick = () => {
      const p = homeProducts.find(x => String(x.id) === b.dataset.buy);
      if (!p) return;

      cart = [{
        id: p.id,
        name: p.name,
        price: Number(p.price),
        image_url: imageList(p)[0] || "",
        qty: 1
      }];

      saveCart();
      renderCart();
      showModal("cart-modal");
    };
  });

  box.querySelectorAll("[data-wa]").forEach(b => {
    b.onclick = () => {
      const p = homeProducts.find(x => String(x.id) === b.dataset.wa);
      if (!p) return;

      const msg =
        `আসসালামু আলাইকুম, আমি এই পণ্যটি নিতে চাই:%0A` +
        `পণ্য: ${encodeURIComponent(p.name)}%0A` +
        `দাম: ৳${p.price}`;

      window.open(
        `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`,
        "_blank",
        "noopener"
      );
    };
  });
}

async function loadHome() {
  if ($("#year")) {
    $("#year").textContent = new Date().getFullYear();
  }

  const categoryResult = await db
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (categoryResult.error) {
    console.error("Category load failed:", categoryResult.error);
  } else {
    homeCategories = categoryResult.data || [];
    renderCategories();
  }

  const productResult = await db
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (productResult.error) {
    if ($("#products")) {
      $("#products").innerHTML =
        '<p class="empty-state">পণ্য লোড হয়নি। পরে আবার চেষ্টা করুন।</p>';
    }
    return;
  }

  homeProducts = productResult.data || [];

  $("#search")?.addEventListener("input", renderProducts);
  $("#category")?.addEventListener("change", renderProducts);

  renderProducts();
}

function maybeOpenCheckout() {
  if (new URLSearchParams(location.search).get("checkout") === "1") {
    renderCart();
    showModal("cart-modal");
  }
}

// ==========================================
// PRODUCT DETAILS PAGE
// ==========================================

async function loadProduct() {
  const id = new URLSearchParams(location.search).get("id");
  const box = $("#product-detail");

  if (!box) return;

  if (!id) {
    box.innerHTML = '<div class="empty">পণ্য পাওয়া যায়নি।</div>';
    return;
  }

  const { data: p, error } = await db
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !p) {
    box.innerHTML =
      '<div class="empty">পণ্যটি পাওয়া যায়নি বা আর উপলভ্য নেই।</div>';
    return;
  }

  const imgs = imageList(p);
  let current = 0;
  const link = location.href;
  const inStock = Number(p.stock) > 0;

  box.innerHTML = `
    <div class="gallery">
      <div class="main-photo-wrap">
        <img id="main-photo" class="main-photo"
             src="${esc(imgs[0] || "")}" alt="${esc(p.name)}">
        <button id="prev-photo" class="gallery-arrow prev">‹</button>
        <button id="next-photo" class="gallery-arrow next">›</button>
        <span class="photo-count" id="photo-count"></span>
      </div>
      <div class="thumbs" id="thumbs"></div>
    </div>

    <section class="detail-info">
      <span class="tag">${esc(p.category)}</span>
      <h1>${esc(p.name)}</h1>
      <p class="stock">${inStock ? `স্টক: ${p.stock}টি` : "স্টক শেষ"}</p>
      <div class="detail-price">
        ৳${money(p.price)}
        ${p.old_price ? `<span class="old-price">৳${money(p.old_price)}</span>` : ""}
      </div>

      <div class="detail-actions">
        <button id="detail-cart" class="gold"
          ${!inStock ? "disabled" : ""}>Add to Cart</button>
        <button id="buy-now" class="outline"
          ${!inStock ? "disabled" : ""}>Buy Now</button>
        <button id="detail-wa" class="whatsapp">WhatsApp</button>
      </div>

      <div class="detail-description">
        ${esc(p.details || "এই পণ্যের বিস্তারিত জানতে WhatsApp-এ যোগাযোগ করুন।").replace(/\n/g, "<br>")}
      </div>
    </section>
  `;

  const update = () => {
    if (!imgs.length) return;

    $("#main-photo").src = imgs[current];
    $("#photo-count").textContent = `${current + 1} / ${imgs.length}`;

    $("#thumbs").innerHTML = imgs.map((u, i) => `
      <button class="thumb ${i === current ? "active" : ""}"
              data-index="${i}">
        <img src="${esc(u)}" alt="ছবি ${i + 1}">
      </button>
    `).join("");

    $("#thumbs").querySelectorAll("button").forEach(b => {
      b.onclick = () => {
        current = Number(b.dataset.index);
        update();
      };
    });
  };

  if (imgs.length) {
    update();

    $("#prev-photo").onclick = () => {
      current = (current - 1 + imgs.length) % imgs.length;
      update();
    };

    $("#next-photo").onclick = () => {
      current = (current + 1) % imgs.length;
      update();
    };
  } else {
    $(".main-photo-wrap").innerHTML =
      '<div class="empty">ছবি দেওয়া হয়নি</div>';
    $("#thumbs").remove();
  }

  $("#detail-cart").onclick = () => addItem(p);

  $("#buy-now").onclick = () => {
    cart = [{
      id: p.id,
      name: p.name,
      price: Number(p.price),
      image_url: imgs[0] || "",
      qty: 1
    }];

    saveCart();
    location.href = "index.html?checkout=1";
  };

  $("#detail-wa").onclick = () => {
    const msg =
      `আসসালামু আলাইকুম, আমি এই পণ্যটি অর্ডার করতে চাই:%0A` +
      `পণ্য: ${encodeURIComponent(p.name)}%0A` +
      `দাম: ৳${p.price}%0A` +
      `লিংক: ${encodeURIComponent(link)}`;

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`,
      "_blank",
      "noopener"
    );
  };

  document.title = `${p.name} | BASTOB GOLPO SHOP`;
}

// ==========================================
// ADMIN PANEL
// ==========================================

let editingId = null;
let currentUser = null;
let adminProducts = [];
let adminCategories = [];

function setAdmin(on) {
  $("#login-area")?.classList.toggle("hidden", on);
  $("#dashboard")?.classList.toggle("hidden", !on);

  if (on) {
    if ($("#admin-email")) {
      $("#admin-email").textContent = currentUser?.email || "";
    }
    loadAdminData();
  }
}

// Admin login verification
async function requireAdmin() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    console.error(error);
    setAdmin(false);
    return;
  }

  currentUser = data.session?.user || null;

  if (currentUser?.id !== ADMIN_UID) {
    if (currentUser) await db.auth.signOut();

    currentUser = null;
    setAdmin(false);
    return;
  }

  setAdmin(true);
}

// Admin navigation
function initAdminNavigation() {
  document.querySelectorAll("[data-admin-view]").forEach(btn => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.adminView;

      const sections = [
        "admin-home",
        "categories-section",
        "products-section",
        "orders-section",
        "stock-section"
      ];

      sections.forEach(id => {
        const section = $("#" + id);
        if (section) {
          section.classList.toggle("hidden", id !== target);
        }
      });

      document.querySelectorAll("[data-admin-view]").forEach(b => {
        b.classList.toggle("active", b === btn);
      });

      if (target === "stock-section") renderStock();
      if (target === "categories-section") renderAdminCategories();
      if (target === "products-section") loadAdminProducts();
      if (target === "orders-section") loadOrders();
    });
  });
}

async function loadAdminData() {
  await Promise.all([
    loadAdminCategories(),
    loadAdminProducts(),
    loadOrders()
  ]);

  renderStock();
  renderAdminCategories();
  updateAdminSummary();
}

function updateAdminSummary() {
  const productCount = adminProducts.length;
  const orderCount = document.querySelectorAll("#admin-orders .order-row").length;

  const p = $("#admin-product-count");
  const o = $("#admin-order-count");

  if (p) p.textContent = productCount;
  if (o) o.textContent = orderCount;
}

// ==========================================
// ADMIN CATEGORIES
// ==========================================

async function loadAdminCategories() {
  const { data, error } = await db
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Categories:", error);
    toast("ক্যাটাগরি লোড হয়নি");
    return;
  }

  adminCategories = data || [];
  updateProductCategoryOptions();
}

function updateProductCategoryOptions() {
  const select = $("#product-category");
  if (!select) return;

  const current = select.value;

  select.innerHTML =
    '<option value="">ক্যাটাগরি নির্বাচন করুন</option>' +
    adminCategories
      .filter(c => c.is_active)
      .map(c => `
        <option value="${esc(c.name)}">${esc(c.name)}</option>
      `).join("");

  if (adminCategories.some(c => c.name === current && c.is_active)) {
    select.value = current;
  }
}

function renderAdminCategories() {
  const female = $("#female-admin-categories");
  const male = $("#male-admin-categories");

  const makeCard = c => `
    <div class="admin-category-card">
      <div class="admin-category-image">
        <img src="${esc(c.image_url || "")}"
             alt="${esc(c.name)}"
             onerror="this.style.display='none'">
        <button type="button"
                class="category-upload-btn"
                data-cat-upload="${c.id}"
                title="ছবি আপলোড">+</button>
        <input type="file"
               accept="image/*"
               hidden
               data-cat-file="${c.id}">
      </div>

      <div class="admin-category-info">
        <b>${esc(c.name)}</b>
        <button type="button"
                class="category-rename-btn"
                data-cat-rename="${c.id}"
                title="নাম পরিবর্তন">✎</button>
      </div>
    </div>
  `;

  if (female) {
    female.innerHTML = adminCategories
      .filter(c => c.gender === "female")
      .map(makeCard).join("") ||
      '<p class="muted">কোনো ক্যাটাগরি নেই।</p>';
  }

  if (male) {
    male.innerHTML = adminCategories
      .filter(c => c.gender === "male")
      .map(makeCard).join("") ||
      '<p class="muted">কোনো ক্যাটাগরি নেই।</p>';
  }

  document.querySelectorAll("[data-cat-upload]").forEach(btn => {
    btn.onclick = () => {
      const input = document.querySelector(
        `[data-cat-file="${btn.dataset.catUpload}"]`
      );
      input?.click();
    };
  });

  document.querySelectorAll("[data-cat-file]").forEach(input => {
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      await uploadCategoryImage(input.dataset.catFile, file);
      input.value = "";
    };
  });

  document.querySelectorAll("[data-cat-rename]").forEach(btn => {
    btn.onclick = () => renameCategory(btn.dataset.catRename);
  });
}

async function uploadCategoryImage(id, file) {
  if (!file.type.startsWith("image/")) {
    toast("শুধু ছবির ফাইল নির্বাচন করুন");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast("ছবির সাইজ ৫ MB-এর কম রাখুন");
    return;
  }

  const category = adminCategories.find(
    c => String(c.id) === String(id)
  );

  if (!category) return;

  toast("ক্যাটাগরির ছবি আপলোড হচ্ছে…");

  try {
    const ext = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const path =
      `categories/${id}-${Date.now()}.${ext}`;

    const { error: uploadError } = await db.storage
      .from("product-images")
      .upload(path, file, {
        upsert: false,
        contentType: file.type
      });

    if (uploadError) throw uploadError;

    const publicUrl = db.storage
      .from("product-images")
      .getPublicUrl(path).data.publicUrl;

    const { error: updateError } = await db
      .from("categories")
      .update({ image_url: publicUrl })
      .eq("id", id);

    if (updateError) throw updateError;

    await loadAdminCategories();
    renderAdminCategories();

    toast("ক্যাটাগরির ছবি আপলোড হয়েছে");

  } catch (err) {
    console.error("Category image upload:", err);
    toast("ছবি আপলোড হয়নি: " + (err.message || "Permission পরীক্ষা করুন"));
  }
}

async function renameCategory(id) {
  const category = adminCategories.find(
    c => String(c.id) === String(id)
  );

  if (!category) return;

  const newName = prompt(
    "নতুন ক্যাটাগরির নাম লিখুন:",
    category.name
  );

  if (newName === null) return;

  const name = newName.trim();

  if (!name) {
    toast("ক্যাটাগরির নাম খালি রাখা যাবে না");
    return;
  }

  if (name === category.name) return;

  const duplicate = adminCategories.some(c =>
    c.gender === category.gender &&
    c.name.toLowerCase() === name.toLowerCase() &&
    String(c.id) !== String(id)
  );

  if (duplicate) {
    toast("এই নামে ক্যাটাগরি আগে থেকেই আছে");
    return;
  }

  if (!confirm(
    `ক্যাটাগরির নাম "${category.name}" থেকে "${name}" করবেন?\n\nএই ক্যাটাগরির পণ্যগুলোর নামও আপডেট হবে।`
  )) return;

  try {
    // First update products belonging to this category.
    const { error: productError } = await db
      .from("products")
      .update({ category: name })
      .eq("category", category.name);

    if (productError) throw productError;

    // Then update category name.
    const { error: categoryError } = await db
      .from("categories")
      .update({ name })
      .eq("id", id);

    if (categoryError) {
      throw new Error(
        "পণ্যের ক্যাটাগরি আপডেট হয়েছে, কিন্তু ক্যাটাগরির নাম আপডেট হয়নি: " +
        categoryError.message
      );
    }

    await loadAdminCategories();
    await loadAdminProducts();
    renderAdminCategories();

    toast("ক্যাটাগরির নাম পরিবর্তন হয়েছে");

  } catch (err) {
    console.error("Rename category:", err);
    toast("নাম পরিবর্তন হয়নি: " + err.message);
  }
}

// ==========================================
// ADMIN PRODUCTS
// ==========================================

async function loadAdminProducts() {
  const box = $("#admin-products");
  if (box) box.textContent = "পণ্য লোড হচ্ছে…";

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (box) box.textContent = "পণ্য তালিকা লোড হয়নি।";
    console.error(error);
    return;
  }

  adminProducts = data || [];
  renderAdminProducts();
  renderStock();
  updateAdminSummary();
}

function renderAdminProducts() {
  const box = $("#admin-products");
  if (!box) return;

  const q = ($("#admin-product-search")?.value || "")
    .trim()
    .toLowerCase();

  const filtered = adminProducts.filter(p =>
    `${p.name} ${p.category || ""}`.toLowerCase().includes(q)
  );

  box.innerHTML = filtered.map(p => `
    <div class="admin-row">
      <div class="grow">
        <b>${esc(p.name)}</b>
        <div class="muted">
          ৳${money(p.price)} · ${esc(p.category)} ·
          স্টক ${p.stock} ·
          ${p.is_active ? "সক্রিয়" : "লুকানো"} ·
          ${imageList(p).length}টি ছবি
        </div>
      </div>
      <button class="outline" data-edit="${p.id}">এডিট</button>
      <button class="outline" data-delete="${p.id}">ডিলিট</button>
    </div>
  `).join("") || '<p class="muted">কোনো পণ্য পাওয়া যায়নি।</p>';

  box.querySelectorAll("[data-edit]").forEach(b => {
    b.onclick = () => editProduct(b.dataset.edit);
  });

  box.querySelectorAll("[data-delete]").forEach(b => {
    b.onclick = () => deleteProduct(b.dataset.delete);
  });
}

function editProduct(id) {
  const p = adminProducts.find(x => String(x.id) === String(id));
  if (!p) return;

  editingId = p.id;

  const f = $("#product-form");
  if (!f) return;

  updateProductCategoryOptions();

  ["name", "category", "price", "old_price", "details", "stock"]
    .forEach(k => {
      if (f.elements[k]) f.elements[k].value = p[k] ?? "";
    });

  if ($("#product-form-title")) {
    $("#product-form-title").textContent =
      "পণ্য এডিট করুন (নতুন ছবি যোগ করতে পারেন)";
  }

  $("#cancel-edit")?.classList.remove("hidden");

  f.scrollIntoView({ behavior: "smooth" });
}

async function deleteProduct(id) {
  if (!confirm("এই পণ্যটি ডিলিট করবেন?")) return;

  const { error } = await db
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    toast("ডিলিট হয়নি: " + error.message);
    return;
  }

  await loadAdminProducts();
  toast("পণ্য ডিলিট হয়েছে");
}

async function loadExistingImages(id) {
  const { data, error } = await db
    .from("products")
    .select("image_urls,image_url")
    .eq("id", id)
    .single();

  if (error) return [];

  return imageList(data);
}

async function saveProduct(e) {
  e.preventDefault();

  const f = e.target;
  const fd = new FormData(f);

  const files = [...(fd.getAll("images") || [])]
    .filter(x => x && x.size);

  if (files.some(x => x.size > 5 * 1024 * 1024)) {
    toast("প্রতিটি ছবি ৫ MB-এর কম রাখুন");
    return;
  }

  const categoryName = String(fd.get("category") || "").trim();

  if (!categoryName) {
    toast("ক্যাটাগরি নির্বাচন করুন");
    return;
  }

  let urls = editingId
    ? await loadExistingImages(editingId)
    : [];

  const btn = f.querySelector('button[type="submit"]');

  if (btn) {
    btn.disabled = true;
    btn.textContent = "সংরক্ষণ হচ্ছে…";
  }

  try {
    for (const file of files) {
      const ext = (file.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      const path =
        `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const up = await db.storage
        .from("product-images")
        .upload(path, file, {
          upsert: false,
          contentType: file.type
        });

      if (up.error) throw up.error;

      urls.push(
        db.storage
          .from("product-images")
          .getPublicUrl(path).data.publicUrl
      );
    }

    const payload = {
      name: String(fd.get("name") || "").trim(),
      category: categoryName,
      price: Number(fd.get("price")),
      old_price: fd.get("old_price")
        ? Number(fd.get("old_price"))
        : null,
      details: fd.get("details"),
      stock: Number(fd.get("stock") || 0),
      is_active: true,
      image_urls: urls,
      image_url: urls[0] || null
    };

    const result = editingId
      ? await db.from("products").update(payload).eq("id", editingId)
      : await db.from("products").insert(payload);

    if (result.error) throw result.error;

    editingId = null;
    f.reset();

    if ($("#product-form-title")) {
      $("#product-form-title").textContent = "নতুন পণ্য যোগ করুন";
    }

    $("#cancel-edit")?.classList.add("hidden");

    if ($("#admin-message")) {
      $("#admin-message").textContent = "পণ্য সংরক্ষণ হয়েছে।";
    }

    await loadAdminProducts();
    toast("পণ্য সংরক্ষণ হয়েছে");

  } catch (err) {
    console.error("Save product failed:", err);

    if ($("#admin-message")) {
      $("#admin-message").textContent =
        "পণ্য সংরক্ষণ হয়নি। Supabase policy/Storage পরীক্ষা করুন।";
    }

    toast("পণ্য সংরক্ষণ হয়নি: " + (err.message || ""));

  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "পণ্য সংরক্ষণ করুন";
    }
  }
}

// ==========================================
// ADMIN ORDERS
// ==========================================

async function loadOrders() {
  const box = $("#admin-orders");
  if (!box) return;

  box.textContent = "অর্ডার লোড হচ্ছে…";

  const { data, error } = await db
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    box.textContent = "অর্ডার লোড হয়নি।";
    console.error(error);
    return;
  }

  box.innerHTML = (data || []).map(o => `
    <div class="order-row">
      <div class="grow">
        <b>অর্ডার #${o.id} · ${esc(o.customer_name)}</b>
        · ${esc(o.phone)}
        <div class="muted" style="white-space:pre-line">
          ${esc(o.address)}
        </div>
        <div class="muted">
          ${(o.items || []).map(i =>
            `${esc(i.name)} × ${i.quantity}`
          ).join(", ")}
          · ৳${money(o.total)}
        </div>
      </div>

      <select data-order="${o.id}" data-current="${esc(o.status)}">
        <option value="pending" ${o.status === "pending" ? "selected" : ""}>নতুন</option>
        <option value="processing" ${o.status === "processing" ? "selected" : ""}>প্রসেসিং</option>
        <option value="completed" ${o.status === "completed" ? "selected" : ""}>সম্পন্ন</option>
        <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>বাতিল</option>
      </select>
    </div>
  `).join("") || '<p class="muted">এখনো কোনো অর্ডার আসেনি।</p>';

  box.querySelectorAll("[data-order]").forEach(s => {
    s.onchange = async () => {
      s.disabled = true;

      const { error } = await db.rpc(
        "update_order_status",
        {
          p_order_id: Number(s.dataset.order),
          p_new_status: s.value
        }
      );

      if (error) {
        toast("অর্ডার আপডেট হয়নি: " + error.message);
        s.value = s.dataset.current;
      } else {
        s.dataset.current = s.value;

        toast(
          s.value === "cancelled"
            ? "অর্ডার বাতিল; স্টক ফেরত যোগ হয়েছে"
            : "অর্ডার আপডেট হয়েছে"
        );
      }

      s.disabled = false;
      await loadAdminProducts();
    };
  });

  updateAdminSummary();
}

// ==========================================
// ADMIN STOCK
// ==========================================

function renderStock() {
  const box = $("#admin-stock-list");
  if (!box) return;

  const list = [...adminProducts].sort(
    (a, b) => Number(a.stock) - Number(b.stock)
  );

  box.innerHTML = list.map(p => `
    <div class="admin-row">
      <div class="grow">
        <b>${esc(p.name)}</b>
        <div class="muted">${esc(p.category)}</div>
      </div>
      <b>${Number(p.stock)}টি</b>
      <span class="muted">
        ${Number(p.stock) <= 0 ? "স্টক শেষ" :
          Number(p.stock) <= 5 ? "স্টক কম" : "পর্যাপ্ত"}
      </span>
    </div>
  `).join("") || '<p class="muted">কোনো পণ্য নেই।</p>';
}

// ==========================================
// ADMIN LOGIN AND STARTUP
// ==========================================

function initAdmin() {
  initAdminNavigation();

  $("#login-form")?.addEventListener("submit", async e => {
    e.preventDefault();

    const fd = new FormData(e.target);

    const { data, error } = await db.auth.signInWithPassword({
      email: fd.get("email"),
      password: fd.get("password")
    });

    if (error || data?.user?.id !== ADMIN_UID) {
      if (data?.user) await db.auth.signOut();

      if ($("#admin-message")) {
        $("#admin-message").textContent =
          "লগইন তথ্য ভুল অথবা এই অ্যাকাউন্টের অ্যাডমিন অনুমতি নেই।";
      }

      return;
    }

    currentUser = data.user;
    e.target.reset();

    if ($("#admin-message")) {
      $("#admin-message").textContent = "";
    }

    setAdmin(true);
  });

  $("#logout")?.addEventListener("click", async () => {
    await db.auth.signOut();

    currentUser = null;
    setAdmin(false);

    toast("লগআউট হয়েছে");
  });

  $("#product-form")?.addEventListener("submit", saveProduct);

  $("#cancel-edit")?.addEventListener("click", () => {
    editingId = null;

    $("#product-form")?.reset();

    if ($("#product-form-title")) {
      $("#product-form-title").textContent = "নতুন পণ্য যোগ করুন";
    }

    $("#cancel-edit")?.classList.add("hidden");
  });

  $("#admin-product-search")?.addEventListener(
    "input",
    renderAdminProducts
  );

  requireAdmin();
}

// ==========================================
// PAGE START
// ==========================================

if (page === "home") {
  loadHome();
  maybeOpenCheckout();

} else if (page === "product") {
  loadProduct();

} else if (page === "admin") {
  initAdmin();
}
