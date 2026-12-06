const SUPABASE_URL = 'https://dphaaamrqbwnxfosmxef.supabase.co';
const SUPABASE_KEY = 'sb_publishable_E9cpPxAgEJbF4Sf0ovyrWQ_myHcyV4q';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = s => document.querySelector(s);
const V = h => { $('#view').innerHTML = h; };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const hoy = () => new Date().toISOString().slice(0, 10);
const horaActual = () => new Date().toTimeString().slice(0, 8);
const cap = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const money = n => 'S/ ' + Number(n || 0).toFixed(2);
const nombre = r => r.nombres
  ? `${r.nombres} ${r.apellidos || ''}`.trim()
  : (r.razon_social || r.nombre || r.nombre_categoria || r.nombre_marca || '');

const C = {};
const load = async t => {
  const { data } = await sb.from(t).select('*').limit(1000);
  C[t] = data || [];
};

const M = {
  categorias: {
    pk: 'id_categoria',
    f: [['nombre_categoria', 'Nombre', 'text', 1], ['descripcion', 'Descripción']]
  },
  marcas: {
    pk: 'id_marca',
    f: [['nombre_marca', 'Nombre', 'text', 1]]
  },
  proveedores: {
    pk: 'id_proveedor',
    f: [
      ['ruc', 'RUC', 'text', 1],
      ['razon_social', 'Razón social', 'text', 1],
      ['direccion', 'Dirección'],
      ['telefono', 'Teléfono'],
      ['correo', 'Correo', 'email']
    ]
  },
  empleados: {
    pk: 'id_empleado',
    f: [
      ['dni', 'DNI', 'text', 1],
      ['nombres', 'Nombres', 'text', 1],
      ['apellidos', 'Apellidos', 'text', 1],
      ['cargo', 'Cargo'],
      ['sueldo', 'Sueldo', 'number'],
      ['fecha_ingreso', 'Fecha de ingreso', 'date'],
      ['correo', 'Correo', 'email', 1],
      ['password', 'Contraseña', 'text', 1],
      ['activo', 'Estado', 'sel', 1, [[true, 'Activo'], [false, 'Inactivo']]]
    ]
  },
  clientes: {
    pk: 'id_cliente',
    f: [
      ['dni', 'DNI', 'text', 1],
      ['nombres', 'Nombres', 'text', 1],
      ['apellidos', 'Apellidos', 'text', 1],
      ['direccion', 'Dirección'],
      ['telefono', 'Teléfono'],
      ['correo', 'Correo', 'email']
    ]
  },
  productos: {
    pk: 'id_producto',
    f: [
      ['nombre', 'Nombre', 'text', 1],
      ['precio', 'Precio', 'number', 1],
      ['stock', 'Stock', 'number', 1],
      ['id_categoria', 'Categoría', 'sel', 0, 'categorias'],
      ['id_proveedor', 'Proveedor', 'sel', 0, 'proveedores'],
      ['estado', 'Estado', 'sel', 0, [[1, 'Activo'], [0, 'Inactivo']]]
    ]
  },
  variantes: {
    pk: 'id_variante',
    f: [
      ['id_producto', 'Producto', 'sel', 1, 'productos'],
      ['talla', 'Talla'],
      ['color', 'Color'],
      ['stock_variante', 'Stock', 'number']
    ]
  },
  movimientos_inventario: {
    pk: 'id_movimiento',
    f: [
      ['id_producto', 'Producto', 'sel', 1, 'productos'],
      ['tipo_movimiento', 'Tipo', 'sel', 1, [['entrada', 'Entrada'], ['salida', 'Salida'], ['ajuste', 'Ajuste']]],
      ['cantidad', 'Cantidad', 'number', 1],
      ['fecha_movimiento', 'Fecha', 'date'],
      ['motivo', 'Motivo']
    ]
  },
  transaccion_saldo: {
    pk: 'id_transaccion',
    f: [
      ['id_cliente', 'Cliente', 'sel', 1, 'clientes'],
      ['monto', 'Monto', 'number', 1],
      ['tipo_transaccion', 'Tipo', 'sel', 1, [['recarga', 'Recarga'], ['consumo', 'Consumo']]],
      ['fecha_transaccion', 'Fecha', 'date']
    ]
  }
};

