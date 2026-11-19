// ============================
// CONFIGURACIÓN
// ============================
const CONFIG = {
  minorista: { whatsapp: "5359371917", etiqueta: "Minorista" },
  mayorista: { whatsapp: "5353203180", etiqueta: "Mayorista" }
};

const MONEDA = "USD $";

// ============================
// ESTADO GLOBAL
// ============================
let productos = [];
let carrito = JSON.parse(localStorage.getItem("carrito_rb")) || [];
let modoActual = localStorage.getItem("modo_rb") || "minorista";
let categoriaActual = "Todos";
let busqueda = "";

// Helper: Escapar HTML para evitar XSS
const esc = (str) => String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ============================
// 1. CARGAR PRODUCTOS (FETCH)
// ============================
async function cargarProductos() {
  try {
    const respuesta = await fetch('productos.json');
    if (!respuesta.ok) throw new Error("No se pudo cargar el JSON");
    productos = await respuesta.json();
    
    // Iniciar la vista después de cargar
    init();
  } catch (error) {
    console.error("Error cargando productos:", error);
    document.getElementById("grid").innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--red);padding:40px;">Error al cargar el catálogo. Verifica tu conexión.</p>`;
  }
}

// ============================
// 2. INICIALIZACIÓN DE UI
// ============================
function init() {
  // Sincronizar botones de modo
  document.getElementById("btnMinorista").classList.toggle("active", modoActual === "minorista");
  document.getElementById("btnMayorista").classList.toggle("active", modoActual === "mayorista");
  actualizarContactoUI();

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
  
  // Si hay productos, preguntar antes de vaciar
  if (carrito.length > 0) {
    if (!confirm("Cambiar de modo vaciará el carrito actual. ¿Continuar?")) return;
  }

  carrito = [];
  modoActual = modo;
  guardar();
  
  // Actualizar UI
  document.getElementById("btnMinorista").classList.toggle("active", modo === "minorista");
  document.getElementById("btnMayorista").classList.toggle("active", modo === "mayorista");
  actualizarContactoUI();
  
  renderProductos();
  renderCarrito();
}

function actualizarContactoUI() {
  const cfg = CONFIG[modoActual];
  document.getElementById("waContact").href = `https://wa.me/${cfg.whatsapp}`;
  document.getElementById("waLabel").textContent = `WhatsApp · ${cfg.etiqueta}`;
  document.getElementById("waNumber").textContent = modoActual === "mayorista" ? "+53 53203180" : "+53 59371917";
}

// ============================
// 4. CATEGORÍAS Y PRODUCTOS
// ============================
function renderCategorias() {
  const cats = ["Todos", ...new Set(productos.map(p => p.cat))];
  const cont = document.getElementById("categories");
  cont.innerHTML = cats.map(c =>
    `<button class="cat-chip ${c === categoriaActual ? 'active' : ''}" onclick="filtrarCat('${c}')">${c}</button>`
  ).join("");
}

function filtrarCat(cat) {
  categoriaActual = cat;
  renderCategorias();
  renderProductos();
}

function renderProductos() {
  const grid = document.getElementById("grid");
  const filtrados = productos.filter(p => {
    const matchCat = categoriaActual === "Todos" || p.cat === categoriaActual;
    const matchBusq = p.nombre.toLowerCase().includes(busqueda.toLowerCase());
    return matchCat && matchBusq;
  });

  if (filtrados.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px;">No se encontraron productos.</p>`;
    return;
  }

  grid.innerHTML = filtrados.map(p => `
    <div class="card">
      <img src="${p.img}" alt="${esc(p.nombre)}" loading="lazy" onerror="this.src='https://placehold.co/400x300/1a1a1a/d4af37?text=Sin+Imagen'">
      <div class="card-body">
        <div class="card-cat">${esc(p.cat)}</div>
        <div class="card-title">${esc(p.nombre)}</div>
        <div class="card-desc">${esc(p.descripcion)}</div>
        <div class="card-price">${MONEDA}${precioDe(p).toFixed(2)}</div>
        <button class="add-btn" onclick="agregarCarrito(${p.id}, this)">
          <svg class="icon icon-sm" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Agregar
        </button>
      </div>
    </div>
  `).join("");
}

// ============================
// 5. CARRITO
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
  const count = carrito.reduce((s, i) => s + i.cantidad, 0);
  document.getElementById("cartCount").textContent = count;

  if (carrito.length === 0) {
    cont.innerHTML = `<div class="empty">Tu carrito está vacío <br><a href="#productos" class="empty-btn" onclick="toggleCart()">Seguir comprando</a></div>`;
    document.getElementById("total").textContent = `${MONEDA}0.00`;
    document.getElementById("checkoutBtn").disabled = true;
    return;
  }

  cont.innerHTML = carrito.map(i => `
    <div class="cart-item">
      <img src="${i.img}" alt="${esc(i.nombre)}" onerror="this.src='https://placehold.co/100x100/1a1a1a/d4af37?text=Sin+Img'">
      <div class="cart-item-info">
        <h4>${esc(i.nombre)} <span class="badge-modo">${i.modo}</span></h4>
        <p>${MONEDA}${i.precio.toFixed(2)} c/u</p>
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
  document.getElementById("total").textContent = `${MONEDA}${total.toFixed(2)}`;
  document.getElementById("checkoutBtn").disabled = false;
}

function guardar() {
  localStorage.setItem("carrito_rb", JSON.stringify(carrito));
  localStorage.setItem("modo_rb", modoActual);
}

// ============================
// 6. WHATSAPP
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
    mensaje += `${idx + 1}. ${i.nombre}\n   ${i.cantidad} x ${MONEDA}${i.precio.toFixed(2)} = ${MONEDA}${subtotal.toFixed(2)}\n\n`;
  });
  
  mensaje += `━━━━━━━━━━━━━━━\n*TOTAL: ${MONEDA}${total.toFixed(2)}*\n\nGracias por su compra 🙌`;

  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");
}

// ============================
// 7. UI GENERAL (Menú, Buscador, Carrito)
// ============================
function toggleCart() {
  document.getElementById("cartPanel").classList.toggle("open");
  document.getElementById("overlay").classList.toggle("open");
}

function toggleMenu() {
  document.getElementById("mobileMenu").classList.toggle("open");
}

// Buscador escritorio
document.getElementById("search").addEventListener("input", e => {
  busqueda = e.target.value;
  renderProductos();
});

// Buscador móvil
document.getElementById("search-mobile").addEventListener("input", e => {
  busqueda = e.target.value;
  renderProductos();
  // Sincronizar con el buscador de escritorio
  document.getElementById("search").value = busqueda; 
});

// ============================
// 8. ESTADO ABIERTO / CERRADO
// ============================
function actualizarEstado() {
  const badge = document.getElementById("statusBadge");
  if (!badge) return;
  
  const ahora = new Date();
  const dia = ahora.getDay(); // 0 = Domingo, 1 = Lunes, ..., 6 = Sábado
  const horaDecimal = ahora.getHours() + ahora.getMinutes() / 60;
  
  const esDiaLaboral = dia >= 1 && dia <= 6;
  const enHorario = horaDecimal >= 8.5 && horaDecimal < 17; // 8:30 AM a 5:00 PM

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