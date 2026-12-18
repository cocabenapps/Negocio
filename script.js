// ============================
// CONFIGURACIÓN
// ============================
const CONFIG = {
  minorista: { whatsapp: "5359371917", etiqueta: "Minorista" },
  mayorista: { whatsapp: "5353203180", etiqueta: "Mayorista" }
};

const MONEDA = "USD $";
let tasaCup = 980; // Valor por defecto si config.json falla

// ============================
// ESTADO GLOBAL
// ============================
let productos = [];
let carrito = JSON.parse(localStorage.getItem("carrito_rb")) || [];
let modoActual = localStorage.getItem("modo_rb") || "minorista";
let categoriaActual = "Todos";
let busqueda = "";
let temaActual = localStorage.getItem("tema_rb") || "light";
let productoModalActual = null;

// Aplicar tema guardado al cargar
document.documentElement.setAttribute("data-theme", temaActual);

// Helper: Escapar HTML para evitar XSS
const esc = (str) => String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Helper: Formatear CUP con separador de miles
const fmtCup = (usd) => Math.round(usd * tasaCup).toLocaleString('es-CU');

// ============================
// ICONOS SVG DE CATEGORÍAS
// ============================
const CATEGORIAS_ICONOS = {
  "Todos": `<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>`,
  "Electrónicos": `<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>`,
  "Ropa": `<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>`,
  "Juguetes": `<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>`,
  "Accesorios": `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
  "Joyería": `<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/>`,
  "Otros": `<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>`
};

// ============================
// TEMA CLARO / OSCURO
// ============================
function toggleTheme() {
  temaActual = temaActual === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", temaActual);
  localStorage.setItem("tema_rb", temaActual);
  actualizarIconoTema();
}

function actualizarIconoTema() {
  const icon = document.getElementById("themeIcon");
  if (!icon) return;
  if (temaActual === "dark") {
    icon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
  } else {
    icon.innerHTML = `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;
  }
}

// ============================
// 1. CARGAR PRODUCTOS, PORTADA Y CONFIG
// ============================
async function cargarProductos() {
  try {
    const respuesta = await fetch('productos.json');
    if (!respuesta.ok) throw new Error("No se pudo cargar el JSON");
    productos = await respuesta.json();
    init();
  } catch (error) {
    console.error("Error cargando productos:", error);
    const grid = document.getElementById("grid");
    if (grid) grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--red);padding:40px;">Error al cargar el catálogo. Verifica tu conexión.</p>`;
  }
}

async function cargarPortada() {
  try {
    const r = await fetch('productos-portada.json');
    if (!r.ok) throw new Error("No portada");
    const data = await r.json();
    const cont = document.getElementById("heroSlides");
    cont.innerHTML = data.portada.map(s => `
      <a class="hero-slide" href="#productos" aria-label="${esc(s.titulo || 'Portada')}">
        <img src="${esc(s.img)}" alt="${esc(s.titulo || 'Portada')}" onerror="this.style.display='none'">
      </a>
    `).join("");
    iniciarAutoCarrusel();
  } catch (e) {
    const cont = document.getElementById("heroSlides");
    if (cont) cont.innerHTML = `
      <div class="hero-slide">
        <div class="hero-slide-content" style="display:flex;">
          <h1>Richardo Brito</h1>
          <p>Catálogo online · Electrónica, accesorios y más.</p>
        </div>
      </div>`;
  }
}

async function cargarConfig() {
  try {
    const r = await fetch('config.json');
    if (!r.ok) throw new Error("No config");
    const data = await r.json();
    if (typeof data.tasaCup === "number" && data.tasaCup > 0) {
      tasaCup = data.tasaCup;
    }
  } catch (e) {
    console.warn("No se pudo cargar config.json, usando tasa por defecto:", tasaCup);
  }
}

// ============================
// AUTO-CARRUSEL DE PORTADAS
// ============================
let heroAutoTimer = null;
let heroPausado = false;

function iniciarAutoCarrusel() {
  const cont = document.getElementById("heroSlides");
  if (!cont) return;
  if (heroAutoTimer) clearInterval(heroAutoTimer);
  heroAutoTimer = setInterval(() => {
    if (heroPausado) return;
    const slides = cont.querySelectorAll(".hero-slide");
    if (slides.length < 2) return;
    const ancho = cont.clientWidth;
    const actual = Math.round(cont.scrollLeft / ancho);
    const siguiente = (actual + 1) % slides.length;
    cont.scrollTo({ left: siguiente * ancho, behavior: "smooth" });
  }, 5000);
}