const D = {
  ventas: {
    t: 'Venta', det: 'detalle_venta', fk: 'id_venta',
    p: 'id_cliente', pt: 'clientes', pl: 'Cliente',
    pr: 'precio_venta', d: 'fecha_venta', mov: 'salida', s: -1
  },
  compras: {
    t: 'Compra', det: 'detalle_compra', fk: 'id_compra',
    p: 'id_proveedor', pt: 'proveedores', pl: 'Proveedor',
    pr: 'precio_compra', d: 'fecha_compra', mov: 'entrada', s: 1
  }
};

const NAV = [
  ['dash', 'Inicio'],
  ['ventas', 'Ventas'],
  ['compras', 'Compras'],
  ['inventario', 'Inventario'],
  ['empleados', 'Empleados / Añadir personal']
];

const INV_SUBS = [
  ['movimientos_inventario', 'Movimientos'],
  ['productos', 'Productos'],
  ['categorias', 'Categorías'],
  ['marcas', 'Marcas'],
  ['variantes', 'Variantes'],
  ['clientes', 'Clientes'],
  ['proveedores', 'Proveedores'],
  ['transaccion_saldo', 'Saldo de clientes']
];

let subInvActual = 'movimientos_inventario';
let clockTimer = null;
let horaManual = false;

function stopClock() {
  if (clockTimer) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
}

const opts = (t, sel) => '<option value="">--</option>' + (C[t] || []).map(r => {
  const id = r[M[t].pk];
  return `<option value="${id}"${id == sel ? ' selected' : ''}>${esc(nombre(r))}</option>`;
}).join('');
const pkOf = t => M[t].pk;
const lookup = (t, id) => {
  const r = (C[t] || []).find(r => r[pkOf(t)] == id);
  return r ? nombre(r) : '';
};

const getUser = () => JSON.parse(localStorage.getItem('platanitos_user') || 'null');

async function hydrateUserNames(u) {
  if (!u || (u.nombres && u.apellidos) || !u.correo) return u;
  try {
    const { data: emp } = await sb
      .from('empleados')
      .select('nombres, apellidos, cargo')
      .ilike('correo', u.correo)
      .maybeSingle();
    if (emp && (emp.nombres || emp.apellidos)) {
      const updated = {
        ...u,
        nombres: (emp.nombres || '').trim(),
        apellidos: (emp.apellidos || '').trim(),
        cargo: emp.cargo || u.cargo || 'Empleado'
      };
      updated.nombre = [updated.nombres, updated.apellidos].filter(Boolean).join(' ');
      localStorage.setItem('platanitos_user', JSON.stringify(updated));
      return updated;
    }

    const { data: usr } = await sb
      .from('usuarios')
      .select('nombres, apellidos')
      .ilike('email', u.correo)
      .maybeSingle();
    if (usr && (usr.nombres || usr.apellidos)) {
      const updated = {
        ...u,
        nombres: (usr.nombres || '').trim(),
        apellidos: (usr.apellidos || '').trim(),
        cargo: u.cargo || 'Usuario'
      };
      updated.nombre = [updated.nombres, updated.apellidos].filter(Boolean).join(' ');
      localStorage.setItem('platanitos_user', JSON.stringify(updated));
      return updated;
    }
  } catch (_) {}
  return u;
}

async function renderUserBox() {
  let u = getUser();
  if (!u) return;
  u = await hydrateUserNames(u);
  const fullName = [u.nombres, u.apellidos].filter(Boolean).join(' ') || 'Invitado';
  $('#user-box').innerHTML = `
    <span class="user-welcome">Bienvenido</span>
    <strong class="user-name">${esc(fullName)}</strong>
  `;
}

