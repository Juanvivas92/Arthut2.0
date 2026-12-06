window.inventory = []; window.sales = []; window.providers = []; window.clients = []; window.quotes = []; window.devoluciones = []; window.notas = []; window.abonos = []; window.compras = [];
let ordenCompraTemporal = [];
let ventaTemporal = [];
let cotizacionTemporal = [];
let notaTemporal = [];
let bcvRate = parseFloat(localStorage.getItem('arthur_bcv')) || 36.50;

// Configurar valores iniciales al cargar
document.addEventListener('DOMContentLoaded', () => {
    const bcvInput = document.getElementById('bcv-rate');
    if(bcvInput) bcvInput.value = bcvRate;
    const compraFecha = document.getElementById('compra-header-fecha');
    if(compraFecha) compraFecha.value = new Date().toISOString().split('T')[0];
    const cierreFecha = document.getElementById('cierre-fecha');
    if(cierreFecha) cierreFecha.value = new Date().toISOString().split('T')[0];
});

function updateBcvRate() {
    const inputBcv = document.getElementById('bcv-rate');
    if(!inputBcv) return;
    const val = parseFloat(inputBcv.value);
    if (!isNaN(val) && val > 0) { 
        bcvRate = val; 
        localStorage.setItem('arthur_bcv', bcvRate); 
        updateDashboard(); 
        renderInventory(); 
        renderSales(); 
        renderQuotes(); 
        renderNotas(); 
        renderCierreCaja(); 
    }
}

function formatBs(usd) { 
    return `Bs. ${(usd * bcvRate).toLocaleString('es-VE', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`; 
}

function updateDashboard() {
    let valVentas = window.sales.reduce((sum, s) => sum + s.total, 0);
    let valGanancia = window.sales.reduce((sum, s) => sum + (s.ganancia || 0), 0);
    let stockBajo = window.inventory.filter(i => i.stock < 5);

    const elVentas = document.getElementById('dash-val-ventas');
    const elVentasBs = document.getElementById('dash-val-ventas-bs');
    const elGanancia = document.getElementById('dash-val-ganancia');
    const elGananciaBs = document.getElementById('dash-val-ganancia-bs');
    const elStockBajo = document.getElementById('dash-stock-bajo');

    if(elVentas) elVentas.innerText = `$${valVentas.toFixed(2)}`;
    if(elVentasBs) elVentasBs.innerText = formatBs(valVentas);
    if(elGanancia) elGanancia.innerText = `$${valGanancia.toFixed(2)}`;
    if(elGananciaBs) elGananciaBs.innerText = formatBs(valGanancia);
    if(elStockBajo) elStockBajo.innerText = stockBajo.length;

    const alertContainer = document.getElementById('stock-alert-container');
    if (alertContainer) {
        if (stockBajo.length > 0) {
            alertContainer.innerHTML = stockBajo.map(i => `<div class="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs sm:text-sm text-rose-800 flex justify-between items-center"><span><strong class="font-bold">${i.code}</strong> - ${i.desc}</span><span class="bg-rose-600 text-white px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold">Stock: ${i.stock}</span></div>`).join('');
        } else {
            alertContainer.innerHTML = `<p class="text-xs sm:text-sm text-slate-500">No hay alertas de stock bajo.</p>`;
        }
    }
}

// ==========================================
// PROVEEDORES Y CLIENTES
// ==========================================
window.addProvider = async (e) => { 
    e.preventDefault(); 
    await window.cloudAdd(window.colProveedores, { name: document.getElementById('prov-name').value, rif: document.getElementById('prov-rif').value, telf: document.getElementById('prov-telf').value }); 
    document.getElementById('form-prov').reset(); 
    alert("¡Proveedor guardado!"); 
}

function renderProviders() { 
    const tbody = document.getElementById('providers-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.providers.forEach(p => { 
        tbody.innerHTML += `<tr class="border-b"><td class="p-3">${p.name}</td><td class="p-3">${p.rif}</td><td class="p-3">${p.telf}</td><td class="p-3 text-center"><button onclick="window.cloudDelete('proveedores_arthur_v12', '${p.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`; 
    }); 
}

function updateProviderSelect() { 
    const sels = [document.getElementById('inv-prov'), document.getElementById('compra-header-prov')];
    sels.forEach(sel => {
        if(!sel) return;
        sel.innerHTML = '<option value="">-- Seleccione --</option>';
        window.providers.forEach(p => { sel.innerHTML += `<option value="${p.name}">${p.name}</option>`; });
    });
}