function pausarAutoCarrusel() {
  heroPausado = true;
  clearTimeout(window._heroReanudar);
  window._heroReanudar = setTimeout(() => { heroPausado = false; }, 8000);
}

document.addEventListener("DOMContentLoaded", () => {
  const cont = document.getElementById("heroSlides");
  if (!cont) return;
  cont.addEventListener("touchstart", pausarAutoCarrusel, { passive: true });
  cont.addEventListener("mousedown", pausarAutoCarrusel);
  cont.addEventListener("wheel", pausarAutoCarrusel, { passive: true });
});

// ============================
// 2. INICIALIZACIÓN DE UI
// ============================
async function init() {
  await cargarConfig(); // ← Cargar tasa antes de renderizar
  const btnMin = document.getElementById("btnMinorista");
  const btnMay = document.getElementById("btnMayorista");
  if (btnMin) btnMin.classList.toggle("active", modoActual === "minorista");
  if (btnMay) btnMay.classList.toggle("active", modoActual === "mayorista");

  actualizarContactoUI();
  actualizarIconoTema();
  cargarPortada();
  renderCategorias();
  renderProductos();
  renderCarrito();
  actualizarEstado();
  setInterval(actualizarEstado, 60000);
}

// Helper: Precio según modo
function precioDe(p) {
  return modoActual === "mayorista" ? p.precioMayor : p.precioMinor;
}

// ============================
// 3. CAMBIO DE MODO
// ============================
function cambiarModo(modo) {
  if (modo === modoActual) return;
  if (carrito.length > 0) {
    if (!confirm("Cambiar de modo vaciará el carrito actual. ¿Continuar?")) return;
  }
  carrito = [];
  modoActual = modo;
  guardar();
  const btnMin = document.getElementById("btnMinorista");
  const btnMay = document.getElementById("btnMayorista");
  if (btnMin) btnMin.classList.toggle("active", modo === "minorista");
  if (btnMay) btnMay.classList.toggle("active", modo === "mayorista");
  actualizarContactoUI();
  renderProductos();
  renderCarrito();
  if (productoModalActual) {
    const mp = document.getElementById("modalPrecio");
    if (mp) mp.innerHTML = `${MONEDA}${precioDe(productoModalActual).toFixed(2)}<span class="modal-price-cup">≈ ${fmtCup(precioDe(productoModalActual))} CUP</span>`;
  }
}

function actualizarContactoUI() {
  const cfg = CONFIG[modoActual];
  const wa = document.getElementById("waContact");
  if (wa) wa.href = `https://wa.me/${cfg.whatsapp}`;
  const lbl = document.getElementById("waLabel");
  if (lbl) lbl.textContent = `WhatsApp · ${cfg.etiqueta}`;
  const num = document.getElementById("waNumber");
  if (num) num.textContent = modoActual === "mayorista" ? "+53 53203180" : "+53 59371917";
}

// ============================
// 4. CATEGORÍAS Y PRODUCTOS
// ============================
function renderCategorias() {
  const cats = ["Todos", "Electrónicos", "Ropa", "Juguetes", "Accesorios", "Joyería", "Otros"];
  const cont = document.getElementById("categories");
  if (!cont) return;
  cont.innerHTML = cats.map(c => `
    <button class="cat-chip ${c === categoriaActual ? 'active' : ''}" onclick="filtrarCat('${c}')">
      <svg viewBox="0 0 24 24">${CATEGORIAS_ICONOS[c]}</svg>
      <span>${c}</span>
    </button>
  `).join("");
}

function filtrarCat(cat) {
  categoriaActual = cat;
  renderCategorias();
  renderProductos();
}

