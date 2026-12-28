# Estructura de datos · Lune Nailss Spa

Todo vive en **el mismo Google Sheet** donde pegaste `Code.gs`. Ejecuta `setupLune()` para crear o completar estas 9 pestañas (solo agrega columnas faltantes, nunca borra datos).

## 1. `Config`
| key | value | Uso |
| --- | --- | --- |
| `brand_name` | Lune Nailss Spa | Nombre en sitio y certificados |
| `tagline` | Masterclasses de manicure & pedicure | Pie de página |
| `contact_email` | tu-correo@ejemplo.com | Contacto |
| `instagram` | @lune_nailssspa | Contacto |
| `whatsapp` | +1 000 000 0000 | Link `wa.me` |
| `currency` | USD | Precios |
| `payment_instructions` | Texto Zelle / CashApp / Venmo | Bloque de pago en `index.html` |
| `certificate_min_progress` | 100 | % mínimo para emitir certificado |
| `video_provider_default` | `youtube` \| `drive` | Proveedor por defecto |
| `drive_video_sharing` | `private` (fijo) | Los videos de Drive son privados por correo; `setupLune()` privatiza los existentes y la API rechaza otro valor |
| `drive_videos_folder_id` | ID automático | Carpeta de videos |
| `allowed_embed_domain` | (opcional) | Reservado |

## 2. `Users` (usuarios y roles)
| Columna | Descripción |
| --- | --- |
| `id` | `u_xxxxxxxx` |
| `name` | Nombre completo (va en el certificado) |
| `email` | Único, en minúsculas |
| `password_hash` | `pbkdf2$12000$<hash>` (PBKDF2-HMAC-SHA256; los hashes SHA-256 viejos se migran al iniciar sesión) |
| `salt` | UUID sin guiones por usuario |
| `role` | `admin` \| `instructor` \| `student` |
| `status` | `active` \| `blocked` |
| `session_version` | Contador que invalida tokens al cambiar contraseña, rol o cerrar sesión |
| `created_at`, `updated_at` | Fechas |

## 3. `Courses` (Masterclasses)
`id`, `title`, `subtitle`, `description`, `category`, `level`, `price_usd`, `cover_url`, `instructor_id`, `status` (`draft` \| `published` \| `archived`), `created_at`, `updated_at`

## 4. `Modules` (Módulos)
`id`, `course_id`, `title`, `description`, `order_index`

## 5. `Stages` (Etapas)
`id`, `course_id`, `module_id`, `title`, `description`, `order_index`

## 6. `Sessions` (Proceso de clases / Sesiones)
`id`, `course_id`, `module_id`, `stage_id`, `title`, `description`, `video_provider` (`youtube` \| `drive` \| `custom`), `video_id`, `video_url`, `open_url`, `duration_min`, `material_url`, `order_index`, `is_preview`

> `video_id` para Drive = ID del archivo (se usa para dar/quit permisos por correo). Para YouTube = ID de 11 caracteres.

## 7. `Enrollments` (Inscripciones y pagos manuales)
`id`, `user_id`, `student_email`, `course_id`, `status` (`pending` \| `active` \| `completed` \| `cancelled`), `payment_method` (`zelle` \| `cashapp` \| `venmo` \| `manual`), `payment_ref`, `enrolled_at`, `completed_at`, `cancelled_at`

## 8. `Progress` (Avance por sesión)
`id`, `user_id`, `course_id`, `session_id`, `completed`, `completed_at`

Al llegar al 100% la inscripción pasa a `completed` automáticamente.

## 9. `Certificates`
`id`, `certificate_code` (`LUNE-AAAA-XXXXX`), `user_id`, `course_id`, `status` (`valid` \| `revoked`), `issued_at`, `issued_by` (id de la instructora), `progress_percent`

## Pestañas legacy (solo para migración)
`Students`, `Lessons` y `Enrollments` antiguos se leen en `setupLune()` y se migran a `Users`, `Modules`, `Stages`, `Sessions` y el nuevo `Enrollments`. No los borres hasta confirmar que todo migró bien (Ver → Registros muestra el conteo).

## Carpetas en Google Drive

```
Lune Nailss Spa/
 ├── Videos/       (archivos de video; subclarpeta recomendada por masterclass)
 ├── Materiales/   (PDFs, plantillas, guías)
 └── Imagenes/     (portadas)
```
