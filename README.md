# Pruebas Automatizadas E2E - Sistema de Venta de Entradas

Este proyecto contiene las pruebas automatizadas End-to-End (E2E) para el Sistema de Venta de Entradas utilizando Playwright y TypeScript.

## Arquitectura del Sistema

El sistema utiliza nginx como proxy reverso con la siguiente configuración:

- **Frontend**: Servido desde `https://localhost/` (Angular)
- **Backend API**: Proxied a través de `https://localhost/api/` (NestJS)
- **WebSocket**: Disponible en `wss://localhost/socket.io/` (Socket.IO)
- **SSL**: Certificados auto-firmados para desarrollo local

## Estructura del Proyecto

```
PruebasAutomatizadas/
├── tests/              # Archivos de pruebas organizados por funcionalidad
├── pages/              # Page Objects (patrón POM)
├── helpers/            # Utilidades y funciones auxiliares
├── fixtures/           # Datos de prueba reutilizables
├── reports/            # Reportes generados (gitignored)
├── screenshots/        # Capturas de pantalla (gitignored)
├── playwright.config.ts # Configuración de Playwright
├── tsconfig.json       # Configuración de TypeScript
├── package.json        # Dependencias y scripts
├── .env.test          # Variables de entorno para pruebas
└── .gitignore         # Archivos a ignorar en Git
```

## Requisitos Previos

- Node.js >= 18.0.0
- npm o yarn
- Sistema de Venta de Entradas ejecutándose con nginx:
  - Sistema completo: https://localhost (nginx proxy)
  - Frontend: Servido por nginx desde /
  - Backend API: Proxied por nginx desde /api/
  - WebSocket: Disponible en /socket.io/

## Instalación

1. Instalar dependencias:
```bash
npm install
```

2. Instalar navegadores de Playwright:
```bash
npm run install:browsers
```

## Configuración

Las variables de entorno se configuran en el archivo `.env.test`. Las principales configuraciones incluyen:

- `BASE_URL`: URL base del sistema (por defecto: https://localhost)
- `API_BASE_URL`: URL de la API (por defecto: https://localhost/api)
- `WS_URL`: URL del WebSocket (por defecto: wss://localhost/socket.io)
- `IGNORE_HTTPS_ERRORS`: Ignorar errores SSL (true para desarrollo)
- `TEST_TIMEOUT`: Timeout global para las pruebas (60 segundos)

### Configuración SSL

El sistema utiliza certificados auto-firmados para desarrollo. Las pruebas están configuradas para:

- Ignorar errores de certificados SSL
- Aceptar certificados auto-firmados
- Usar HTTPS en todas las conexiones

## Ejecución de Pruebas

### Comandos Disponibles

```bash
# Ejecutar todas las pruebas
npm test

# Ejecutar pruebas con interfaz gráfica
npm run test:headed

# Ejecutar pruebas en modo debug
npm run test:debug

# Ejecutar pruebas con UI interactiva
npm run test:ui

# Ver reporte HTML
npm run test:report

# Generar y abrir reporte Allure
npm run test:allure
```

### Navegadores Soportados

- Chromium (con configuración SSL)
- Firefox (con configuración SSL)
- WebKit (Safari)
- Mobile Chrome
- Mobile Safari
- Microsoft Edge
- Google Chrome

Todos los navegadores están configurados para manejar certificados SSL auto-firmados.

## Reportes

El proyecto genera múltiples tipos de reportes:

1. **HTML Report**: Reporte visual con capturas de pantalla
2. **Allure Report**: Reporte detallado con historial y tendencias
3. **JSON Report**: Datos estructurados para integración
4. **JUnit Report**: Para integración con CI/CD

## Patrones de Diseño

### Page Object Model (POM)

Cada página de la aplicación tiene su correspondiente Page Object en la carpeta `pages/`. Esto encapsula:

- Localizadores de elementos
- Acciones específicas de la página
- Validaciones y assertions

### Helpers

Funciones utilitarias reutilizables en la carpeta `helpers/`:

- `auth.helper.ts`: Autenticación y manejo de sesiones
- `api.helper.ts`: Llamadas a la API REST (a través de nginx)
- `websocket.helper.ts`: Comunicación WebSocket (Socket.IO)
- `data-generator.ts`: Generación de datos de prueba

### Fixtures

Datos de prueba organizados en la carpeta `fixtures/`:

- `user.fixtures.ts`: Datos de usuarios
- `event.fixtures.ts`: Datos de eventos
- `payment.fixtures.ts`: Datos de pago

## Flujos de Prueba Cubiertos

1. **Registro de Usuario**: Validación del proceso de registro
2. **Autenticación**: Login y logout de usuarios
3. **Creación de Eventos**: Flujo completo de creación (Admin)
4. **Navegación de Eventos**: Lista y detalle de eventos
5. **Carrito de Compras**: Selección y gestión de tickets
6. **Reserva Temporal**: Proceso de reserva con timer
7. **Proceso de Pago**: Pago con tarjeta y generación de tickets
8. **Confirmación**: Visualización de tickets con QR
9. **Actualizaciones en Tiempo Real**: WebSocket para disponibilidad

## Mejores Prácticas

- Cada prueba es independiente y no depende de otras
- Se utilizan datos únicos para evitar conflictos
- Screenshots automáticos en fallos
- Timeouts configurables por tipo de acción
- Retry automático en CI/CD
- Limpieza automática de datos de prueba
- Manejo seguro de certificados SSL

## Integración Continua

El proyecto está configurado para ejecutarse en pipelines de CI/CD con:

- Retry automático en fallos
- Ejecución en paralelo controlada
- Generación de reportes
- Artifacts de screenshots y videos
- Configuración SSL para entornos de CI

## Troubleshooting

### Problemas Comunes

1. **Errores SSL**: Verificar que `IGNORE_HTTPS_ERRORS=true` en `.env.test`
2. **Timeouts**: Verificar que nginx y los servicios estén ejecutándose
3. **Elementos no encontrados**: Revisar localizadores en Page Objects
4. **WebSocket no conecta**: Verificar configuración de Socket.IO en nginx
5. **Permisos**: Asegurar permisos de escritura en carpetas de reportes

### Verificación del Sistema

```bash
# Verificar que el sistema esté ejecutándose
curl -k https://localhost

# Verificar API
curl -k https://localhost/api/health

# Verificar certificados SSL
openssl s_client -connect localhost:443 -servername localhost
```

### Logs y Debug

- Usar `npm run test:debug` para debugging interactivo
- Revisar screenshots en `test-results/`
- Consultar traces en el reporte HTML
- Verificar logs de consola en el reporte
- Habilitar logs detallados: `DEBUG=pw:api npm test`

## Configuración de Desarrollo

### Nginx

El sistema requiere nginx configurado con:

- Proxy reverso para frontend (/)
- Proxy reverso para API (/api/)
- Proxy WebSocket para Socket.IO (/socket.io/)
- Certificados SSL configurados
- Redirección HTTP a HTTPS

### Docker

Si usas Docker, asegúrate de que nginx esté ejecutándose:

```bash
# Iniciar el sistema completo
docker-compose up -d

# Verificar que nginx esté ejecutándose
docker-compose ps nginx
```

## Contribución

1. Seguir el patrón Page Object Model
2. Agregar screenshots en pasos críticos
3. Documentar nuevos helpers y fixtures
4. Mantener independencia entre pruebas
5. Considerar configuración SSL en nuevas pruebas
6. Actualizar este README con cambios significativos