function renderProductos() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  const filtrados = productos.filter(p => {
    const matchCat = categoriaActual === "Todos" || p.cat === categoriaActual;
    const matchBusq = p.nombre.toLowerCase().includes(busqueda.toLowerCase());
    return matchCat && matchBusq;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px;">No se encontraron productos.</p>`;
    return;
  }

  grid.innerHTML = filtrados.map(p => {
    const precio = precioDe(p);
    return `
    <div class="card">
      <img src="${esc(p.img)}" alt="${esc(p.nombre)}" loading="lazy"
           onclick="abrirModalProducto(${p.id})"
           style="cursor:pointer"
           onerror="this.src='https://placehold.co/400x300/eee/999?text=Sin+Imagen'">
      <div class="card-body">
        <div class="card-cat">${esc(p.cat)}</div>
        <div class="card-title" onclick="abrirModalProducto(${p.id})" style="cursor:pointer">${esc(p.nombre)}</div>
        <div class="card-desc">${esc(p.descripcion)}</div>
        <div class="card-price">${MONEDA}${precio.toFixed(2)}</div>
        <div class="card-price-cup">≈ ${fmtCup(precio)} CUP</div>
        <button class="add-btn" onclick="agregarCarrito(${p.id}, this)">
          <svg class="icon icon-sm" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Agregar
        </button>
      </div>
    </div>
  `}).join("");
}

// ============================
// 5. MODAL DE PRODUCTO
// ============================
function abrirModalProducto(id) {
  const prod = productos.find(p => p.id === id);
  if (!prod) return;
  productoModalActual = prod;
  const img = document.getElementById("modalImg");
  if (img) {
    img.src = prod.img;
    img.alt = prod.nombre;
    img.onerror = () => { img.src = 'https://placehold.co/600x600/eee/999?text=Sin+Imagen'; };
  }
  const cat = document.getElementById("modalCat"); if (cat) cat.textContent = prod.cat;
  const nom = document.getElementById("modalNombre"); if (nom) nom.textContent = prod.nombre;
  const desc = document.getElementById("modalDesc"); if (desc) desc.textContent = prod.descripcion;
  const prec = document.getElementById("modalPrecio");
  if (prec) {
    prec.innerHTML = `${MONEDA}${precioDe(prod).toFixed(2)}<span class="modal-price-cup">≈ ${fmtCup(precioDe(prod))} CUP</span>`;
  }
  const modal = document.getElementById("productModal");
  if (modal) modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function cerrarModalProducto() {
  const modal = document.getElementById("productModal");
  if (modal) modal.classList.remove("open");
  document.body.style.overflow = "";
  productoModalActual = null;
}

function agregarDesdeModal() {
  if (!productoModalActual) return;
  agregarCarrito(productoModalActual.id, null);
  cerrarModalProducto();
  toggleCart();
}

document.addEventListener("click", e => {
  const modal = document.getElementById("productModal");
  if (modal && e.target === modal) cerrarModalProducto();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") cerrarModalProducto();
});

// ============================
// 6. CARRITO
// ============================
function agregarCarrito(id, btn) {
  const prod = productos.find(p => p.id === id);
  if (!prod) return;
  const precioActual = precioDe(prod);
  const existe = carrito.find(i => i.id === id && i.modo === modoActual);
  if (existe) {
    existe.cantidad++;
  } else {
    carrito.push({
      id: prod.id,
      nombre: prod.nombre,
      cat: prod.cat,
      img: prod.img,
      precio: precioActual,
      modo: modoActual,
      cantidad: 1
    });
  }
  guardar();
  renderCarrito();
  if (btn) {
    const htmlOriginal = btn.innerHTML;
    btn.innerHTML = `<svg class="icon icon-sm" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> Agregado`;
    btn.classList.add("added");
    setTimeout(() => {
      btn.innerHTML = htmlOriginal;
      btn.classList.remove("added");
    }, 1000);
  }
}

function cambiarCantidad(id, modo, delta) {
  const item = carrito.find(i => i.id === id && i.modo === modo);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    carrito = carrito.filter(i => !(i.id === id && i.modo === modo));
  }
  guardar();
  renderCarrito();
}

function eliminarItem(id, modo) {
  carrito = carrito.filter(i => !(i.id === id && i.modo === modo));
  guardar();
  renderCarrito();
}

