# Estructura de datos · Lune Nailss Spa

Todo vive en **el mismo Google Sheet** donde pegaste `Code.gs`. Ejecuta `setupLune()` para crear o completar estas 21 pestañas (solo agrega columnas faltantes, nunca borra datos).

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
| `student_panel_url` | URL HTTPS de `student.html` | Enlace en correos de acceso y clases en vivo |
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
| `portfolio_code` | Código aleatorio para el portafolio público compartido por la alumna |
| `graduate_code`, `graduate_visible` | Enlace y consentimiento para publicar el perfil profesional |

## 3. `Courses` (Masterclasses)
`id`, `title`, `subtitle`, `description`, `category`, `level`, `price_usd`, `cover_url`, `instructor_id`, `status` (`draft` \| `published` \| `archived`), `created_at`, `updated_at`, `archived_from`, `kit_json`, `kit_store_url`

## 4. `Modules` (Módulos)
`id`, `course_id`, `title`, `description`, `order_index`, `status`, `archived_from`

## 5. `Stages` (Etapas)
`id`, `course_id`, `module_id`, `title`, `description`, `order_index`, `status`, `archived_from`

## 6. `Sessions` (Proceso de clases / Sesiones)
`id`, `course_id`, `module_id`, `stage_id`, `title`, `description`, `video_provider` (`youtube` \| `drive` \| `custom`), `video_id`, `video_url`, `open_url`, `duration_min`, `material_url`, `order_index`, `is_preview`, `is_final_challenge`, `status`, `archived_from`

> `video_id` para Drive = ID del archivo (se usa para dar/quit permisos por correo). Para YouTube = ID de 11 caracteres.

## 7. `Enrollments` (Inscripciones y pagos manuales)
`id`, `user_id`, `student_email`, `course_id`, `status` (`pending` \| `active` \| `completed` \| `cancelled`), `payment_method` (`zelle` \| `cashapp` \| `venmo` \| `manual`), `payment_ref`, `enrolled_at`, `completed_at`, `cancelled_at`, `cohort_id`

## 8. `Consents` (consentimientos)
`id`, `user_id`, `student_name`, `student_email`, `type`, `version`, `accepted`, `created_at`

## 9. `Progress` (Avance por sesión)
`id`, `user_id`, `course_id`, `session_id`, `completed`, `completed_at`

Al llegar al 100% la inscripción pasa a `completed` automáticamente.

## 10. `Certificates`
`id`, `certificate_code` (`LUNE-AAAA-XXXXX`), `user_id`, `course_id`, `status` (`valid` \| `revoked`), `issued_at`, `issued_by` (id de la instructora), `progress_percent`, `email_status`

## 11. `AccountRequests` (solicitudes de cuenta)
`id`, `user_id`, `student_name`, `student_email`, `type` (`name_change` \| `account_deletion`), `requested_value`, `reason`, `status` (`pending` \| `approved` \| `rejected`), `admin_note`, `created_at`, `resolved_at`, `resolved_by`

Las alumnas envían solicitudes desde su panel. Administración puede aprobarlas o rechazarlas; un cambio de nombre aprobado actualiza `Users.name`, y una eliminación aprobada bloquea la cuenta y revoca sus sesiones.

## 12. `Announcements` (avisos y clases en vivo)
`id`, `title`, `type` (`aviso` \| `live`), `summary`, `body`, `event_at`, `duration_min`, `meeting_url`, `course_id`, `status` (`draft` \| `published`), `created_at`, `updated_at`, `created_by`, `cohort_id`, `materials_url`

La portada solo recibe avisos publicados y nunca recibe `meeting_url`. El endpoint de alumna entrega enlaces de sesiones en vivo únicamente a cuentas con una inscripción `active` o `completed` en la masterclass asociada; si la sesión es general, requiere al menos una inscripción activa o completada. Los enlaces de Drive se rechazan.

## 13. `Messages` (comunidad de masterclass)
`id`, `course_id`, `sender_id`, `sender_name`, `sender_role`, `body`, `created_at`, `deleted_at`, `deleted_by`, `cohort_id`

