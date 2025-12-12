# TuneHero Online Backend

Backend API para TuneHero - Sistema de ranking online

## Endpoints

### Autenticación
- `POST /api/register` - Registrar nuevo usuario
- `POST /api/login` - Iniciar sesión

### Ranking
- `GET /api/ranking` - Top 10 usuarios (por notas completadas)
- `GET /api/ranking/contrareloj` - Top 10 modo contrareloj (notas por minuto)

### Estadísticas
- `PUT /api/user/stats` - Actualizar estadísticas de usuario
- `GET /api/user/:username` - Obtener datos de usuario

## Deployment en Render

1. Conectar repositorio GitHub
2. Configurar variables de entorno:
   - `MONGODB_URI`: tu conexión MongoDB Atlas

## Tecnologías

- Node.js + Express
- MongoDB
- Bcrypt (passwords)
