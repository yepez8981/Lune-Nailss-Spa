# Lune Nailss Spa · Plataforma de Masterclasses

Plataforma de manicure y pedicure hecha **solo con Google Sheets (tu "Excel") + Google Drive + Google Apps Script** para el backend, y **HTML/CSS externo** para el frontend (igual que tus proyectos `nexogsm` y `spa`).

## Archivos

| Archivo | Dónde va | Qué hace |
| --- | --- | --- |
| `apps-script/Code.gs` | Dentro de **tu Google Sheet ya existente** → Extensiones → Apps Script | Base de datos, usuarios, roles, masterclasses, pagos, certificados, subida de video a Drive y API JSON |
| `apps-script/index.html` | GitHub / hosting externo | Sitio público: masterclasses publicadas, programa y pago manual |
| `apps-script/student.html` | GitHub / hosting externo | Panel de alumna: ruta lunar por módulos, clases por módulo/etapa/sesión en acordeón, notas y checklist por clase, racha/logros, progreso y certificados |
| `apps-script/admin.html` | GitHub / hosting externo | Panel de admin / instructora: cursos, contenido, usuarios, pagos, certificados, config |
| `apps-script/styles.css` | GitHub / hosting externo (junto a los HTML) | Diseño premium luna / nude / dorado |
| `database-structure.md` | Documentación | Tablas y columnas del Sheet |

> Importante: el frontend **no usa** `google.script.run`, `include('styles')` ni `<?!= baseUrl ?>`. Se conecta por `fetch` POST a la URL `/exec` de la Web App usando la variable `API_URL` al inicio de cada HTML.

### Experiencia de la alumna
- **Ruta lunar:** cada módulo se ilumina (☾ → ◐ → ☼) según su avance; al pulsar una luna se abre ese módulo.
- **Acordeón:** se abre solo el módulo en curso, para no abrumar con todo el programa a la vez.
- **Notas y checklist por clase:** se guardan automáticamente en el navegador (`localStorage`) de ese dispositivo; no ocupan espacio en el Sheet.
- **Racha, logros y confeti:** calculados a partir de las fechas de `Progress`; celebran al completar una masterclass.
- **Modo noche suave:** el botón ☾/☼ de la barra superior comparte preferencia entre `index.html`, `student.html` y `admin.html`.

## Instalación (sin crear otro Excel)

1. Abre **tu Google Sheet ya creado**.
2. **Extensiones → Apps Script**, borra todo y pega `apps-script/Code.gs`. Guarda.
3. Selecciona la función `setupLune()` y pulsa **Ejecutar**. Autoriza permisos.
   - Usa **ese mismo Sheet** (`SpreadsheetApp.getActiveSpreadsheet()`); **no crea otro archivo**.
   - Crea/actualiza las 9 pestañas sin borrar datos existentes.
   - Migra automáticamente datos de una versión anterior (`Students`, `Lessons`, `Enrollments`).
   - Crea las carpetas en Drive `Lune Nailss Spa / Videos / Materiales / Imagenes`.
   - Privatiza los videos de Drive ya registrados y sincroniza a las alumnas activas.
   - Crea la cuenta `admin` a partir de las **Propiedades del script** (no hay contraseñas escritas en el código).
4. Antes de ejecutar `setupLune()`, abre **Configuración del proyecto → Propiedades del script** y agrega:
   - `INITIAL_ADMIN_EMAIL` = tu correo de administración
   - `INITIAL_ADMIN_NAME` = tu nombre
   - `INITIAL_ADMIN_PASSWORD` = contraseña de al menos 12 caracteres

   Al crearse la cuenta, `setupLune()` **borra esas tres propiedades** y no imprime la contraseña en Registros. Después usa **Ver → Registros** para comprobar el Sheet, las carpetas de Drive y los videos privatizados.
5. **Implementar → Nueva implementación → Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Copia la URL que termina en `/exec` y pégala en `API_URL` de `index.html`, `student.html` y `admin.html`:
   ```js
   var API_URL = 'https://script.google.com/macros/s/TU_ID/exec';
   ```
7. Sube los 4 archivos externos (`index.html`, `student.html`, `admin.html`, `styles.css`) a GitHub Pages / Netlify / Vercel / tu hosting.

### Cuentas y seguridad

