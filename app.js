require('dotenv').config();
const express = require('express');
const path = require('path');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Servir archivos estáticos de la carpeta public
app.use(express.static(path.join(__dirname, 'public')));

// Rutas de autenticación y sistema
const loginRoutes = require('./login');
const systemRoutes = require('./index');

app.use('/', loginRoutes);
app.use('/api', systemRoutes);

// Ruta directa a la app principal
app.get('/index', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});