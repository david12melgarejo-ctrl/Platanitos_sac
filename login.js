const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

router.post('/api/login', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = (req.body.password || '').trim();

  if (!email || !password) {
    return res.status(400).json({ ok: false, mensaje: 'Completa correo y contraseña.' });
  }

  try {
    const { data: emp, error: empErr } = await supabase
      .from('empleados')
      .select('id_empleado, nombres, apellidos, cargo, correo, password, activo')
      .ilike('correo', email)
      .maybeSingle();

    if (empErr) {
      console.error('Error en empleados:', empErr);
    }

    if (emp) {
      if (emp.password !== password) {
        return res.status(401).json({ ok: false, mensaje: 'Credenciales incorrectas' });
      }
      if (emp.activo === false) {
        return res.status(403).json({ ok: false, mensaje: 'Acceso denegado' });
      }
      const nombres = (emp.nombres || '').trim();
      const apellidos = (emp.apellidos || '').trim();
      const nombreCompleto = [nombres, apellidos].filter(Boolean).join(' ') || 'Sin nombre';
      return res.json({
        ok: true,
        usuario: {
          id: emp.id_empleado,
          nombres,
          apellidos,
          nombre: nombreCompleto,
          cargo: emp.cargo || 'Empleado',
          correo: emp.correo
        }
      });
    }

    const { data: usr, error: usrErr } = await supabase
      .from('usuarios')
      .select('id, nombres, apellidos, email, password, activo')
      .ilike('email', email)
      .maybeSingle();

    if (usrErr) {
      console.error('Error en usuarios:', usrErr);
      return res.status(500).json({ ok: false, mensaje: 'Error al consultar la base de datos.' });
    }

    if (!usr || usr.password !== password) {
      return res.status(401).json({ ok: false, mensaje: 'Credenciales incorrectas' });
    }

    if (usr.activo === false) {
      return res.status(403).json({ ok: false, mensaje: 'Acceso denegado' });
    }

    const nombres = (usr.nombres || '').trim();
    const apellidos = (usr.apellidos || '').trim();
    const nombreCompleto = [nombres, apellidos].filter(Boolean).join(' ') || 'Sin nombre';

    return res.json({
      ok: true,
      usuario: {
        id: usr.id,
        nombres,
        apellidos,
        nombre: nombreCompleto,
        cargo: 'Usuario',
        correo: usr.email
      }
    });
  } catch (err) {
    console.error('Error inesperado en /api/login:', err);
    return res.status(500).json({ ok: false, mensaje: 'Error interno del servidor.' });
  }
});

module.exports = router;