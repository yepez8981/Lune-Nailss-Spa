# Lune Nailss Spa · Plataforma de Masterclasses

Plataforma de manicure y pedicure hecha **solo con Google Sheets (tu "Excel") + Google Drive + Google Apps Script** para el backend, y **HTML/CSS externo** para el frontend (igual que tus proyectos `nexogsm` y `spa`).

## Archivos

| Archivo | Dónde va | Qué hace |
| --- | --- | --- |
| `apps-script/Code.gs` | Dentro de **tu Google Sheet ya existente** → Extensiones → Apps Script | Base de datos, usuarios, roles, masterclasses, pagos, certificados, solicitudes de cuenta, agenda en vivo, comunidad y API JSON |
| `apps-script/index.html` | GitHub / hosting externo | Sitio público: masterclasses publicadas, programa y pago manual |
| `apps-script/student.html` | GitHub / hosting externo | Panel de alumna: ruta lunar por módulos, clases por módulo/etapa/sesión en acordeón, notas y checklist por clase, comunidad, racha/logros, progreso y certificados |
| `apps-script/admin.html` | GitHub / hosting externo | Panel de admin / instructora: cursos, contenido, usuarios, pagos, certificados, clases en vivo, avisos y comunidad, config |
| `apps-script/styles.css` | GitHub / hosting externo (junto a los HTML) | Diseño premium luna / nude / dorado |
| `database-structure.md` | Documentación | Tablas y columnas del Sheet |

> Importante: el frontend **no usa** `google.script.run`, `include('styles')` ni `<?!= baseUrl ?>`. Se conecta por `fetch` POST a la URL `/exec` de la Web App usando la variable `API_URL` al inicio de cada HTML.

### Experiencia de la alumna
- **Ruta lunar:** cada módulo se ilumina (☾ → ◐ → ☼) según su avance; al pulsar una luna se abre ese módulo.
- **Acordeón:** se abre solo el módulo en curso, para no abrumar con todo el programa a la vez.
- **Notas y checklist por clase:** se sincronizan con la cuenta en el Sheet y conservan una copia local para trabajar sin conexión.
- **Racha, logros y confeti:** calculados a partir de las fechas de `Progress`; celebran al completar una masterclass.
- **Modo noche suave:** el botón ☾/☼ de la barra superior comparte preferencia entre `index.html`, `student.html` y `admin.html`.

### Clases en vivo y avisos
- En **Panel → 8. En vivo y avisos**, administración e instructoras pueden publicar avisos y sesiones; las instructoras solo pueden asociar sesiones a masterclasses que gestionan.
- La portada muestra publicaciones y detalles de la sesión, pero no recibe el enlace de reunión.
- El panel de alumna recibe el enlace solo si su cuenta tiene inscripción `active` o `completed` para esa masterclass. Las sesiones generales requieren una inscripción activa o completada.
- Los enlaces de Google Drive se rechazan para este módulo.

### Comunidad de masterclass
- Cada curso tiene una conversación grupal visible para sus alumnas con inscripción activa o completada, la instructora asignada y administración.
- La profesora puede responder desde **Panel → 9. Comunidad** o el acceso flotante; la alumna entra desde su pestaña **Comunidad** o desde el botón flotante disponible en todo el panel.
- El chat muestra los 80 mensajes recientes y consulta novedades cada 10 segundos mientras la sesión está activa. Los mensajes admiten texto de hasta 2,000 caracteres.
- El acceso flotante muestra mensajes sin leer; cada persona puede activar las notificaciones del navegador desde el chat.
- Administración e instructoras pueden retirar mensajes; la conversación conserva el registro de moderación y muestra el mensaje como retirado.

### Prácticas y notas sincronizadas
- Las notas y el checklist se sincronizan por alumna y sesión con el Sheet. Se mantiene una copia local para poder seguir trabajando si se pierde la conexión, y las notas locales existentes se pasan al backend al abrir cada clase.
- La alumna puede enviar una foto comprimida y una nota corta sobre su práctica. El archivo se guarda en Drive privado, sin enlace público.
- En **Panel → 10. Prácticas**, administración e instructoras revisan el trabajo, dejan retroalimentación y aprueban o piden correcciones. La alumna ve el estado y el comentario desde su clase.
- La instructora puede marcar detalles sobre la foto y dejar una corrección breve en cada punto; la alumna ve las marcas junto a su entrega.

### Operación profesional
- Cohortes por masterclass con chats separados por grupo.
- Rúbricas de técnica, pasaporte de habilidades y revisión con puntaje por criterio.
- Portafolio público opcional: solo prácticas aprobadas y con consentimiento explícito; se puede retirar cada trabajo.
- Centro de notificaciones, avisos por correo y registro de actividad administrativa.
- El archivado conserva progreso, notas, pagos y evaluaciones; los accesos se cancelan sin borrar historial.
- La instructora puede señalar una sesión como reto final; aprobar esa práctica será requisito del certificado.
- La alumna compara sus primeras prácticas aprobadas con las recientes y recibe prioridad para corregir entregas o completar el reto final.
- La academia se puede instalar en teléfonos y computadoras como aplicación web; conserva el panel básico cuando hay problemas de conexión.
- Cada masterclass puede incluir su lista de materiales y un enlace opcional para conseguirlos.
- Las cohortes incluyen cantidad de alumnas, avance medio, tasa de finalización y prácticas pendientes.
- Las sesiones en vivo admiten grupo específico, material privado, enlace de calendario y confirmación de asistencia desde el panel de alumna.
- Para activar recordatorios automáticos, una administradora ejecuta `installLuneLiveReminderTrigger()` una vez desde Apps Script y autoriza el activador. Revisa cada 15 minutos y avisa cerca de las 24 horas y 1 hora previas.
- La egresada puede publicar un perfil verificable con certificados vigentes y competencias evaluadas. Requiere consentimiento explícito y se puede retirar.
- Al aprobar un pago pendiente se envía un correo de pago aprobado y acceso al curso. Al emitir un certificado se manda el enlace para volver a abrirlo y guardarlo como PDF; administración también puede reenviarlo.
- En **Configuración**, guarda la URL HTTPS de `student.html` en **Enlace público del panel de alumnas** para que los correos de acceso y de clases incluyan el enlace correcto.
- Administración puede retirar una cuenta de alumna. El panel consulta sus cursos y pide confirmación si perderá acceso; la cuenta se cierra, se cancelan inscripciones y se conserva historial de pagos, cursos y certificados. Las cuentas retiradas se ocultan y se pueden consultar con “Mostrar eliminadas”.

## Instalación (sin crear otro Excel)

1. Abre **tu Google Sheet ya creado**.
2. **Extensiones → Apps Script**, borra todo y pega `apps-script/Code.gs`. Guarda.
3. Selecciona la función `setupLune()` y pulsa **Ejecutar**. Autoriza permisos.
   - Usa **ese mismo Sheet** (`SpreadsheetApp.getActiveSpreadsheet()`); **no crea otro archivo**.
   - Crea/actualiza las 21 pestañas sin borrar datos existentes.
   - Migra automáticamente datos de una versión anterior (`Students`, `Lessons`, `Enrollments`).
   - Crea las carpetas en Drive `Lune Nailss Spa / Videos / Materiales / Imagenes / Entregas`; las entregas de prácticas quedan privadas.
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
7. Sube los HTML, `styles.css`, `app.webmanifest`, `service-worker.js`, `pwa-register.js` y la carpeta `icons/` a GitHub Pages / Netlify / Vercel / tu hosting. Mantén todos juntos en la misma carpeta para habilitar la instalación en dispositivos.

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
