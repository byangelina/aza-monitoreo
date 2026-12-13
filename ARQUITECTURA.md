# Arquitectura y responsabilidades por capa

Este documento asigna responsabilidades a cada capa del sistema (RNF036). Describe la estructura actual del repositorio; no introduce cambios de comportamiento.

## Vista general

```
Sistema externo de captura / simulador
        │  POST /api/ingesta/inspecciones  (X-API-Key)
        ▼
┌─────────────────────────────┐        ┌──────────────────────────┐
│ API (aza-backend, Express)  │◄──────►│ Persistencia (PostgreSQL) │
│ validación · reglas · RBAC  │ Sequelize│ nueve tablas relacionadas │
└──────────────▲──────────────┘        └──────────────────────────┘
               │ HTTPS + JSON (Bearer JWT)
┌──────────────┴──────────────┐
│ Cliente (aza-frontend, React)│
│ presentación por perfil      │
└─────────────────────────────┘
```

El sistema externo calcula el ángulo y el estado; AZA los recibe, valida, guarda y presenta. La plataforma no analiza imágenes ni calcula el ángulo.

## Capa de presentación: `aza-frontend/src`

Responsable de mostrar la información y recoger las acciones de cada perfil. No decide permisos ni reglas de negocio: todo lo que importa se valida de nuevo en la API.

| Ubicación | Responsabilidad |
|---|---|
| `pages/` | Pantallas por función: acceso, Operador, Supervisor, Histórico, Gestión, Alarmas y Simulador. |
| `components/` | Piezas reutilizables: tablas, detalle de inspección, panel de alarmas y componentes de interfaz (diálogos, campos de formulario, estados vacíos y de error). |
| `layouts/AppLayout.jsx` | Estructura común y menú lateral según el rol. |
| `routes/AppRoutes.jsx` | Rutas y redirección a «Acceso restringido» cuando el perfil no corresponde. |
| `context/` | Estado compartido: sesión (`AuthContext`) y datos de la ventana reciente con actualización cada 5 s (`DataContext`). |
| `services/api.js` | Cliente HTTP: URL base (`VITE_API_BASE_URL`), cabecera de sesión y manejo de errores. La pantalla Simulador es la única que llama a la API directamente, porque envía con la clave de ingesta. |
| `services/dataService.js` | Traduce las respuestas de la API a la forma que consumen los componentes. |
| `utils/domain.js` | Constantes y formato de presentación: perfiles y rutas de inicio, zona horaria de Santiago y formato de fechas. |

## Capa de aplicación (API): `aza-backend/src`

Responsable de autenticar, autorizar, validar y aplicar las reglas del dominio. Es la única capa que accede a la base de datos.

| Ubicación | Responsabilidad |
|---|---|
| `routes/` | Mapa de endpoints y qué middleware protege a cada uno. |
| `middleware/auth.js` | Verifica el token de sesión, su versión y la cuenta; aplica `requireRole` por perfil (RNF007). |
| `middleware/apiKeyAuth.js` | Autentica al sistema de captura con `X-API-Key`, distinta de la sesión humana (RNF004). |
| `middleware/errorHandler.js` | Respuestas de error uniformes. |
| `controllers/` | Casos de uso: ingesta, consulta de inspecciones, alarmas, catálogos, gestión (recetas, lotes, batches, usuarios, reglas, auditoría), reportes y autenticación. |
| `utils/` | Validación de entradas (`validation.js`, `inspectionInput.js`, incluido el rechazo de fechas futuras), contraseñas, tokens, consultas de histórico y correo de recuperación. |
| `config/` | Variables de entorno (`env.js`) y conexión a la base (`database.js`). |

## Capa de persistencia: `aza-backend/src/models` y base PostgreSQL

Responsable de guardar los datos y sus relaciones.

| Elemento | Responsabilidad |
|---|---|
| `models/` | Definición de las nueve entidades (rol, usuario, receta, lote, batch, inspección, alarma, regla de alarma, auditoría) y sus relaciones. |
| `seed/` | Creación del esquema (`db:sync`), siembra de datos ficticios (`db:seed`) y migraciones (`db:migrate`). |
| `scripts/backup.cjs` | Respaldo lógico de la base (`npm run db:backup`). |
| PostgreSQL | Integridad referencial, índices y restricciones. Cada inspección conserva los límites de receta vigentes al registrarse. |

## Reglas de dependencia

1. El cliente solo habla con la API; nunca con la base.
2. Los controladores no construyen respuestas de presentación: devuelven datos. Los formatos de pantalla viven en el cliente.
3. Una regla de seguridad o de negocio se implementa en la API aunque el cliente también la muestre.
4. La configuración que cambia entre entornos (conexión a la base, URL de la API, claves y tiempos de sesión) se lee del entorno y no del código.

## Despliegue

`render.yaml` define el frontend como sitio estático y la API como servicio web; la base está en Supabase. Las cabeceras de seguridad del frontend (incluida la Content-Security-Policy) se declaran ahí. Si cambia la URL pública de la API, debe actualizarse `connect-src` en esa política.