Cada masterclass tiene una conversación grupal. Solo pueden leer o escribir alumnas con inscripción `active` o `completed`, la instructora asignada y administración. El panel trae los 80 mensajes recientes y consulta novedades cada 10 segundos mientras la sesión está activa. La moderación oculta un mensaje en la conversación y guarda quién lo retiró y cuándo.

## 14. `StudentNotes` (notas y checklist sincronizados)
`id`, `user_id`, `course_id`, `session_id`, `notes`, `checklist_json`, `updated_at`

Una fila por alumna y sesión. El panel sincroniza notas y checklist con su cuenta; conserva también una copia local para uso sin conexión y migra las notas anteriores del navegador al abrir cada clase.

## 15. `PracticeSubmissions` (prácticas con foto y revisión)
`id`, `user_id`, `student_name`, `student_email`, `course_id`, `session_id`, `note`, `photo_file_id`, `status`, `feedback`, `submitted_at`, `reviewed_at`, `reviewed_by`, `updated_at`, `portfolio_visible`, `portfolio_title`, `portfolio_description`, `annotation_json`

Estados: `submitted`, `needs_revision`, `approved`. La foto se guarda en la carpeta privada `Lune Nailss Spa/Entregas`; el navegador no recibe enlaces públicos de Drive. Solo la alumna dueña y administración o la instructora de esa masterclass pueden ver la foto.
Las correcciones marcadas sobre la foto se guardan en `annotation_json`. Si una sesión está marcada como `is_final_challenge`, su práctica aprobada es requisito adicional para emitir el certificado.

## 16. `Cohorts` (cohortes)
`id`, `course_id`, `name`, `starts_at`, `ends_at`, `status`, `created_at`, `created_by`

Permite organizar una masterclass por grupo y fechas. Cada inscripción se puede asociar a una cohorte; el chat de cohorte queda separado del grupo general.

## 17. `SkillRubrics` (rúbricas de habilidades)
`id`, `course_id`, `name`, `criteria_json`, `active`, `created_at`, `updated_at`

Guarda criterios de evaluación del curso. `setupLune()` y el panel agregan una rúbrica inicial cuando un curso activo no tiene una.

## 18. `SkillAssessments` (evaluaciones)
`id`, `submission_id`, `user_id`, `course_id`, `session_id`, `rubric_id`, `scores_json`, `score_percent`, `feedback`, `evaluated_by`, `evaluated_at`

Registra el resultado por criterio y alimenta el pasaporte de habilidades de la alumna.

## 19. `Notifications` (notificaciones)
`id`, `user_id`, `type`, `title`, `body`, `target_url`, `is_read`, `email_status`, `created_at`, `event_id`

Centraliza avisos sobre pagos, prácticas, anuncios y cambios de cuenta. El correo se intenta enviar cuando hay una dirección válida configurada.

## 20. `AuditLog` (actividad administrativa)
`id`, `actor_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `summary`, `created_at`

Conserva el historial de acciones de operación para facilitar seguimiento.

## 21. `LiveAttendance` (asistencia a clases en vivo)
`id`, `event_id`, `user_id`, `course_id`, `cohort_id`, `attended_at`, `source`

Cada alumna puede confirmar asistencia desde 15 minutos antes hasta 45 minutos después del cierre de la clase. Se guarda una sola confirmación por persona y sesión.

Los campos opcionales nuevos `Users.graduate_code` y `Users.graduate_visible` controlan el perfil público de egresada. `Courses.kit_json` y `Courses.kit_store_url` guardan los requisitos y recursos recomendados para una masterclass.
## Pestañas legacy (solo para migración)
`Students`, `Lessons` y `Enrollments` antiguos se leen en `setupLune()` y se migran a `Users`, `Modules`, `Stages`, `Sessions` y el nuevo `Enrollments`. No los borres hasta confirmar que todo migró bien (Ver → Registros muestra el conteo).

## Carpetas en Google Drive

```
Lune Nailss Spa/
 ├── Videos/       (archivos de video; subclarpeta recomendada por masterclass)
 ├── Materiales/   (PDFs, plantillas, guías)
 ├── Entregas/     (fotos privadas de prácticas)
 └── Imagenes/     (portadas)
```