function renderCarrito() {
  const cont = document.getElementById("cartItems");
  if (!cont) return;
  const count = carrito.reduce((s, i) => s + i.cantidad, 0);
  const cartCount = document.getElementById("cartCount");
  if (cartCount) cartCount.textContent = count;

  if (carrito.length === 0) {
    cont.innerHTML = `<div class="empty">Tu carrito está vacío <br><a href="#productos" class="empty-btn" onclick="toggleCart()">Seguir comprando</a></div>`;
    const total = document.getElementById("total"); if (total) total.innerHTML = `${MONEDA}0.00`;
    const cb = document.getElementById("checkoutBtn"); if (cb) cb.disabled = true;
    return;
  }

  cont.innerHTML = carrito.map(i => `
    <div class="cart-item">
      <img src="${esc(i.img)}" alt="${esc(i.nombre)}" onerror="this.src='https://placehold.co/100x100/eee/999?text=Sin+Img'">
      <div class="cart-item-info">
        <h4>${esc(i.nombre)} <span class="badge-modo">${i.modo}</span></h4>
        <p>${MONEDA}${i.precio.toFixed(2)} c/u</p>
        <p class="cart-price-cup">≈ ${fmtCup(i.precio)} CUP c/u</p>
        <div class="qty-controls">
          <button class="qty-btn" onclick="cambiarCantidad(${i.id}, '${i.modo}', -1)">−</button>
          <span>${i.cantidad}</span>
          <button class="qty-btn" onclick="cambiarCantidad(${i.id}, '${i.modo}', 1)">+</button>
          <button class="remove-btn" onclick="eliminarItem(${i.id}, '${i.modo}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            Eliminar
          </button>
        </div>
      </div>
    </div>
  `).join("");

  const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const totalEl = document.getElementById("total");
  if (totalEl) {
    totalEl.innerHTML = `${MONEDA}${total.toFixed(2)}<span class="total-cup">≈ ${fmtCup(total)} CUP</span>`;
  }
  const cb = document.getElementById("checkoutBtn"); if (cb) cb.disabled = false;
}

function guardar() {
  localStorage.setItem("carrito_rb", JSON.stringify(carrito));
  localStorage.setItem("modo_rb", modoActual);
}

// ============================
// 7. WHATSAPP
// ============================
function sendWhatsApp() {
  if (carrito.length === 0) return;
  const numero = CONFIG[modoActual].whatsapp;
  const modoTexto = modoActual.toUpperCase();
  let mensaje = `🛒 *NUEVO PEDIDO · ${modoTexto}*\n\n`;
  let total = 0;
  carrito.forEach((i, idx) => {
    const subtotal = i.precio * i.cantidad;
    total += subtotal;
    mensaje += `${idx + 1}. ${i.nombre}\n   ${i.cantidad} x ${MONEDA}${i.precio.toFixed(2)} = ${MONEDA}${subtotal.toFixed(2)}\n   ≈ ${fmtCup(subtotal)} CUP\n\n`;
  });
  mensaje += `━━━━━━━━━━━━━━━\n*TOTAL: ${MONEDA}${total.toFixed(2)}*\n*≈ ${fmtCup(total)} CUP*\n\nGracias por su compra 🙌`;
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");
}

// ============================
// 8. UI GENERAL
// ============================
function toggleCart() {
  const panel = document.getElementById("cartPanel");
  const overlay = document.getElementById("overlay");
  if (panel) panel.classList.toggle("open");
  if (overlay) overlay.classList.toggle("open");
}

function toggleMenu() {
  const m = document.getElementById("mobileMenu");
  if (m) m.classList.toggle("open");
}

const searchInput = document.getElementById("search");
if (searchInput) {
  searchInput.addEventListener("input", e => {
    busqueda = e.target.value;
    renderProductos();
  });
}

// ============================
// 9. ESTADO ABIERTO / CERRADO
// ============================
function actualizarEstado() {
  const badge = document.getElementById("statusBadge");
  if (!badge) return;
  const ahora = new Date();
  const dia = ahora.getDay();
  const horaDecimal = ahora.getHours() + ahora.getMinutes() / 60;
  const esDiaLaboral = dia >= 1 && dia <= 6;
  const enHorario = horaDecimal >= 9 && horaDecimal < 17;
  if (esDiaLaboral && enHorario) {
    badge.className = "abierto";
    badge.innerHTML = `<span class="dot"></span> Abierto ahora`;
  } else {
    badge.className = "cerrado";
    badge.innerHTML = `<span class="dot"></span> Cerrado ahora`;
  }
}

// ============================
// ARRANCAR
// ============================
cargarProductos();