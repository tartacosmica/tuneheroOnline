const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const bcrypt = require('bcrypt');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://tinchobs:tinchobs@node.xipbq4p.mongodb.net/?appName=node';
let db;
let usersCollection;

MongoClient.connect(MONGODB_URI)
  .then(client => {
    console.log('✅ Connected to MongoDB');
    db = client.db('tunehero');
    usersCollection = db.collection('usuarios');
    
    // Crear índices
    usersCollection.createIndex({ username: 1 }, { unique: true });
    usersCollection.createIndex({ notasCompletadas: -1 });
    usersCollection.createIndex({ notasPorMinuto: -1 });
  })
  .catch(error => console.error('❌ MongoDB connection error:', error));

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'TuneHero API is running', version: '1.0.0' });
});

// Registrar usuario
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username y password son requeridos' });
    }
    
    if (username.length < 3 || password.length < 6) {
      return res.status(400).json({ error: 'Username mínimo 3 caracteres, password mínimo 6' });
    }
    
    // Verificar si el usuario ya existe
    const existingUser = await usersCollection.findOne({ username });
    if (existingUser) {
      return res.status(409).json({ error: 'El usuario ya existe' });
    }
    
    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Crear nuevo usuario
    const newUser = {
      username,
      password: hashedPassword,
      notasCompletadas: 0,
      tiempoPractica: 0,
      maxCombo: 0,
      nivel: 1,
      notasPorMinuto: 0,
      createdAt: new Date()
    };
    
    const result = await usersCollection.insertOne(newUser);
    
    res.status(201).json({
      success: true,
      userId: result.insertedId,
      username: newUser.username
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// Iniciar sesión
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username y password son requeridos' });
    }
    
    // Buscar usuario
    const user = await usersCollection.findOne({ username });
    if (!user) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    
    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
    
    // No enviar la contraseña
    const { password: _, ...userWithoutPassword } = user;
    
    res.json({
      success: true,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// Obtener ranking general (top 10 por notas completadas)
app.get('/api/ranking', async (req, res) => {
  try {
    const topUsers = await usersCollection
      .find({})
      .sort({ notasCompletadas: -1 })
      .limit(10)
      .project({ password: 0 })
      .toArray();
    
    res.json({ ranking: topUsers });
  } catch (error) {
    console.error('Error al obtener ranking:', error);
    res.status(500).json({ error: 'Error al obtener ranking' });
  }
});

// Obtener ranking contrareloj (top 10 por notas por minuto)
app.get('/api/ranking/contrareloj', async (req, res) => {
  try {
    const topUsers = await usersCollection
      .find({})
      .sort({ notasPorMinuto: -1 })
      .limit(10)
      .project({ password: 0 })
      .toArray();
    
    res.json({ ranking: topUsers });
  } catch (error) {
    console.error('Error al obtener ranking contrareloj:', error);
    res.status(500).json({ error: 'Error al obtener ranking contrareloj' });
  }
});

// Actualizar estadísticas de usuario
app.put('/api/user/stats', async (req, res) => {
  try {
    const { username, notasCompletadas, tiempoPractica, maxCombo, nivel, notasPorMinuto } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username es requerido' });
    }
    
    const updateData = {};
    if (notasCompletadas !== undefined) updateData.notasCompletadas = notasCompletadas;
    if (tiempoPractica !== undefined) updateData.tiempoPractica = tiempoPractica;
    if (maxCombo !== undefined) updateData.maxCombo = maxCombo;
    if (nivel !== undefined) updateData.nivel = nivel;
    if (notasPorMinuto !== undefined) updateData.notasPorMinuto = notasPorMinuto;
    updateData.lastUpdated = new Date();
    
    const result = await usersCollection.updateOne(
      { username },
      { $set: updateData }
    );
    
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json({ success: true, message: 'Estadísticas actualizadas' });
  } catch (error) {
    console.error('Error al actualizar estadísticas:', error);
    res.status(500).json({ error: 'Error al actualizar estadísticas' });
  }
});

// Obtener estadísticas de un usuario específico
app.get('/api/user/:username', async (req, res) => {
  try {
    const { username } = req.params;
    
    const user = await usersCollection.findOne(
      { username },
      { projection: { password: 0 } }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
