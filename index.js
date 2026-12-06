const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Resumen rápido para el panel / dashboard
router.get('/resumen', async (req, res) => {
  try {
    const tablas = ['clientes', 'productos', 'proveedores', 'empleados', 'ventas', 'compras'];
    const conteos = await Promise.all(
      tablas.map(async (tabla) => {
        const { count, error } = await supabase
          .from(tabla)
          .select('*', { count: 'exact', head: true });
        return [tabla, error ? 0 : (count ?? 0)];
      })
    );

    const { data: ventas } = await supabase.from('ventas').select('total');
    const totalVendido = (ventas || []).reduce((acc, r) => acc + Number(r.total || 0), 0);

    res.json({
      ok: true,
      conteos: Object.fromEntries(conteos),
      totalVendido
    });
  } catch (err) {
    console.error('Error en /api/resumen:', err);
    res.status(500).json({ ok: false, mensaje: 'No se pudo obtener el resumen.' });
  }
});

// Listado de empleados sin exponer la columna password
router.get('/empleados-acceso', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('empleados')
      .select('id_empleado, nombres, apellidos, cargo, correo, activo')
      .order('apellidos', { ascending: true });

    if (error) {
      return res.status(500).json({ ok: false, mensaje: error.message });
    }
    res.json({ ok: true, empleados: data || [] });
  } catch (err) {
    console.error('Error en /api/empleados-acceso:', err);
    res.status(500).json({ ok: false, mensaje: 'Error interno del servidor.' });
  }
});

module.exports = router;