function entrar() {
  $('#login').hidden = true;
  $('#app').hidden = false;
  renderUserBox();
  $('#nav').innerHTML = NAV.map(n => `<button data-k="${n[0]}">${n[1]}</button>`).join('');
  $('#nav').onclick = e => {
    const b = e.target.closest('button[data-k]');
    if (b) go(b.dataset.k);
  };
  go('dash');
}

async function go(k) {
  stopClock();
  $('#ttl').textContent = NAV.find(n => n[0] === k)[1];
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  V('Cargando…');
  try {
    if (k === 'dash') await dash();
    else if (D[k]) await doc(k);
    else if (k === 'inventario') await inventarioView(subInvActual);
    else await crud(k);
  } catch (e) {
    V(`<p class="err">${esc(e.message)}</p>`);
  }
}

if (getUser()) entrar();

$('#lf').onsubmit = async e => {
  e.preventDefault();
  $('#le').textContent = '';
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: $('#em').value, password: $('#pw').value })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      $('#le').textContent = data.mensaje || 'Credenciales incorrectas';
      return;
    }
    localStorage.setItem('platanitos_user', JSON.stringify(data.usuario));
    entrar();
  } catch (err) {
    console.error(err);
    $('#le').textContent = 'No se pudo conectar con el servidor.';
  }
};

$('#out').onclick = () => {
  stopClock();
  localStorage.removeItem('platanitos_user');
  location.reload();
};

async function dash() {
  const T = ['clientes', 'productos', 'proveedores', 'empleados', 'ventas', 'compras'];
  const c = await Promise.all(T.map(t => sb.from(t).select('*', { count: 'exact', head: true })));
  const { data: vt } = await sb.from('ventas').select('total,fecha_venta,hora').order('fecha_venta', { ascending: false });
  const { data: bj } = await sb.from('productos').select('nombre,stock').lte('stock', 5).limit(10);

  const totalVendido = (vt || []).reduce((s, r) => s + Number(r.total || 0), 0);

  const porDia = {};
  (vt || []).forEach(r => {
    const f = r.fecha_venta || 'Sin fecha';
    porDia[f] = (porDia[f] || 0) + Number(r.total || 0);
  });
  const diasOrdenados = Object.entries(porDia).slice(0, 7).reverse();
  const maxDia = Math.max(1, ...diasOrdenados.map(([, v]) => v));

  const cards6 = T.map((t, i) => `
    <div class="card">
      <small>${esc(cap(t))}</small>
      <b>${c[i].count ?? 0}</b>
    </div>
  `).join('');

  const barrasVerticales = diasOrdenados.length
    ? `<div class="v-bars">${diasOrdenados.map(([dia, monto]) => {
      const pct = Math.max(4, Math.round((monto / maxDia) * 100));
      return `
        <div class="v-col">
          <span class="v-val">${money(monto)}</span>
          <div class="v-bar-wrap">
            <div class="v-bar" style="height:${pct}%" title="${esc(dia)}: ${money(monto)}"></div>
          </div>
          <span class="v-lbl">${esc(dia.slice(5))}</span>
        </div>
      `;
    }).join('')}</div>`
    : '<p style="color:var(--mu)">Sin ventas registradas aún.</p>';

  const stockBajoHtml = bj && bj.length
    ? `<div class="stock-list">${bj.map(p => `
      <div class="stock-item">
        <span>${esc(cap(p.nombre))}</span>
        <span>Stock: ${esc(p.stock)}</span>
      </div>
    `).join('')}</div>`
    : '<p style="color:var(--mu)">Sin alertas de stock.</p>';

  V(`
    <div class="dash-top">
      ${cards6}
      <div class="card dash-total">
        <small>Total vendido</small>
        <b>${money(totalVendido)}</b>
      </div>
    </div>

    <div class="dash-bottom">
      <div class="card">
        <h3>Ventas por día</h3>
        ${barrasVerticales}
      </div>
      <div class="card">
        <h3>Productos con stock bajo (5 o menos)</h3>
        ${stockBajoHtml}
      </div>
    </div>
  `);
}