- **No hay credenciales fijas en el código ni en la documentación.** La primera cuenta `admin` se define con las Propiedades del script indicadas arriba; las cuentas `instructor` y `student` se crean desde el panel de administración.
- Las alumnas también pueden registrarse solas en `student.html` (contraseña mínima de 8 caracteres).
- Contraseñas con **PBKDF2-HMAC-SHA256 (12 000 iteraciones) + sal por usuario**; los hashes antiguos SHA-256 se migran al iniciar sesión.
- Sesiones con **token HMAC-SHA256 firmado**, expiración de 7 días y `session_version`: cambiar la contraseña, el rol o cerrar sesión revoca los tokens anteriores.
- **Límite de intentos de ingreso** (8 fallos por correo en 15 min) y `TOKEN_SECRET` generado automáticamente en Propiedades del script.
- El panel público **no muestra el acceso de admin** (`Iniciar sesión → Soy estudiante / Soy profesora`); `admin.html` sigue disponible por URL directa y protegido por roles en el backend.
- Los certificados escapan todo el texto antes de renderizar HTML.

## Roles

- **`admin`**: gestiona usuarios y roles (`admin`, `instructor`, `student`), todas las masterclasses, pagos, certificados y `Config`.
- **`instructor`**: gestiona únicamente sus masterclasses, sus sesiones, sus alumnas, inscripciones y certificados. No puede cambiar roles ni la configuración global.
- **`student`**: ve solo las masterclasses con inscripción `active` o `completed`, marca sesiones completadas y consulta/imprime su certificado.

## Estructura de una masterclass

```
Course (Masterclass)
 └── Modules (Módulos)
      └── Stages (Etapas)
           └── Sessions (Sesiones = proceso de clases, con video, duración y material)
                └── Progress (avance por alumna)
 └── Enrollments (inscripción + pago manual)
 └── Certificates (código único verificable)
```

## Pagos manuales (EE. UU.)

`Config → payment_instructions` contiene el texto que ve la alumna en el sitio (Zelle / CashApp / Venmo + WhatsApp/Instagram). La instructora confirma el pago en **Panel → 4. Inscripciones y pagos** con estado `active`; en ese momento se activa el acceso. Más adelante se puede conectar una pasarela sin cambiar el esquema de `Enrollments`.

## Certificados

- Se emiten desde **Panel → 5. Certificados** (o se pueden exigir al 100% de progreso; el mínimo se configura en `Config → certificate_min_progress`).
- Cada certificado tiene código único `LUNE-AAAA-XXXXX` y URL verificable/imprimible:
  `https://script.google.com/macros/s/TU_ID/exec?page=certificate&code=LUNE-...`
- Incluye nombre de la alumna, masterclass, categoría, horas, instructora, fecha y sello Lune (diseño luna/dorado, listo para imprimir o guardar PDF).
- Se puede revocar; al revocarlo la URL deja de ser válida.

## Videos: Drive vs YouTube (ver sección detallada abajo)

Resumen: **YouTube "No listado"** no aparece en el canal ni en búsquedas, se embebe bien, **pero cualquier persona con el enlace puede verlo**. **Drive "Privado por correo"** sí restringe de verdad a las alumnas invitadas (se sincroniza al activar la inscripción), **pero no se puede embeber en iframe** y abre en pestaña nueva con su cuenta de Google. El drag & drop con código funciona para archivos **≤ 20 MB**; para masterclasses completas sube manualmente a Drive o YouTube Studio y pega el enlace/ID en la sesión.

> Por seguridad, `drive_video_sharing` está **fijado en `private`** y `adminSaveConfig` rechaza cualquier otro valor. Al ejecutar `setupLune()`, `secureExistingDriveVideos_()` cambia los videos de Drive registrados a **Privado** y agrega como lectoras a las alumnas con inscripción activa. Si subiste videos manualmente a Drive con "Cualquiera con el enlace", cambia ese permiso en Drive (o ejecuta `setupLune()` de nuevo para privatizar los que estén en la pestaña `Sessions`).

## Notas de despliegue

- Después de cambiar `Code.gs`, haz **Implementar → Administrar implementaciones → Editar → Nueva versión**; la URL `/exec` se mantiene igual.
- Si cambias `API_URL`, recarga el navegador (el token se guarda en `localStorage`).
- `setupLune()` es idempotente: puedes volver a ejecutarlo sin duplicar tablas ni datos.