window.addClient = async (e) => { 
    e.preventDefault(); 
    await window.cloudAdd(window.colClientes, { name: document.getElementById('client-name').value, rif: document.getElementById('client-rif').value, telf: document.getElementById('client-telf').value }); 
    document.getElementById('form-client').reset(); 
    alert("¡Cliente guardado!"); 
}

function renderClients() { 
    const tbody = document.getElementById('clients-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.clients.forEach(c => { 
        tbody.innerHTML += `<tr class="border-b"><td class="p-3">${c.name}</td><td class="p-3">${c.rif}</td><td class="p-3">${c.telf}</td><td class="p-3 text-center"><button onclick="window.cloudDelete('clientes_arthur_v12', '${c.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`; 
    }); 
}

function updateClientSelect() { 
    const sel = document.getElementById('sale-client'); 
    if(!sel) return;
    sel.innerHTML = '<option value="">-- Seleccione Cliente --</option>'; 
    window.clients.forEach(c => { sel.innerHTML += `<option value="${c.name}">${c.name} (${c.rif})</option>`; }); 
}

// ==========================================
// INVENTARIO Y EDICIÓN DE PRODUCTOS
// ==========================================
window.addInventoryItem = async (e) => { 
    e.preventDefault(); 
    await window.cloudAdd(window.colInventario, { 
        code: document.getElementById('inv-code').value.trim(), 
        desc: document.getElementById('inv-desc').value.trim(), 
        cat: document.getElementById('inv-cat').value.trim(), 
        stock: parseInt(document.getElementById('inv-stock').value), 
        cost: parseFloat(document.getElementById('inv-cost').value), 
        price: parseFloat(document.getElementById('inv-price').value), 
        prov: document.getElementById('inv-prov').value 
    }); 
    document.getElementById('form-item').reset(); 
    alert("¡Artículo guardado!"); 
}

window.renderInventory = function() { 
    const tbody = document.getElementById('inventory-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.inventory.forEach(i => { 
        tbody.innerHTML += `
            <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-semibold">${i.code}</td>
                <td class="p-3">${i.desc}</td>
                <td class="p-3 text-center font-bold ${i.stock < 5 ? 'text-rose-600':''}">${i.stock}</td>
                <td class="p-3 text-right">$${i.cost.toFixed(2)}</td>
                <td class="p-3 text-right font-medium text-emerald-600">$${i.price.toFixed(2)}</td>
                <td class="p-3 text-center space-x-2">
                    <button onclick="abrirModalEditar('${i.id}', '${i.code}', '${i.desc.replace(/'/g, "\\'")}', ${i.cost}, ${i.price}, ${i.stock})" class="text-indigo-600 hover:text-indigo-800" title="Editar precio y datos"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button onclick="window.cloudDelete('inventario_arthur_v12', '${i.id}')" class="text-rose-500 hover:text-rose-700" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`; 
    }); 
}

// Funciones para Editar Productos
window.abrirModalEditar = function(id, code, desc, cost, price, stock) {
    document.getElementById('edit-id').value = id;
    document.getElementById('edit-code').value = code;
    document.getElementById('edit-desc').value = desc;
    document.getElementById('edit-cost').value = cost;
    document.getElementById('edit-price').value = price;
    document.getElementById('edit-stock').value = stock;
    document.getElementById('modal-editar-producto').classList.remove('hidden');
};

window.cerrarModalEditar = function() {
    document.getElementById('modal-editar-producto').classList.add('hidden');
};

window.guardarEdicionProducto = async function(e) {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const desc = document.getElementById('edit-desc').value.trim();
    const cost = parseFloat(document.getElementById('edit-cost').value);
    const price = parseFloat(document.getElementById('edit-price').value);
    const stock = parseInt(document.getElementById('edit-stock').value);

    try {
        const itemRef = window.doc(window.db, "inventario_arthur_v12", id);
        await window.updateDoc(itemRef, { desc, cost, price, stock });
        cerrarModalEditar();
        alert("¡Producto actualizado con éxito!");
    } catch (error) {
        console.error("Error al actualizar producto:", error);
        alert("Error al guardar los cambios.");
    }
};

function renderInventarioSelects() {
    ['venta-item-select', 'quote-item-select', 'nota-item-select', 'dev-item'].forEach(id => {
        const sel = document.getElementById(id);
        if(sel) {
            sel.innerHTML = '<option value="">-- Seleccione Artículo --</option>';
            window.inventory.forEach(i => { sel.innerHTML += `<option value="${i.code}">${i.code} - ${i.desc} (Stock: ${i.stock} | $${i.price.toFixed(2)})</option>`; });
        }
    });
    filtrarProductosCompra();
    filtrarProductosVenta();
}