let cart = [];

async function doc(k) {
  const d = D[k];
  cart = [];
  horaManual = false;
  await Promise.all([d.pt, 'empleados', 'productos', 'variantes'].map(load));

  const { data: h } = await sb
    .from(k)
    .select('*')
    .order(d.d, { ascending: false })
    .order('hora', { ascending: false, nullsFirst: false })
    .limit(20);

  const productosActivos = C.productos.filter(p => p.estado !== 0);

  const varOpts = idProd => {
    const vars = (C.variantes || []).filter(v => v.id_producto == idProd);
    if (!vars.length) return '<option value="">Estándar</option>';
    return '<option value="">-- Variante --</option>' + vars.map(v => {
      const descVar = [v.talla, v.color].filter(Boolean).join(' / ') || 'Variante';
      return `<option value="${v.id_variante}" data-stock="${v.stock_variante ?? ''}">${esc(descVar)}</option>`;
    }).join('');
  };

  V(`
    <div class="card">
      <div class="row">
        <label>${d.pl}<select id="pty">${opts(d.pt)}</select></label>
        <label>Empleado<select id="emp">${opts('empleados')}</select></label>
        <label>Fecha<input id="fec" type="date" value="${hoy()}"></label>
        <label>Hora en vivo<input id="hor" type="time" step="1" value="${horaActual()}"></label>
      </div>

      <div class="row">
        <label style="flex:2;min-width:200px">Producto
          <select id="prd">
            ${productosActivos.map(p => `<option value="${p.id_producto}">${esc(p.nombre)}</option>`).join('')}
          </select>
        </label>
        <label>Stock disponible
          <input id="stk_disp" type="text" readonly value="0" style="background:#f0f9ff;font-weight:700;color:#0369a1">
        </label>
        <label>Talla / Color
          <select id="vrn">${varOpts(productosActivos[0]?.id_producto)}</select>
        </label>
        <label>Cantidad<input id="qty" type="number" min="1" value="1"></label>
        <label>Precio unitario<input id="pre" type="number" step="0.01" min="0"></label>
      </div>

      <div class="row">
        ${k === 'ventas' ? `
          <label>Tipo descuento
            <select id="dtipo">
              <option value="ninguno">Sin descuento</option>
              <option value="pct">Porcentaje (%)</option>
              <option value="monto">Monto fijo (S/)</option>
            </select>
          </label>
          <label>Valor descuento
            <input id="dval" type="number" step="0.01" min="0" value="0" placeholder="0">
          </label>
        ` : ''}
        <button id="add" type="button">Agregar al detalle</button>
      </div>

      <div class="tw">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Variante</th>
              <th>Cant.</th>
              <th>Precio</th>
              ${k === 'ventas' ? '<th>Descuento</th>' : ''}
              <th>Subtotal</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="cb"></tbody>
        </table>
      </div>
      <p class="tot" id="tt"></p>
      <div class="row">
        ${k === 'ventas' ? '<label style="flex:none;flex-direction:row;align-items:center"><input id="sal" type="checkbox" style="width:auto">Pagar con saldo del cliente</label>' : ''}
        <button id="save" type="button">Guardar ${d.t.toLowerCase()}</button>
      </div>
    </div>

    <h3>Últimas ${k}</h3>
    <div class="tw">
      <table>
        <thead><tr><th>Fecha</th><th>Hora</th><th>${d.pl}</th><th>Empleado</th><th>Total</th></tr></thead>
        <tbody>
          ${(h || []).map(r => `
            <tr>
              <td>${esc(r[d.d] ?? '')}</td>
              <td>${esc(r.hora || '-')}</td>
              <td>${esc(lookup(d.pt, r[d.p]))}</td>
              <td>${esc(lookup('empleados', r.id_empleado))}</td>
              <td>${money(r.total)}</td>
            </tr>
          `).join('') || '<tr><td colspan="5">Sin registros.</td></tr>'}
        </tbody>
      </table>
    </div>
  `);

  const horInput = $('#hor');
  horInput.addEventListener('input', () => { horaManual = true; });
  horInput.addEventListener('change', () => { horaManual = true; });

  clockTimer = setInterval(() => {
    const el = $('#hor');
    if (!el) return stopClock();
    if (!horaManual) {
      el.value = horaActual();
    }
  }, 1000);

  const prod = () => C.productos.find(p => p.id_producto == $('#prd').value);

  const syncStockYPrecio = () => {
    const p = prod();
    $('#pre').value = p && k === 'ventas' ? p.precio : '';
    $('#vrn').innerHTML = varOpts(p?.id_producto);
    const vSel = $('#vrn').options[$('#vrn').selectedIndex];
    const vStock = vSel?.dataset?.stock;
    $('#stk_disp').value = vStock !== undefined && vStock !== '' ? `${vStock} und.` : `${p?.stock ?? 0} und.`;
  };

  const calcItem = (q, pr, tipo, val) => {
    const bruto = q * pr;
    if (k !== 'ventas' || tipo === 'ninguno' || !val || val <= 0) {
      return { neto: bruto, etiqueta: 'no aplicado' };
    }
    if (tipo === 'pct') {
      const pct = Math.min(100, Math.max(0, val));
      const descMonto = bruto * (pct / 100);
      return { neto: Math.max(0, bruto - descMonto), etiqueta: `${pct}% (-${money(descMonto)})` };
    }
    const descMonto = Math.min(bruto, Math.max(0, val));
    return { neto: Math.max(0, bruto - descMonto), etiqueta: `-${money(descMonto)}` };
  };

  const draw = () => {
    $('#cb').innerHTML = cart.map((i, n) => `
      <tr>
        <td>${esc(i.n)}</td>
        <td>${esc(i.v || '-')}</td>
        <td>${i.q}</td>
        <td>${money(i.p)}</td>
        ${k === 'ventas' ? `<td>${esc(i.descLabel)}</td>` : ''}
        <td>${money(i.sub)}</td>
        <td><button type="button" class="rd" data-n="${n}">Quitar</button></td>
      </tr>
    `).join('') || `<tr><td colspan="${k === 'ventas' ? 7 : 6}">Agrega productos al detalle.</td></tr>`;

    $('#tt').textContent = 'Total: ' + money(cart.reduce((s, i) => s + i.sub, 0));
  };

  syncStockYPrecio();
  draw();

  $('#prd').onchange = syncStockYPrecio;
  $('#vrn').onchange = () => {
    const p = prod();
    const vSel = $('#vrn').options[$('#vrn').selectedIndex];
    const vStock = vSel?.dataset?.stock;
    $('#stk_disp').value = vStock !== undefined && vStock !== '' ? `${vStock} und.` : `${p?.stock ?? 0} und.`;
  };

  $('#add').onclick = () => {
    const p = prod(), q = +$('#qty').value, pr = +$('#pre').value;
    if (!p || q < 1 || !(pr >= 0) || $('#pre').value === '') return alert('Completa producto, cantidad y precio.');
    const vrnSel = $('#vrn');
    const vrnTexto = vrnSel.options[vrnSel.selectedIndex]?.text || '-';
    const tipo = k === 'ventas' ? $('#dtipo').value : 'ninguno';
    const val = k === 'ventas' ? +$('#dval').value : 0;
    const { neto, etiqueta } = calcItem(q, pr, tipo, val);

    cart.push({
      id: p.id_producto,
      n: p.nombre,
      v: vrnTexto,
      q,
      p: pr,
      descLabel: etiqueta,
      sub: neto
    });
    draw();
  };

  $('#cb').onclick = e => {
    const b = e.target.closest('button');
    if (b) { cart.splice(+b.dataset.n, 1); draw(); }
  };

  $('#save').onclick = () => guardar(k);
}

