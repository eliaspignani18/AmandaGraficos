// ═══════════════════════════════════════════
    //  DATOS DEL CATÁLOGO
    // ═══════════════════════════════════════════
    let catalogItems = [];  // se carga desde productos.json

    // ═══════════════════════════════════════════
    //  RENDERIZADO DEL CATÁLOGO
    // ═══════════════════════════════════════════
    const shopGrid = document.getElementById("shop-grid");

    function catBg(cat) {
      const map = { futbol:"linear-gradient(145deg,#d8ecff,#f2f8ff)", simpsons:"linear-gradient(145deg,#fff0b6,#fff8de)", "cine-series":"linear-gradient(145deg,#e7dcff,#f6f1ff)", autos:"linear-gradient(145deg,#ffdbe5,#fff0f5)", argentina:"linear-gradient(145deg,#dcead8,#f4fbf2)" };
      return map[cat] || "#f5f5f5";
    }

    let currentFilter = "all";
    let currentSearch = "";

    let visibles = Catalogo.POR_PAGINA;
    const verMas = document.getElementById("shopMore");
    const contador = document.getElementById("shopCount");
    const buscador = document.getElementById("shopSearch");
    const barraFiltros = document.querySelector(".shop-filters");

    function renderCatalog() {
      let items = Catalogo.ordenar(catalogItems);
      if (currentSearch) items = Catalogo.buscar(items, currentSearch);
      else if (currentFilter !== "all") items = items.filter(i => i.category === currentFilter);

      if (items.length === 0) {
        shopGrid.innerHTML = '<div class="shop-empty">No encontramos stickers que coincidan.<br>Probá con otra palabra, o <a href="https://wa.me/5493417481079">pedínoslo por WhatsApp</a> y te lo hacemos.</div>';
        mostrarHasta(0);
        return;
      }

      // Van todos en la página (Google los lee); los que pasan de "visibles" quedan ocultos hasta tocar "Ver más"
      shopGrid.innerHTML = items.map((item, n) => `
        <article class="shop-card" ${n >= visibles ? "hidden" : ""} data-cat="${item.category}" data-idx="${catalogItems.indexOf(item)}" tabindex="0" role="button" aria-label="Ver ${item.title}">
          <div class="shop-visual" style="background:${catBg(item.category)}">
            <span class="shop-badge">${item.badge}</span>
            ${Catalogo.esNuevo(item) ? '<span class="shop-new">Nuevo</span>' : ""}
            <div class="shop-stack">
              <img class="shop-photo stack-3" src="${encodeURI('images/' + item.file)}" alt="" aria-hidden="true" loading="lazy">
              <img class="shop-photo stack-2" src="${encodeURI('images/' + item.file)}" alt="" aria-hidden="true" loading="lazy">
              <img class="shop-photo stack-1" src="${encodeURI('images/' + item.file)}" alt="Sticker ${item.title} – ${item.badge} – Amanda Gráficos Rosario" loading="lazy">
            </div>
          </div>
          <div class="shop-body">
            <div class="shop-meta">
              <strong>${item.title}</strong>
              <span>${item.meta}</span>
            </div>
            <p>${item.desc}</p>
            <div class="shop-tags">${item.tags.map(t => `<span>${t}</span>`).join("")}</div>
          </div>
          <button class="shop-add-btn" data-idx="${catalogItems.indexOf(item)}" type="button">+ Agregar<span class="shop-add-largo"> al pedido</span></button>
        </article>
      `).join("");
      mostrarHasta(items.length);

      // Click en botón o card → abrir modal
      shopGrid.querySelectorAll(".shop-add-btn").forEach(btn => {
        btn.addEventListener("click", e => { e.stopPropagation(); openModal(+btn.dataset.idx); });
      });
      shopGrid.querySelectorAll(".shop-card").forEach(card => {
        card.addEventListener("click", () => openModal(+card.dataset.idx));
        card.addEventListener("keydown", e => { if (e.key === "Enter") openModal(+card.dataset.idx); });

        // Spotlight glow
        card.addEventListener("mousemove", function(e) {
          var rect = card.getBoundingClientRect();
          card.style.setProperty("--glow-x", (e.clientX - rect.left) + "px");
          card.style.setProperty("--glow-y", (e.clientY - rect.top) + "px");
        });
        card.addEventListener("mouseleave", function() {
          card.style.removeProperty("--glow-x");
          card.style.removeProperty("--glow-y");
        });
      });
    }

    // Contador y botón "Ver más"
    function mostrarHasta(total) {
      const hay = Math.min(visibles, total);
      contador.textContent = total ? `Mostrando ${hay} de ${total}` : "";
      verMas.hidden = hay >= total;
      verMas.textContent = `Ver ${Math.min(Catalogo.POR_PAGINA, total - hay)} más`;
    }
    verMas.addEventListener("click", () => {
      const cards = shopGrid.querySelectorAll(".shop-card"), desde = visibles;
      visibles += Catalogo.POR_PAGINA;
      cards.forEach((c, n) => { c.hidden = n >= visibles; });
      mostrarHasta(cards.length);
      cards[desde]?.focus({ preventScroll: true });
    });

    function marcarFiltro(filtro) {
      currentFilter = filtro;
      document.querySelectorAll(".shop-filter").forEach(b => {
        b.classList.toggle("active", b.dataset.filter === filtro);
        b.setAttribute("aria-pressed", b.dataset.filter === filtro);
      });
    }

    // La barra de categorías queda pegada debajo del encabezado
    const encabezado = document.querySelector("header");
    const medirEncabezado = () => document.documentElement.style.setProperty("--alto-encabezado", encabezado.offsetHeight + "px");
    medirEncabezado();
    window.addEventListener("resize", medirEncabezado);
    function volverArriba() {   // si ya bajó, vuelve al principio de la lista
      const y = shopGrid.getBoundingClientRect().top - barraFiltros.offsetHeight - encabezado.offsetHeight - 12;
      if (y < 0) window.scrollBy({ top: y, behavior: "instant" });
    }

    document.querySelectorAll(".shop-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        currentSearch = ""; buscador.value = "";
        visibles = Catalogo.POR_PAGINA;
        marcarFiltro(btn.dataset.filter);
        renderCatalog();
        volverArriba();
        barraFiltros.scrollTo({ left: btn.offsetLeft - (barraFiltros.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
      });
    });

    // Buscador: siempre busca en todo el catálogo
    buscador.addEventListener("input", (e) => {
      currentSearch = e.target.value.trim();
      visibles = Catalogo.POR_PAGINA;
      marcarFiltro("all");
      if (catalogItems.length) renderCatalog();
    });

    // Cargar productos desde JSON y luego renderizar
    fetch('productos.json')
      .then(r => r.json())
      .then(data => {
        catalogItems = data;
        document.querySelectorAll(".shop-filter").forEach(b => {
          const n = b.dataset.filter === "all" ? data.length : data.filter(i => i.category === b.dataset.filter).length;
          b.insertAdjacentHTML("beforeend", ` <span class="shop-filter-n">${n}</span>`);
        });
        renderCatalog();
      })
      .catch(err => {
        console.error('Error cargando productos:', err);
        document.getElementById('shop-grid').innerHTML =
          '<div class="shop-empty">No pudimos cargar el catálogo. Recargá la página o probá más tarde.</div>';
      });

    // ═══════════════════════════════════════════
    //  MODAL
    // ═══════════════════════════════════════════
    const modal        = document.getElementById("stickerModal");
    const modalImg     = document.getElementById("modalImg");
    const modalVisual  = document.getElementById("modalVisual");
    const modalBadge   = document.getElementById("modalBadge");
    const modalTitle   = document.getElementById("modalTitle");
    const modalDesc    = document.getElementById("modalDesc");
    const modalSize    = document.getElementById("modalSize");
    const modalQty     = document.getElementById("modalQty");
    const modalPrice   = document.getElementById("modalPrice");
    const modalPriceUnit = document.getElementById("modalPriceUnit");
    const modalConfirm = document.getElementById("modalConfirm");
    let currentItem    = null;

    const MINS = {
      vinilo: {
        "Mini (3×3 cm)":      50,   // mínimos acordados el 25/11: que cada pedido deje una ganancia que valga el trabajo
        "Chico (5×5 cm)":     20,
        "Mediano (10×10 cm)": 10,
        "Grande (15×15 cm)":   5,
        "4×4 cm": 30, "6×6 cm": 15, "7×7 cm": 10, "8×8 cm": 10, "9×9 cm": 10,   // medidas intermedias (19/12)
      },
      dtf: {
        "Mini (3×3 cm)":      35,   // DTF: los mismos que publica la página de inicio
        "Chico (5×5 cm)":     14,
        "Mediano (10×10 cm)":  3,
        "4×4 cm": 20, "6×6 cm": 9, "7×7 cm": 6, "8×8 cm": 5, "9×9 cm": 5,   // = primera escala de DTF_PRICE_TABLE
      }
    };

    function checkMins() {
      const errors = [];
      ['vinilo', 'dtf'].forEach(mat => {
        const minsForMat = MINS[mat];
        const totals = {};
        cart.filter(i => (i.material || 'vinilo') === mat).forEach(item => {
          if (minsForMat[item.size] !== undefined)
            totals[item.size] = (totals[item.size] || 0) + item.qty;
        });
        Object.entries(minsForMat).forEach(([size, min]) => {
          if (totals[size] && totals[size] < min)
            errors.push({ size, mat, current: totals[size], min, falta: min - totals[size] });
        });
      });
      return errors;
    }

    // Tabla de precios por tamaño y cantidad (precio real + precio de lista sin descuento).
    // MISMAS tablas que AmandaGestion (ST_PRICE_TABLE y ST_DTF_PRICE_TABLE) e index.html, con las
    // escalas mayoristas: no se muestran (desde MAYORISTA_DESDE dice "a consultar"), pero hacen que
    // los precios por debajo den igual que en Gestión. Si se cambia un precio, cambiarlo en todos lados.
    const PRICE_TABLE = {
      "Mini (3×3 cm)": [
        { qty: 10,  price: 1260,   list: 1520 },
        { qty: 20,  price: 2260,   list: 3040 },
        { qty: 50,  price: 5640,   list: 7590 },
        { qty: 100, price: 10370,  list: 15180 },
        { qty: 200, price: 20210,  list: 30320 },
        { qty: 500, price: 45550,  list: 75820 },
      ],
      "Chico (5×5 cm)": [
        { qty: 10,  price: 3040,   list: 3670 },
        { qty: 20,  price: 5460,   list: 7350 },
        { qty: 50,  price: 13640,  list: 18370 },
        { qty: 100, price: 25090,  list: 36740 },
        { qty: 200, price: 48910,  list: 73370 },
        { qty: 500, price: 110210, list: 183470 },
      ],
      "Mediano (10×10 cm)": [
        { qty: 10,  price: 9870,   list: 14480 },
        { qty: 20,  price: 18470,  list: 29070 },
        { qty: 50,  price: 45970,  list: 72630 },
        { qty: 100, price: 87330,  list: 145370 },
        { qty: 200, price: 164470, list: 290740 },
        { qty: 500, price: 370080, list: 726840 },
      ],
      // Medidas intermedias (19/12/2026), iguales a ST_PRICE_TABLE de AmandaGestion
      "4×4 cm": [
        { qty: 10 , price: 2040  , list: 2460 },
        { qty: 20 , price: 3660  , list: 4930 },
        { qty: 50 , price: 9130  , list: 12290 },
        { qty: 100, price: 16800 , list: 24600 },
        { qty: 200, price: 32740 , list: 49120 },
        { qty: 500, price: 73780 , list: 122820 },
      ],
      "6×6 cm": [
        { qty: 10 , price: 4210  , list: 5300 },
        { qty: 20 , price: 7620  , list: 10600 },
        { qty: 50 , price: 19020 , list: 26500 },
        { qty: 100, price: 35190 , list: 52940 },
        { qty: 200, price: 68190 , list: 105940 },
        { qty: 500, price: 153610, list: 264910 },
      ],
      "7×7 cm": [
        { qty: 10 , price: 5390  , list: 7070 },
        { qty: 20 , price: 9820  , list: 14110 },
        { qty: 50 , price: 24500 , list: 35280 },
        { qty: 100, price: 45600 , list: 70430 },
        { qty: 200, price: 87790 , list: 141090 },
        { qty: 500, price: 197720, list: 352820 },
      ],
      "8×8 cm": [
        { qty: 10 , price: 7220  , list: 9840 },
        { qty: 20 , price: 13270 , list: 19680 },
        { qty: 50 , price: 33070 , list: 49160 },
        { qty: 100, price: 61950 , list: 98160 },
        { qty: 200, price: 118450, list: 196710 },
        { qty: 500, price: 266690, list: 491860 },
      ],
      "9×9 cm": [
        { qty: 10 , price: 8370  , list: 11840 },
        { qty: 20 , price: 15510 , list: 23700 },
        { qty: 50 , price: 38630 , list: 59230 },
        { qty: 100, price: 72850 , list: 118350 },
        { qty: 200, price: 138270, list: 237020 },
        { qty: 500, price: 311230, list: 592630 },
      ],
      "Grande (15×15 cm)": [
        { qty: 10,  price: 21730,  list: 32330 },
        { qty: 20,  price: 41140,  list: 64550 },
        { qty: 50,  price: 89210,  list: 161530 },
        { qty: 100, price: 168880, list: 322960 },
        { qty: 200, price: 316140, list: 646020 },
        { qty: 500, price: 711300, list: 1615100 },
      ],
    };

    // Paquete por ítem (bolsita + tarjeta, vinilo y DTF), igual que en Gestión: va incluida en el precio que se muestra
    const BOLSA = { "Mini (3×3 cm)": 263, "4×4 cm": 263, "Chico (5×5 cm)": 263, "6×6 cm": 263, "7×7 cm": 263, "8×8 cm": 408, "9×9 cm": 408, "Mediano (10×10 cm)": 408, "Grande (15×15 cm)": 408 };

    const DTF_PRICE_TABLE = {
      "Mini (3×3 cm)": [
        { qty: 35,   price: 4800,   list: 6000 },
        { qty: 50,   price: 6900,   list: 9000 },
        { qty: 100,  price: 12700,  list: 16900 },
        { qty: 150,  price: 18800,  list: 26100 },
        { qty: 200,  price: 24700,  list: 24700 },
        { qty: 250,  price: 30400,  list: 30400 },
        { qty: 500,  price: 59500,  list: 59500 },
        { qty: 1000, price: 115000, list: 115000 },
      ],
      "Chico (5×5 cm)": [
        { qty: 14,  price: 5600,   list: 7000 },
        { qty: 20,  price: 7700,   list: 10000 },
        { qty: 50,  price: 19200,  list: 25600 },
        { qty: 100, price: 35300,  list: 49000 },
        { qty: 200, price: 68700,  list: 68700 },
        { qty: 500, price: 165000, list: 165000 },
      ],
      "Mediano (10×10 cm)": [
        { qty: 3,   price: 5600,   list: 7000 },
        { qty: 8,   price: 14900,  list: 19400 },
        { qty: 20,  price: 34900,  list: 46500 },
        { qty: 50,  price: 84400,  list: 117200 },
        { qty: 100, price: 163100, list: 234400 },
        { qty: 250, price: 379700, list: 379700 },
      ],
    // Medidas intermedias (19/12/2026), iguales a ST_DTF_PRICE_TABLE de AmandaGestion
      "4×4 cm": [
        { qty: 20 , price: 5000  , list: 6400 },
        { qty: 50 , price: 12400 , list: 16400 },
        { qty: 100, price: 22800 , list: 31000 },
        { qty: 200, price: 44400 , list: 44400 },
        { qty: 500, price: 106700, list: 106700 },
      ],
      "6×6 cm": [
        { qty: 9  , price: 5300  , list: 6700 },
        { qty: 20 , price: 11300 , list: 14800 },
        { qty: 50 , price: 28100 , list: 37800 },
        { qty: 100, price: 52100 , list: 72800 },
        { qty: 200, price: 101000, list: 101000 },
        { qty: 500, price: 243600, list: 243600 },
      ],
      "7×7 cm": [
        { qty: 6  , price: 5400  , list: 6800 },
        { qty: 10 , price: 8900  , list: 11300 },
        { qty: 20 , price: 17100 , list: 22400 },
        { qty: 50 , price: 42200 , list: 57200 },
        { qty: 100, price: 79000 , list: 111200 },
        { qty: 250, price: 187900, list: 187900 },
      ],
      "8×8 cm": [
        { qty: 5  , price: 5200  , list: 6600 },
        { qty: 10 , price: 10400 , list: 13400 },
        { qty: 20 , price: 19800 , list: 26100 },
        { qty: 50 , price: 48600 , list: 66400 },
        { qty: 100, price: 91900 , list: 130300 },
        { qty: 250, price: 217100, list: 217100 },
      ],
      "9×9 cm": [
        { qty: 5  , price: 5700  , list: 7200 },
        { qty: 10 , price: 11200 , list: 14500 },
        { qty: 20 , price: 21400 , list: 28400 },
        { qty: 50 , price: 52000 , list: 71600 },
        { qty: 100, price: 99500 , list: 142000 },
        { qty: 250, price: 233300, list: 233300 },
      ],
    };

    // Desde esta cantidad el precio es mayorista y se pasa por WhatsApp (sale de Gestión)
    const MAYORISTA_DESDE = 200;

    let currentMaterial = 'vinilo';

    const VINILO_SIZES = ["Mini (3×3 cm)", "4×4 cm", "Chico (5×5 cm)", "6×6 cm", "7×7 cm", "8×8 cm", "9×9 cm", "Mediano (10×10 cm)", "Grande (15×15 cm)", "A consultar"];
    const DTF_SIZES    = ["Mini (3×3 cm)", "4×4 cm", "Chico (5×5 cm)", "6×6 cm", "7×7 cm", "8×8 cm", "9×9 cm", "Mediano (10×10 cm)", "A consultar"];

    function setMaterial(mat) {
      currentMaterial = mat;
      document.querySelectorAll('.modal-mat-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.mat === mat)
      );
      const sizes       = mat === 'dtf' ? DTF_SIZES : VINILO_SIZES;
      const defaultSize = mat === 'dtf' ? "Chico (5×5 cm)" : "Mediano (10×10 cm)";
      const defaultQty  = mat === 'dtf' ? 50 : 10;
      modalSize.innerHTML = sizes.map(s =>
        `<option${s === defaultSize ? ' selected' : ''}>${s}</option>`
      ).join('');
      modalQty.value = defaultQty;
      updateModalPrice();
    }

    function formatPrice(n) {
      return "$" + n.toLocaleString("es-AR");
    }

    function getTieredPrice(size, qty, priceTable) {
      const pt    = priceTable || PRICE_TABLE;
      const table = pt[size];
      if (!table) return null;
      if (qty >= MAYORISTA_DESDE) return null;   // precio mayorista: "A consultar"
      let tier = table[0];
      for (const t of table) { if (qty >= t.qty) tier = t; }
      // Mismo cálculo que Gestión: nunca más caro que la escala siguiente, y la bolsa incluida
      const tope      = Math.min(Infinity, ...table.filter(t => t.qty > qty).map(t => t.price));
      const neto      = Math.min(Math.round(tier.price / tier.qty * qty), tope);
      const listNeto  = Math.round(tier.list / tier.qty * qty);
      const bolsa     = BOLSA[size] || 0;   // vinilo y DTF llevan el mismo paquete
      const total     = neto + bolsa;
      const listTotal = listNeto + bolsa;
      const pct       = Math.round((1 - neto / listNeto) * 100);
      return { total, listTotal, unitPrice: Math.round(total / qty), pct };
    }

    function updateModalPrice() {
      const size        = modalSize.value;
      const qty         = Math.max(1, +modalQty.value || 1);
      const priceListEl = document.getElementById("modalPriceList");
      const priceOffEl  = document.getElementById("modalPriceOff");

      if (size === "A consultar") {
        modalPrice.textContent      = "A consultar";
        modalPriceUnit.textContent  = "";
        priceListEl.style.display   = "none";
        priceOffEl.style.display    = "none";
        return;
      }

      const table = currentMaterial === 'dtf' ? DTF_PRICE_TABLE : PRICE_TABLE;
      const r = getTieredPrice(size, qty, table);
      if (!r) {
        modalPrice.textContent     = qty >= MAYORISTA_DESDE ? "Precio mayorista" : "A consultar";
        modalPriceUnit.textContent = qty >= MAYORISTA_DESDE ? "(consultanos por WhatsApp)" : "";
        priceListEl.style.display  = "none";
        priceOffEl.style.display   = "none";
        return;
      }
      modalPrice.textContent     = formatPrice(r.total);
      modalPriceUnit.textContent = `(${qty} × ${formatPrice(r.unitPrice)})`;

      if (r.pct > 0) {
        priceListEl.textContent   = formatPrice(r.listTotal);
        priceOffEl.textContent    = `${r.pct}% off`;
        priceListEl.style.display = "";
        priceOffEl.style.display  = "";
      } else {
        priceListEl.style.display = "none";
        priceOffEl.style.display  = "none";
      }
    }

    function openModal(idx) {
      currentItem = catalogItems[idx];
      modalImg.src  = encodeURI("images/" + currentItem.file);
      modalImg.alt  = currentItem.title;
      modalVisual.style.background = catBg(currentItem.category);
      modalBadge.textContent = currentItem.badge;
      modalTitle.textContent  = currentItem.title;
      modalDesc.textContent   = currentItem.desc;
      setMaterial('vinilo');
      modalConfirm.innerHTML = '<span>🛒</span> Agregar al pedido';
      modalConfirm.classList.remove("added");
      modal.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeModal() {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }

    document.querySelectorAll('.modal-mat-btn').forEach(btn => {
      btn.addEventListener('click', () => setMaterial(btn.dataset.mat));
    });

    document.getElementById("modalClose").addEventListener("click", closeModal);
    modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

    document.getElementById("qtyMinus").addEventListener("click", () => {
      modalQty.value = Math.max(1, +modalQty.value - 1);
      updateModalPrice();
    });
    document.getElementById("qtyPlus").addEventListener("click", () => {
      modalQty.value = +modalQty.value + 1;
      updateModalPrice();
    });
    modalQty.addEventListener("input", updateModalPrice);
    modalSize.addEventListener("change", () => {
      // si la cantidad quedó por debajo del mínimo de ese tamaño, la subimos al mínimo
      const min = (MINS[currentMaterial] || {})[modalSize.value];
      if (min && (+modalQty.value || 0) < min) modalQty.value = min;
      updateModalPrice();
    });

    // ═══════════════════════════════════════════
    //  CARRITO
    // ═══════════════════════════════════════════
    let cart = [];

    // Precio de una línea del carrito (mismo cálculo que el modal). null = a consultar
    function itemPrice(item) {
      if (item.size === "A consultar") return null;
      const r = getTieredPrice(item.size, item.qty, item.material === 'dtf' ? DTF_PRICE_TABLE : PRICE_TABLE);
      return r ? r.total : null;
    }

    // Cargo de preparación del pedido: IGUAL que index.html y AmandaGestion (CARGO_PEDIDO_ESCALAS)
    const CARGO_PEDIDO_ESCALAS = [
      { hasta: 10000, cargo: 1950 },
      { hasta: 30000, cargo: 950 },
    ];
    function cargoPedido(subtotal) {
      let cargo = 0;
      for (const e of CARGO_PEDIDO_ESCALAS) {
        cargo = Math.max(cargo, subtotal <= e.hasta ? e.cargo : e.hasta + e.cargo - subtotal);
      }
      return Math.round(cargo);
    }

    function updateCartUI() {
      const fab      = document.getElementById("cartFab");
      const count    = document.getElementById("cartCount");
      const items    = document.getElementById("cartItems");
      const summary  = document.getElementById("cartSummary");

      const total = cart.reduce((s, i) => s + i.qty, 0);

      if (cart.length === 0) {
        fab.classList.remove("visible");
        count.style.display = "none";
        items.innerHTML = '<div class="cart-empty">Tu pedido está vacío.<br>Agregá stickers del catálogo.</div>';
        summary.textContent = "";
        return;
      }

      fab.classList.add("visible");
      count.style.display = "grid";
      count.textContent = cart.length;

      items.innerHTML = cart.map((item, i) => `
        <div class="cart-item">
          <img class="cart-item-img" src="${encodeURI('images/' + item.file)}" alt="${item.title}">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.title}</div>
            <div class="cart-item-detail">${item.size}${item.material === 'dtf' ? ' · DTF' : ''} · ${item.qty} unidades</div>
            <div class="cart-item-price">${itemPrice(item) === null ? "A consultar" : formatPrice(itemPrice(item))}</div>
          </div>
          <button class="cart-item-remove" data-i="${i}" aria-label="Quitar">✕</button>
        </div>
      `).join("");

      items.querySelectorAll(".cart-item-remove").forEach(btn => {
        btn.addEventListener("click", () => {
          cart.splice(+btn.dataset.i, 1);
          updateCartUI();
        });
      });

      const types = [...new Set(cart.map(i => i.title))].length;
      const precios  = cart.map(itemPrice);
      const subtotal = precios.reduce((s, p) => s + (p || 0), 0);
      const consulta = precios.some(p => p === null);
      const cargo    = consulta ? 0 : cargoPedido(subtotal);
      const plata    = subtotal + cargo;
      summary.innerHTML = `${cargo > 0 ? `<div class="cart-cargo">Preparación del pedido: ${formatPrice(cargo)}</div>` : ""}<div class="cart-total">Total: <strong>${formatPrice(plata)}</strong>${consulta ? ' <span>+ a consultar</span>' : ''}</div>${types} diseño${types > 1 ? "s" : ""} · ${total} unidades`;
    }

    // Toast global
    function showToast(msg, duration = 2000) {
      const toast = document.getElementById("toast");
      toast.textContent = msg;
      toast.classList.add("show");
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => toast.classList.remove("show"), duration);
    }

    // Confirmar desde modal
    modalConfirm.addEventListener("click", () => {
      if (!currentItem) return;
      const qty  = Math.max(1, parseInt(modalQty.value) || 1);
      const size = modalSize.value;
      const existing = cart.find(i => i.file === currentItem.file && i.size === size && i.material === currentMaterial);
      if (existing) {
        existing.qty += qty;
      } else {
        cart.push({ ...currentItem, qty, size, material: currentMaterial });
      }
      updateCartUI();
      showToast(`✓ ${currentItem.title} agregado al pedido`);

      // Feedback visual
      modalConfirm.innerHTML = "✓ ¡Agregado!";
      modalConfirm.classList.add("added");
      setTimeout(() => {
        closeModal();
      }, 700);
    });

    // Toggle panel carrito
    document.getElementById("cartToggle").addEventListener("click", () => {
      document.getElementById("cartPanel").classList.toggle("open");
    });

    // Cerrar panel carrito
    document.getElementById("cartClose").addEventListener("click", () => {
      document.getElementById("cartPanel").classList.remove("open");
    });

    // Vaciar carrito
    document.getElementById("cartClear").addEventListener("click", () => {
      cart = [];
      updateCartUI();
    });

    // Enviar por WhatsApp
    document.getElementById("cartWA").addEventListener("click", () => {
      if (cart.length === 0) return;

      const errors = checkMins();
      const warning = document.getElementById("cartMinWarning");
      if (errors.length > 0) {
        warning.innerHTML = errors.map(e =>
          `Necesitás ${e.falta} ${e.size.split(" ")[0].toLowerCase()}${e.falta > 1 ? "s" : ""} más en ${e.mat === 'dtf' ? 'DTF' : 'vinilo'} (mín. ${e.min})`
        ).join("<br>");
        return;
      }
      warning.innerHTML = "";

      let msg = "¡Hola Amanda Gráficos! Quiero hacer un pedido 🎨%0A%0A";
      cart.forEach(item => {
        msg += `▸ ${item.title} — ${item.size}${item.material === 'dtf' ? ' (DTF)' : ''} — ${item.qty} unidades — ${itemPrice(item) === null ? "a consultar" : formatPrice(itemPrice(item))}%0A`;
      });
      const total = cart.reduce((s, i) => s + i.qty, 0);
      const subtotal = cart.reduce((s, i) => s + (itemPrice(i) || 0), 0);
      const cargo    = cart.some(i => itemPrice(i) === null) ? 0 : cargoPedido(subtotal);
      const plata    = subtotal + cargo;
      if (cargo > 0) msg += `▸ Preparación del pedido — ${formatPrice(cargo)}%0A`;
      msg += `%0ATotal: ${formatPrice(plata)}${cart.some(i => itemPrice(i) === null) ? " + lo que es a consultar" : ""} (${total} unidades en ${cart.length} diseño${cart.length > 1 ? "s" : ""}).%0A%0AQuedo a la espera. ¡Gracias!`;
      if (window.agWhatsApp) agWhatsApp("carrito-catalogo");
      window.open("https://wa.me/5493417481079?text=" + msg, "_blank");
    });

    // ═══════════════════════════════════════════
    //  PLANILLAS COMPLETAS (stickers numerados)
    // ═══════════════════════════════════════════
    // Cada número elegido entra al carrito como un diseño más, así los precios,
    // los mínimos y el mensaje de WhatsApp funcionan igual que con los stickers sueltos.
    (function () {
      const plCards = [...document.querySelectorAll(".pl-card")];
      if (!plCards.length) return;
      const PL = plCards.map(c => ({ file: c.dataset.file, title: c.dataset.title, from: +c.dataset.from, to: +c.dataset.to }));

      // Visor
      const lb = document.getElementById("plLb"), img = document.getElementById("plLbImg"), sc = document.getElementById("plScroll");
      let cur = 0;
      function openLb(i) {
        cur = (i + PL.length) % PL.length;
        img.src = `images/planillas/${PL[cur].file}.webp`;
        img.alt = `Planilla ${PL[cur].title}`;
        document.getElementById("plLbTitle").textContent = `${PL[cur].title} · ${PL[cur].from}–${PL[cur].to}`;
        sc.classList.remove("zoom");
        lb.classList.add("open");
        document.body.style.overflow = "hidden";
      }
      function closeLb() { lb.classList.remove("open"); document.body.style.overflow = ""; }
      function toggleZoom(e) {
        const r = img.getBoundingClientRect();
        const fx = e && e.clientX != null ? (e.clientX - r.left) / r.width : 0.5;
        const fy = e && e.clientY != null ? (e.clientY - r.top) / r.height : 0.5;
        sc.classList.toggle("zoom");
        if (sc.classList.contains("zoom")) {
          const r2 = img.getBoundingClientRect();
          sc.scrollLeft = fx * r2.width - sc.clientWidth / 2;
          sc.scrollTop = fy * r2.height - sc.clientHeight / 2;
        }
      }
      plCards.forEach((c, i) => c.addEventListener("click", () => openLb(i)));
      document.getElementById("plClose").addEventListener("click", closeLb);
      document.getElementById("plPrev").addEventListener("click", () => openLb(cur - 1));
      document.getElementById("plNext").addEventListener("click", () => openLb(cur + 1));
      document.getElementById("plZoom").addEventListener("click", () => toggleZoom());
      img.addEventListener("click", toggleZoom);
      document.addEventListener("keydown", e => {
        if (!lb.classList.contains("open")) return;
        if (e.key === "Escape") closeLb();
        if (e.key === "ArrowLeft") openLb(cur - 1);
        if (e.key === "ArrowRight") openLb(cur + 1);
      });

      // Pedido por números
      const nums = document.getElementById("plNums"), count = document.getElementById("plCount");
      const mat = document.getElementById("plMat"), size = document.getElementById("plSize"), qty = document.getElementById("plQty");
      function fillSizes() {
        const sizes = mat.value === "dtf" ? DTF_SIZES : VINILO_SIZES;
        const def = mat.value === "dtf" ? "Chico (5×5 cm)" : "Mediano (10×10 cm)";
        size.innerHTML = sizes.map(s => `<option${s === def ? " selected" : ""}>${s}</option>`).join("");
      }
      fillSizes();
      mat.addEventListener("change", fillSizes);
      const sheetOf = n => PL.find(p => n >= p.from && n <= p.to);
      function parse() {
        const all = [...new Set((nums.value.match(/\d+/g) || []).map(Number))];
        return { ok: all.filter(sheetOf), bad: all.filter(n => !sheetOf(n)) };
      }
      function showCount() {
        const { ok, bad } = parse();
        count.classList.toggle("error", bad.length > 0);
        count.textContent = bad.length
          ? `No existe${bad.length > 1 ? "n" : ""} el número ${bad.join(", ")} en las planillas.`
          : ok.length ? `${ok.length} diseño${ok.length > 1 ? "s" : ""}: ${ok.join(", ")}` : "";
      }
      nums.addEventListener("input", showCount);
      document.getElementById("plAdd").addEventListener("click", () => {
        const { ok, bad } = parse();
        if (bad.length) { showCount(); return; }
        if (!ok.length) { showToast("Escribí al menos un número de las planillas"); nums.focus(); return; }
        const q = Math.max(1, parseInt(qty.value) || 1);
        ok.forEach(n => {
          const p = sheetOf(n);
          const item = { file: `planillas/${p.file}.webp`, title: `Planilla nº ${n} · ${p.title}`, planilla: n };
          const existing = cart.find(i => i.planilla === n && i.size === size.value && i.material === mat.value);
          if (existing) existing.qty += q;
          else cart.push({ ...item, qty: q, size: size.value, material: mat.value });
        });
        updateCartUI();
        showToast(`✓ ${ok.length} diseño${ok.length > 1 ? "s" : ""} de las planillas agregado${ok.length > 1 ? "s" : ""} al pedido`);
        nums.value = "";
        showCount();
      });
    })();

    // ═══════════════════════════════════════════
    //  FORMULARIO DE PEDIDO (existente)
    // ═══════════════════════════════════════════
    function sendToWhatsApp(event) {
      event.preventDefault();
      const name     = document.getElementById("name").value.trim();
      const product  = document.getElementById("product").value;
      const quantity = document.getElementById("quantity").value;
      const date     = document.getElementById("date").value.trim();
      const details  = document.getElementById("details").value.trim();

      // Validación: nombre, producto y cantidad son obligatorios
      const errors = [];
      if (!name)     errors.push({id: "name",     msg: "Por favor ingresá tu nombre"});
      if (!product)  errors.push({id: "product",  msg: "Elegí un producto"});
      if (!quantity) errors.push({id: "quantity", msg: "Elegí una cantidad"});

      // Limpiar errores previos
      document.querySelectorAll(".form-error").forEach(el => el.remove());
      document.querySelectorAll(".field-error").forEach(el => el.classList.remove("field-error"));

      if (errors.length > 0) {
        errors.forEach(err => {
          const field = document.getElementById(err.id);
          field.classList.add("field-error");
          const msgEl = document.createElement("small");
          msgEl.className = "form-error";
          msgEl.textContent = err.msg;
          field.parentNode.appendChild(msgEl);
        });
        // Foco en el primer campo con error
        document.getElementById(errors[0].id).focus();
        return;
      }

      let message = "Hola Amanda Gráficos, quiero pedir un presupuesto.%0A%0A";
      message += "Nombre: " + encodeURIComponent(name) + "%0A";
      message += "Producto: " + encodeURIComponent(product) + "%0A";
      message += "Cantidad: " + encodeURIComponent(quantity) + "%0A";
      if (date)    message += "Fecha estimada: " + encodeURIComponent(date) + "%0A";
      if (details) message += "Detalle: " + encodeURIComponent(details) + "%0A";
      message += "%0AQuedo a la espera. ¡Gracias!";
      if (window.agWhatsApp) agWhatsApp("formulario");
      window.open("https://wa.me/5493417481079?text=" + message, "_blank");
    }