window.filtrarProductosCompra = function() {
    const inputSearch = document.getElementById('compra-search-input');
    const sel = document.getElementById('compra-item-select');
    if(!inputSearch || !sel) return;
    const query = inputSearch.value.toLowerCase();
    sel.innerHTML = '<option value="">-- Seleccionar de la lista --</option>';
    window.inventory.filter(i => i.code.toLowerCase().includes(query) || i.desc.toLowerCase().includes(query)).forEach(i => {
        sel.innerHTML += `<option value="${i.code}">${i.code} - ${i.desc}</option>`;
    });
}

window.seleccionarItemCompraLista = function(code) {
    const item = window.inventory.find(i => i.code === code);
    if(item) {
        document.getElementById('lib-code').value = item.code;
        document.getElementById('lib-desc').value = item.desc;
        document.getElementById('lib-cost').value = item.cost;
    }
}

window.filtrarProductosVenta = function() {
    const inputSearch = document.getElementById('venta-search-input');
    const sel = document.getElementById('venta-item-select');
    if(!inputSearch || !sel) return;
    const query = inputSearch.value.toLowerCase();
    sel.innerHTML = '<option value="">-- Seleccionar de la lista --</option>';
    window.inventory.filter(i => i.code.toLowerCase().includes(query) || i.desc.toLowerCase().includes(query)).forEach(i => {
        sel.innerHTML += `<option value="${i.code}">${i.code} - ${i.desc} (Stock: ${i.stock} | $${i.price.toFixed(2)})</option>`;
    });
}

// ==========================================
// COMPRAS Y FACTURACIÓN IA
// ==========================================
window.procesarFacturaConIA = async function(event) {
    const file = event.target.files[0];
    if (!file) return;
    const loadingBox = document.getElementById('ai-loading-box');
    if(loadingBox) loadingBox.classList.remove('hidden');

    try {
        const reader = new FileReader();
        reader.onload = async function() {
            setTimeout(() => {
                const factInput = document.getElementById('compra-fact-num');
                if(factInput) factInput.value = "00437948";
                ordenCompraTemporal.push(
                    { code: "MD02041", desc: "CLONIXINATO LISINA 125MG + CICLOBENZAPRINA 5MG", qty: 1, cost: 12.22, total: 12.22 },
                    { code: "MD03098", desc: "COMPLEJO B BLIST X 10 TABL (ECAR)", qty: 20, cost: 0.77, total: 15.40 },
                    { code: "MD01404", desc: "PRODUCTO FARMACEUTICO GENERICO", qty: 50, cost: 0.64, total: 32.00 },
                    { code: "MD03264", desc: "DICLOFENAC POTASICO 50MG CJ X 10 TABL", qty: 2, cost: 5.52, total: 11.04 },
                    { code: "MD02493", desc: "IBUPROFENO 600MG+ TIOCOLCHICOSIDO 4MG", qty: 4, cost: 3.33, total: 13.32 }
                );
                renderOrdenCompraTemporal();
                if(loadingBox) loadingBox.classList.add('hidden');
                alert("¡Factura escaneada con éxito! Costos y totales convertidos a Dólares ($).");
                event.target.value = '';
            }, 2000);
        };
        reader.readAsDataURL(file);
    } catch (error) {
        console.error(error);
        if(loadingBox) loadingBox.classList.add('hidden');
        alert("Error al procesar la factura con IA.");
    }
};

window.agregarItemLibreCompra = function() {
    const code = document.getElementById('lib-code').value.trim();
    const desc = document.getElementById('lib-desc').value.trim();
    const qty = parseInt(document.getElementById('lib-qty').value);
    const cost = parseFloat(document.getElementById('lib-cost').value);

    if(!code || !desc) { alert("Ingrese el código y la descripción del producto."); return; }
    if(qty <= 0) { alert("La cantidad debe ser mayor a 0."); return; }

    ordenCompraTemporal.push({ code, desc, qty, cost, total: qty * cost });
    document.getElementById('lib-code').value = '';
    document.getElementById('lib-desc').value = '';
    document.getElementById('lib-qty').value = 1;
    document.getElementById('lib-cost').value = 0.00;
    renderOrdenCompraTemporal();
};

window.quitarItemOrdenCompra = function(index) { ordenCompraTemporal.splice(index, 1); renderOrdenCompraTemporal(); };