async function guardar(k) {
  const d = D[k];
  if (!cart.length) return alert('Agrega al menos un producto.');

  const total = cart.reduce((s, i) => s + i.sub, 0);
  const pty = $('#pty').value || null;
  const fec = $('#fec').value || hoy();
  const hor = (horaManual && $('#hor')?.value ? $('#hor').value : horaActual()).slice(0, 8);
  if ($('#hor')) $('#hor').value = hor;

  if (d.s < 0) {
    for (const i of cart) {
      const p = C.productos.find(x => x.id_producto == i.id);
      if (p && p.stock < i.q) return alert('Stock insuficiente de ' + p.nombre + ' (hay ' + p.stock + ').');
    }
  }

  const usaSaldo = k === 'ventas' && $('#sal')?.checked;
  if (usaSaldo) {
    if (!pty) return alert('Elige un cliente para pagar con saldo.');
    const { data: tr } = await sb.from('transaccion_saldo').select('monto,tipo_transaccion').eq('id_cliente', pty);
    const saldo = (tr || []).reduce((s, t) => s + (t.tipo_transaccion === 'recarga' ? 1 : -1) * Number(t.monto || 0), 0);
    if (saldo < total) return alert('Saldo insuficiente: ' + money(saldo));
  }

  const id = crypto.randomUUID();
  let r = await sb.from(k).insert({
    ['id_' + k.slice(0, -1)]: id,
    [d.p]: pty,
    id_empleado: $('#emp').value || null,
    [d.d]: fec,
    hora: hor,
    total
  });
  if (r.error) return alert(r.error.message);

  const filasDetalle = cart.map(i => {
    const base = {
      [d.fk]: id,
      id_producto: i.id,
      cantidad: i.q,
      [d.pr]: i.p,
      subtotal: i.sub
    };
    if (k === 'ventas') base.descuento = i.descLabel || 'no aplicado';
    return base;
  });

  r = await sb.from(d.det).insert(filasDetalle);
  if (r.error) return alert(r.error.message);

  for (const i of cart) {
    const p = C.productos.find(x => x.id_producto == i.id);
    const nuevoStock = (p?.stock ?? 0) + d.s * i.q;
    await sb.from('productos').update({ stock: nuevoStock }).eq('id_producto', i.id);
    if (p) p.stock = nuevoStock;

    await sb.from('movimientos_inventario').insert({
      id_producto: i.id,
      tipo_movimiento: d.mov,
      cantidad: i.q,
      fecha_movimiento: fec,
      motivo: `${d.t} ${id.slice(0, 8)} (${hor})`
    });
  }

  if (usaSaldo) {
    await sb.from('transaccion_saldo').insert({
      id_cliente: pty,
      monto: total,
      tipo_transaccion: 'consumo',
      fecha_transaccion: fec
    });
  }

  stopClock();
  alert(`${d.t} guardada correctamente (${fec} ${hor}).`);
  await doc(k);
}

async function inventarioView(subKey = 'movimientos_inventario') {
  subInvActual = INV_SUBS.some(s => s[0] === subKey) ? subKey : 'movimientos_inventario';
  V(`
    <div class="subbar" id="subbar">
      ${INV_SUBS.map(([key, label]) => `
        <button type="button" class="subtab${key === subInvActual ? ' on' : ''}" data-sub="${key}">${esc(label)}</button>
      `).join('')}
    </div>
    <div id="subview">Cargando…</div>
  `);

  $('#subbar').onclick = e => {
    const btn = e.target.closest('button[data-sub]');
    if (!btn) return;
    inventarioView(btn.dataset.sub);
  };

  await crud(subInvActual, '#subview', () => inventarioView(subInvActual));
}

async function crud(k, targetSel = '#view', onDone = null) {
  const m = M[k];
  const mount = sel => {
    const el = document.querySelector(sel);
    if (el) el.innerHTML = '';
    return el;
  };
  const container = mount(targetSel);
  if (!container) return;

  await Promise.all([...new Set(m.f.filter(x => typeof x[4] === 'string').map(x => x[4]))].map(load));
  const { data, error } = await sb.from(k).select('*').limit(500);
  if (error) {
    container.innerHTML = `<p class="err">${esc(error.message)}</p>`;
    return;
  }

  const cell = (x, v) => x[2] !== 'sel'
    ? esc(v)
    : Array.isArray(x[4])
      ? esc((x[4].find(o => o[0] == v) || [])[1] ?? v)
      : esc(lookup(x[4], v));

  container.innerHTML = `
    <div class="row">
      <button id="new" type="button">Nuevo registro</button>
      <input id="q" placeholder="Buscar">
    </div>
    <div class="tw">
      <table>
        <thead><tr>${m.f.map(x => `<th>${x[1]}</th>`).join('')}<th></th></tr></thead>
        <tbody id="tb"></tbody>
      </table>
    </div>
  `;

  const draw = () => {
    const q = container.querySelector('#q').value.toLowerCase();
    container.querySelector('#tb').innerHTML = data
      .filter(r => JSON.stringify(Object.values(r)).toLowerCase().includes(q))
      .map(r => `
        <tr>
          ${m.f.map(x => `<td>${cell(x, r[x[0]])}</td>`).join('')}
          <td>
            <button type="button" data-a="e" data-id="${r[m.pk]}" class="gr">Editar</button>
            <button type="button" data-a="d" data-id="${r[m.pk]}" class="rd">Eliminar</button>
          </td>
        </tr>
      `).join('') || `<tr><td colspan="${m.f.length + 1}">Sin registros.</td></tr>`;
  };

  draw();
  container.querySelector('#q').oninput = draw;
  container.querySelector('#new').onclick = () => form(k, null, onDone || (() => crud(k, targetSel, onDone)));
  container.querySelector('#tb').onclick = async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const row = data.find(r => r[m.pk] == b.dataset.id);
    if (b.dataset.a === 'e') return form(k, row, onDone || (() => crud(k, targetSel, onDone)));
    if (!confirm('¿Eliminar este registro?')) return;
    const { error: delErr } = await sb.from(k).delete().eq(m.pk, row[m.pk]);
    if (delErr) alert('No se pudo eliminar: ' + delErr.message);
    else (onDone ? onDone() : crud(k, targetSel, onDone));
  };
}