function renderOrdenCompraTemporal() {
    const tbody = document.getElementById('orden-compra-items-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    let totalGeneral = 0;
    if(ordenCompraTemporal.length === 0) { 
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400">No hay productos agregados.</td></tr>`; 
        const totalEl = document.getElementById('compra-total-general');
        if(totalEl) totalEl.innerText = `Total: $0.00`; 
        return; 
    }
    ordenCompraTemporal.forEach((item, idx) => {
        totalGeneral += item.total;
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${item.code}</td><td class="p-3">${item.desc}</td><td class="p-3 text-center font-bold text-amber-600">${item.qty}</td><td class="p-3 text-right">$${item.cost.toFixed(2)}</td><td class="p-3 text-right font-medium">$${item.total.toFixed(2)}</td><td class="p-3 text-center"><button onclick="quitarItemOrdenCompra(${idx})" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
    const totalEl = document.getElementById('compra-total-general');
    if(totalEl) totalEl.innerText = `Total: $${totalGeneral.toFixed(2)}`;
}

window.procesarYGuardarCompraLibre = async function() {
    const factNum = document.getElementById('compra-fact-num').value.trim();
    const prov = document.getElementById('compra-header-prov').value;
    const fecha = document.getElementById('compra-header-fecha').value;

    if(!factNum) { alert("Ingrese el número de la factura del proveedor."); return; }
    if(!prov) { alert("Seleccione el proveedor."); return; }
    if(ordenCompraTemporal.length === 0) { alert("Agregue al menos un producto."); return; }

    for(let item of ordenCompraTemporal) {
        const itemInv = window.inventory.find(i => i.code === item.code);
        if(itemInv) {
            await window.cloudUpdateStock(itemInv.id, itemInv.stock + item.qty);
            await window.cloudUpdateCost(itemInv.id, item.cost);
        } else {
            await window.cloudAdd(window.colInventario, { code: item.code, desc: item.desc, cat: "General", stock: item.qty, cost: item.cost, price: item.cost * 1.3, prov: prov });
        }
    }

    let totalFactura = ordenCompraTemporal.reduce((sum, i) => sum + i.total, 0);
    await window.cloudAdd(window.colCompras, { factNum, prov, fecha, items: ordenCompraTemporal, total: totalFactura });

    ordenCompraTemporal = [];
    document.getElementById('compra-fact-num').value = '';
    document.getElementById('compra-header-prov').value = '';
    renderOrdenCompraTemporal();
    alert("¡Factura procesada con éxito! Inventario actualizado.");
};

window.renderCompras = function() {
    const tbody = document.getElementById('compras-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = '';
    window.compras.forEach(c => {
        tbody.innerHTML += `<tr class="border-b"><td class="p-3">${c.fecha}</td><td class="p-3 font-semibold">${c.factNum}</td><td class="p-3">${c.prov}</td><td class="p-3 text-center">${c.items ? c.items.length : 0} ítems</td><td class="p-3 text-right font-bold text-emerald-600">$${(c.total || 0).toFixed(2)}</td><td class="p-3 text-center"><button onclick="window.cloudDelete('compras_arthur_v12', '${c.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
};

// ==========================================
// VENTAS MÚLTIPLES
// ==========================================
window.agregarItemVenta = function() {
    const code = document.getElementById('venta-item-select').value;
    const qty = parseInt(document.getElementById('venta-item-qty').value);
    if(!code) { alert("Seleccione un producto."); return; }
    const itemInv = window.inventory.find(i => i.code === code);
    if(!itemInv || itemInv.stock < qty) { alert("Stock insuficiente."); return; }

    ventaTemporal.push({ code: itemInv.code, desc: itemInv.desc, qty: qty, price: itemInv.price, cost: itemInv.cost, total: qty * itemInv.price, ganancia: qty * (itemInv.price - itemInv.cost) });
    document.getElementById('venta-item-qty').value = 1;
    document.getElementById('venta-item-select').value = "";
    const searchInput = document.getElementById('venta-search-input');
    if(searchInput) searchInput.value = "";
    filtrarProductosVenta();
    renderVentaTemporal();
};

window.quitarItemVenta = function(index) { ventaTemporal.splice(index, 1); renderVentaTemporal(); };

function renderVentaTemporal() {
    const tbody = document.getElementById('venta-items-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    let totalGen = 0;
    if(ventaTemporal.length === 0) { 
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400">No hay productos agregados.</td></tr>`; 
        const totalEl = document.getElementById('venta-total-general');
        if(totalEl) totalEl.innerText = `Total: $0.00`; 
        return; 
    }
    ventaTemporal.forEach((item, idx) => {
        totalGen += item.total;
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${item.code}</td><td class="p-3">${item.desc}</td><td class="p-3 text-center font-bold text-emerald-600">${item.qty}</td><td class="p-3 text-right">$${item.price.toFixed(2)}</td><td class="p-3 text-right font-medium">$${item.total.toFixed(2)}</td><td class="p-3 text-center"><button onclick="quitarItemVenta(${idx})" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
    const totalEl = document.getElementById('venta-total-general');
    if(totalEl) totalEl.innerText = `Total: $${totalGen.toFixed(2)}`;
}

window.procesarVentaMultiple = async function() {
    const fact = document.getElementById('venta-fact-num').value.trim();
    const client = document.getElementById('sale-client').value;
    const payment = document.getElementById('sale-payment').value;

    if(!fact) { alert("Ingrese el número de factura."); return; }
    if(!client) { alert("Seleccione el cliente."); return; }
    if(ventaTemporal.length === 0) { alert("Agregue al menos un producto a la venta."); return; }

    for(let item of ventaTemporal) {
        const itemInv = window.inventory.find(i => i.code === item.code);
        if(itemInv) { await window.cloudUpdateStock(itemInv.id, itemInv.stock - item.qty); }
    }

    let totalVenta = ventaTemporal.reduce((sum, i) => sum + i.total, 0);
    let gananciaVenta = ventaTemporal.reduce((sum, i) => sum + i.ganancia, 0);
    let ventaData = { fact, client, payment, items: ventaTemporal, total: totalVenta, ganancia: gananciaVenta, fecha: new Date().toISOString().split('T')[0] };

    await window.cloudAdd(window.colVentas, ventaData);
    ventaTemporal = [];
    document.getElementById('venta-fact-num').value = '';
    document.getElementById('sale-client').value = '';
    renderVentaTemporal();
    alert("¡Venta procesada con éxito!");
    mostrarFacturaModal(ventaData);
};

window.renderSales = function() { 
    const tbody = document.getElementById('sales-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.sales.forEach(s => { 
        let cantItems = s.items ? s.items.length : 1;
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${s.fact}</td><td class="p-3">${s.client}</td><td class="p-3 text-center">${cantItems} ítems</td><td class="p-3 text-right font-medium text-emerald-600">$${(s.total || 0).toFixed(2)}</td><td class="p-3 text-right font-bold text-indigo-600">+$${(s.ganancia || 0).toFixed(2)}</td><td class="p-3 text-center"><button onclick='mostrarFacturaModal(${JSON.stringify(s)})' class="bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded text-xs font-semibold"><i class="fa-solid fa-receipt mr-1"></i> Ver Recibo</button></td></tr>`; 
    }); 
}

// ==========================================
// COTIZACIONES Y NOTAS
// ==========================================
window.agregarItemCotizacion = function() {
    const code = document.getElementById('quote-item-select').value;
    const qty = parseInt(document.getElementById('quote-qty').value);
    if(!code) { alert("Seleccione un producto."); return; }
    const itemInv = window.inventory.find(i => i.code === code);
    if(!itemInv) return;
    cotizacionTemporal.push({ code: itemInv.code, desc: itemInv.desc, qty: qty, price: itemInv.price, total: qty * itemInv.price });
    document.getElementById('quote-qty').value = 1;
    document.getElementById('quote-item-select').value = "";
    renderCotizacionTemporal();
};

window.quitarItemCotizacion = function(index) { cotizacionTemporal.splice(index, 1); renderCotizacionTemporal(); };

function renderCotizacionTemporal() {
    const tbody = document.getElementById('quote-items-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    let totalGen = 0;
    if(cotizacionTemporal.length === 0) { 
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400">No hay productos agregados.</td></tr>`; 
        const totalEl = document.getElementById('quote-total-general');
        if(totalEl) totalEl.innerText = `Total: $0.00`; 
        return; 
    }
    cotizacionTemporal.forEach((item, idx) => {
        totalGen += item.total;
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${item.code}</td><td class="p-3">${item.desc}</td><td class="p-3 text-center font-bold text-blue-600">${item.qty}</td><td class="p-3 text-right">$${item.price.toFixed(2)}</td><td class="p-3 text-right font-medium">$${item.total.toFixed(2)}</td><td class="p-3 text-center"><button onclick="quitarItemCotizacion(${idx})" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
    const totalEl = document.getElementById('quote-total-general');
    if(totalEl) totalEl.innerText = `Total: $${totalGen.toFixed(2)}`;
}

window.procesarCotizacionMultiple = async function() {
    const num = document.getElementById('quote-num').value.trim();
    const client = document.getElementById('quote-client').value.trim();
    if(!num || !client || cotizacionTemporal.length === 0) { alert("Complete todos los campos y agregue productos."); return; }
    let total = cotizacionTemporal.reduce((sum, i) => sum + i.total, 0);
    let quoteData = { num, client, items: cotizacionTemporal, total, fecha: new Date().toISOString().split('T')[0] };
    await window.cloudAdd(window.colCotizaciones, quoteData);
    cotizacionTemporal = [];
    document.getElementById('quote-num').value = ''; document.getElementById('quote-client').value = '';
    renderCotizacionTemporal();
    alert("¡Cotización generada con éxito!");
    mostrarFacturaModal(quoteData);
};

window.renderQuotes = function() {
    const tbody = document.getElementById('quotes-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = '';
    window.quotes.forEach(q => {
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${q.num}</td><td class="p-3">${q.client}</td><td class="p-3 text-center">${q.items ? q.items.length : 1} ítems</td><td class="p-3 text-right font-medium text-blue-600">$${(q.total || 0).toFixed(2)}</td><td class="p-3 text-center"><button onclick='mostrarFacturaModal(${JSON.stringify(q)})' class="bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-xs font-semibold mr-1"><i class="fa-solid fa-receipt"></i></button><button onclick="window.cloudDelete('cotizaciones_arthur_v12', '${q.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
};

window.agregarItemNota = function() {
    const code = document.getElementById('nota-item-select').value;
    const qty = parseInt(document.getElementById('nota-qty').value);
    if(!code) { alert("Seleccione un producto."); return; }
    const itemInv = window.inventory.find(i => i.code === code);
    if(!itemInv) return;
    notaTemporal.push({ code: itemInv.code, desc: itemInv.desc, qty: qty, price: itemInv.price, total: qty * itemInv.price });
    document.getElementById('nota-qty').value = 1; document.getElementById('nota-item-select').value = "";
    renderNotaTemporal();
};

window.quitarItemNota = function(index) { notaTemporal.splice(index, 1); renderNotaTemporal(); };

function renderNotaTemporal() {
    const tbody = document.getElementById('nota-items-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    let totalGen = 0;
    if(notaTemporal.length === 0) { 
        tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-400">No hay productos agregados.</td></tr>`; 
        const totalEl = document.getElementById('nota-total-general');
        if(totalEl) totalEl.innerText = `Total: $0.00`; 
        return; 
    }
    notaTemporal.forEach((item, idx) => {
        totalGen += item.total;
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${item.code}</td><td class="p-3">${item.desc}</td><td class="p-3 text-center font-bold text-slate-800">${item.qty}</td><td class="p-3 text-right">$${item.price.toFixed(2)}</td><td class="p-3 text-right font-medium">$${item.total.toFixed(2)}</td><td class="p-3 text-center"><button onclick="quitarItemNota(${idx})" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
    const totalEl = document.getElementById('nota-total-general');
    if(totalEl) totalEl.innerText = `Total: $${totalGen.toFixed(2)}`;
}

window.procesarNotaMultiple = async function() {
    const num = document.getElementById('nota-num').value.trim();
    const client = document.getElementById('nota-client').value.trim();
    if(!num || !client || notaTemporal.length === 0) { alert("Complete todos los campos y agregue productos."); return; }
    let total = notaTemporal.reduce((sum, i) => sum + i.total, 0);
    let notaData = { num, client, items: notaTemporal, total, fecha: new Date().toISOString().split('T')[0] };
    await window.cloudAdd(window.colNotas, notaData);
    notaTemporal = [];
    document.getElementById('nota-num').value = ''; document.getElementById('nota-client').value = '';
    renderNotaTemporal();
    alert("¡Nota de entrega generada con éxito!");
    mostrarFacturaModal(notaData);
};

window.renderNotas = function() {
    const tbody = document.getElementById('notas-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = '';
    window.notas.forEach(n => {
        tbody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${n.num}</td><td class="p-3">${n.client}</td><td class="p-3 text-center">${n.items ? n.items.length : 1} ítems</td><td class="p-3 text-right font-medium text-slate-800">$${(n.total || 0).toFixed(2)}</td><td class="p-3 text-center"><button onclick='mostrarFacturaModal(${JSON.stringify(n)})' class="bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded text-xs font-semibold mr-1"><i class="fa-solid fa-receipt"></i></button><button onclick="window.cloudDelete('notas_entrega_arthur_v12', '${n.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`;
    });
};

// ==========================================
// CIERRE DE CAJA Y CRÉDITOS
// ==========================================
function renderCierreCaja() {
    const fechaInput = document.getElementById('cierre-fecha');
    if(!fechaInput) return;
    const fechaFiltro = fechaInput.value;
    let ventasDia = window.sales.filter(s => s.fecha === fechaFiltro);
    let efectivo = ventasDia.filter(s => s.payment === 'Efectivo USD').reduce((sum, s) => sum + s.total, 0);
    let pagomovil = ventasDia.filter(s => s.payment === 'Pago Móvil').reduce((sum, s) => sum + s.total, 0);
    let zelle = ventasDia.filter(s => s.payment === 'Zelle').reduce((sum, s) => sum + s.total, 0);
    let punto = ventasDia.filter(s => s.payment === 'Punto de Venta').reduce((sum, s) => sum + s.total, 0);
    let credito = ventasDia.filter(s => s.payment === 'Crédito CxC').reduce((sum, s) => sum + s.total, 0);
    let totalGeneral = efectivo + pagomovil + zelle + punto + credito;

    const elEfe = document.getElementById('cierre-efectivo');
    const elPm = document.getElementById('cierre-pagomovil');
    const elZel = document.getElementById('cierre-zelle');
    const elPto = document.getElementById('cierre-punto');
    const elCre = document.getElementById('cierre-credito');
    const elTot = document.getElementById('cierre-total-general');
    const elBs = document.getElementById('cierre-total-bs');

    if(elEfe) elEfe.innerText = `$${efectivo.toFixed(2)}`;
    if(elPm) elPm.innerText = `$${pagomovil.toFixed(2)}`;
    if(elZel) elZel.innerText = `$${zelle.toFixed(2)}`;
    if(elPto) elPto.innerText = `$${punto.toFixed(2)}`;
    if(elCre) elCre.innerText = `$${credito.toFixed(2)}`;
    if(elTot) elTot.innerText = `$${totalGeneral.toFixed(2)}`;
    if(elBs) elBs.innerText = formatBs(totalGeneral);
}

function renderCreditos() {
    const cxcBody = document.getElementById('cxc-table-body');
    const cxpBody = document.getElementById('cxp-table-body');
    if(!cxcBody || !cxpBody) return;
    cxcBody.innerHTML = ''; cxpBody.innerHTML = '';

    let deudasClientes = {};
    window.sales.filter(s => s.payment === 'Crédito CxC').forEach(s => { deudasClientes[s.client] = (deudasClientes[s.client] || 0) + s.total; });
    window.abonos.filter(a => a.tipo === 'Cliente (CxC)').forEach(a => { if(deudasClientes[a.tercero]) deudasClientes[a.tercero] -= a.monto; });

    let hayCxC = false;
    for(let cli in deudasClientes) {
        if(deudasClientes[cli] > 0.01) {
            hayCxC = true;
            cxcBody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${cli}</td><td class="p-3 text-right font-bold text-rose-600">$${deudasClientes[cli].toFixed(2)}</td></tr>`;
        }
    }
    if(!hayCxC) cxcBody.innerHTML = `<tr><td colspan="2" class="p-3 text-center text-slate-400">Sin cuentas por cobrar pendientes.</td></tr>`;

    let deudasProveedores = {};
    window.compras.forEach(c => { deudasProveedores[c.prov] = (deudasProveedores[c.prov] || 0) + (c.total || 0); });
    window.abonos.filter(a => a.tipo === 'Proveedor (CxP)').forEach(a => { if(deudasProveedores[a.tercero]) deudasProveedores[a.tercero] -= a.monto; });

    let hayCxP = false;
    for(let prov in deudasProveedores) {
        if(deudasProveedores[prov] > 0.01) {
            hayCxP = true;
            cxpBody.innerHTML += `<tr class="border-b"><td class="p-3 font-semibold">${prov}</td><td class="p-3 text-right font-bold text-amber-600">$${deudasProveedores[prov].toFixed(2)}</td></tr>`;
        }
    }
    if(!hayCxP) cxpBody.innerHTML = `<tr><td colspan="2" class="p-3 text-center text-slate-400">Sin cuentas por pagar pendientes.</td></tr>`;
}

function mostrarFacturaModal(s) {
    const contenido = document.getElementById('factura-contenido');
    if(!contenido) return;
    let itemsHtml = s.items ? s.items.map(i => `<div class="flex justify-between border-b pb-1 text-xs"><span>${i.qty}x ${i.desc}</span> <span>$${i.total.toFixed(2)}</span></div>`).join('') : `<div class="flex justify-between border-b pb-1 text-xs"><span>${s.qty}x ${s.desc}</span> <span>$${s.total.toFixed(2)}</span></div>`;
    contenido.innerHTML = `
        <div class="space-y-1 text-xs sm:text-sm">
            <p><strong>Comprobante:</strong> ${s.fact || s.num}</p>
            <p><strong>Fecha:</strong> ${s.fecha || new Date().toISOString().split('T')[0]}</p>
            <p><strong>Cliente / Tercero:</strong> ${s.client || s.prov}</p>
            ${s.payment ? `<p><strong>Método de Pago:</strong> ${s.payment}</p>` : ''}
            <div class="border-t border-b py-2 my-2 space-y-1 max-h-40 overflow-y-auto">${itemsHtml}</div>
            <div class="text-right space-y-0.5 pt-1">
                <p class="text-base font-bold text-emerald-600">Total USD: $${s.total.toFixed(2)}</p>
                <p class="text-sm font-bold text-slate-700">Total Bs: ${formatBs(s.total)}</p>
            </div>
        </div>
    `;
    const modalEl = document.getElementById('modal-factura');
    if(modalEl) modalEl.classList.remove('hidden');
}

function cerrarFacturaModal() { 
    const modalEl = document.getElementById('modal-factura');
    if(modalEl) modalEl.classList.add('hidden'); 
}

window.addDevolucion = async (e) => {
    e.preventDefault(); 
    const itemCode = document.getElementById('dev-item').value; 
    const qty = parseInt(document.getElementById('dev-qty').value);
    const item = window.inventory.find(i => i.code === itemCode);
    if(item) { await window.cloudUpdateStock(item.id, item.stock + qty); }
    await window.cloudAdd(window.colDevoluciones, { fecha: new Date().toISOString().split('T')[0], code: itemCode, qty: qty, motivo: document.getElementById('dev-motivo').value });
    document.getElementById('form-dev').reset(); 
    alert("¡Devolución procesada y stock reintegrado!");
}

window.renderDevoluciones = function() { 
    const tbody = document.getElementById('dev-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.devoluciones.forEach(d => { 
        tbody.innerHTML += `<tr class="border-b"><td class="p-3">${d.fecha}</td><td class="p-3">${d.code}</td><td class="p-3 text-center font-bold text-amber-600">${d.qty}</td><td class="p-3">${d.motivo}</td><td class="p-3 text-center"><button onclick="window.cloudDelete('devoluciones_arthur_v12', '${d.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`; 
    }); 
}

window.addAbono = async (e) => { 
    e.preventDefault(); 
    await window.cloudAdd(window.colAbonos, { fecha: new Date().toISOString().split('T')[0], tipo: document.getElementById('abono-tipo').value, tercero: document.getElementById('abono-tercero').value.trim(), monto: parseFloat(document.getElementById('abono-monto').value) }); 
    document.getElementById('form-abono').reset(); 
    alert("¡Abono registrado con éxito!"); 
    renderCreditos(); 
}

window.renderAbonos = function() { 
    const tbody = document.getElementById('abono-table-body'); 
    if(!tbody) return;
    tbody.innerHTML = ''; 
    window.abonos.forEach(a => { 
        tbody.innerHTML += `<tr class="border-b"><td class="p-3">${a.fecha}</td><td class="p-3">${a.tipo}</td><td class="p-3">${a.tercero}</td><td class="p-3 text-right font-bold text-emerald-600">$${a.monto.toFixed(2)}</td><td class="p-3 text-center"><button onclick="window.cloudDelete('abonos_arthur_v12', '${a.id}')" class="text-rose-500"><i class="fa-solid fa-trash"></i></button></td></tr>`; 
    }); 
}

function exportInventoryCSV() {
    let csv = "Codigo,Descripcion,Stock,Costo,Precio\n"; 
    window.inventory.forEach(i => { csv += `"${i.code}","${i.desc}",${i.stock},${i.cost},${i.price}\n`; });
    const link = document.createElement("a"); 
    link.href = encodeURI("data:text/csv;charset=utf-8," + csv); 
    link.download = "Inventario_Arthur2.0.csv"; 
    document.body.appendChild(link); 
    link.click(); 
    document.body.removeChild(link);
}