function form(k, row, onSaved = null) {
  const m = M[k];
  $('#mbox').innerHTML = `
    <h3>${row ? 'Editar' : 'Nuevo'} registro</h3>
    <form id="f">
      ${m.f.map(x => {
        const v = row ? row[x[0]] ?? '' : (x[2] === 'date' ? hoy() : '');
        const inp = x[2] === 'sel'
          ? `<select name="${x[0]}">${Array.isArray(x[4])
              ? '<option value="">--</option>' + x[4].map(o => `<option value="${o[0]}"${o[0] == v ? ' selected' : ''}>${o[1]}</option>`).join('')
              : opts(x[4], v)}</select>`
          : `<input name="${x[0]}" type="${x[2] || 'text'}" step="any" value="${esc(v)}"${x[3] ? ' required' : ''}>`;
        return `<label>${x[1]}${inp}</label>`;
      }).join('')}
      <div class="row">
        <button>Guardar cambios</button>
        <button type="button" id="cx" class="gr">Cancelar</button>
      </div>
    </form>
  `;
  $('#modal').hidden = false;
  $('#cx').onclick = () => { $('#modal').hidden = true; };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const o = {};
    m.f.forEach(x => {
      const v = e.target[x[0]].value;
      const num = x[2] === 'number' || (Array.isArray(x[4]) && typeof x[4][0][0] === 'number');
      o[x[0]] = v === '' ? null : num ? Number(v) : v;
    });
    const r = row ? await sb.from(k).update(o).eq(m.pk, row[m.pk]) : await sb.from(k).insert(o);
    if (r.error) return alert(r.error.message);
    $('#modal').hidden = true;
    if (onSaved) onSaved();
    else crud(k);
  };
}