/* La cuenta inicial se configura mediante Script Properties, nunca con claves dentro del código. */
const MAX_UPLOAD_MB = 20; // límite seguro para drag & drop directo a Apps Script

const SCHEMA = {
  'Config':       ['key', 'value'],
  'Users':        ['id', 'name', 'email', 'password_hash', 'salt', 'role', 'status', 'session_version', 'created_at', 'updated_at', 'portfolio_code'],
  'Courses':      ['id', 'title', 'subtitle', 'description', 'category', 'level', 'price_usd', 'cover_url', 'instructor_id', 'status', 'created_at', 'updated_at', 'archived_from'],
  'Modules':      ['id', 'course_id', 'title', 'description', 'order_index', 'status', 'archived_from'],
  'Stages':       ['id', 'course_id', 'module_id', 'title', 'description', 'order_index', 'status', 'archived_from'],
  'Sessions':     ['id', 'course_id', 'module_id', 'stage_id', 'title', 'description', 'video_provider', 'video_id', 'video_url', 'open_url', 'duration_min', 'material_url', 'order_index', 'is_preview', 'is_final_challenge', 'status', 'archived_from'],
  'Enrollments':  ['id', 'user_id', 'student_email', 'course_id', 'status', 'payment_method', 'payment_ref', 'enrolled_at', 'completed_at', 'cancelled_at', 'cohort_id'],
  'Consents':     ['id', 'user_id', 'student_name', 'student_email', 'type', 'version', 'accepted', 'created_at'],
  'Progress':     ['id', 'user_id', 'course_id', 'session_id', 'completed', 'completed_at'],
  'Certificates': ['id', 'certificate_code', 'user_id', 'course_id', 'status', 'issued_at', 'issued_by', 'progress_percent'],
  'AccountRequests': ['id', 'user_id', 'student_name', 'student_email', 'type', 'requested_value', 'reason', 'status', 'admin_note', 'created_at', 'resolved_at', 'resolved_by'],
  'Announcements': ['id', 'title', 'type', 'summary', 'body', 'event_at', 'duration_min', 'meeting_url', 'course_id', 'status', 'created_at', 'updated_at', 'created_by'],
  'Messages': ['id', 'course_id', 'sender_id', 'sender_name', 'sender_role', 'body', 'created_at', 'deleted_at', 'deleted_by', 'cohort_id'],
  'StudentNotes': ['id', 'user_id', 'course_id', 'session_id', 'notes', 'checklist_json', 'updated_at'],
  'PracticeSubmissions': ['id', 'user_id', 'student_name', 'student_email', 'course_id', 'session_id', 'note', 'photo_file_id', 'status', 'feedback', 'submitted_at', 'reviewed_at', 'reviewed_by', 'updated_at', 'portfolio_visible', 'portfolio_title', 'portfolio_description', 'annotation_json'],
  'Cohorts': ['id', 'course_id', 'name', 'starts_at', 'ends_at', 'status', 'created_at', 'created_by'],
  'SkillRubrics': ['id', 'course_id', 'name', 'criteria_json', 'active', 'created_at', 'updated_at'],
  'SkillAssessments': ['id', 'submission_id', 'user_id', 'course_id', 'session_id', 'rubric_id', 'scores_json', 'score_percent', 'feedback', 'evaluated_by', 'evaluated_at'],
  'Notifications': ['id', 'user_id', 'type', 'title', 'body', 'target_url', 'is_read', 'email_status', 'created_at'],
  'AuditLog': ['id', 'actor_id', 'actor_role', 'action', 'entity_type', 'entity_id', 'summary', 'created_at']
};

/* ============================== Web App ============================== */

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var page = String(p.page || '');
  var code = String(p.code || '');

  if (page === 'portfolio') return portfolioHtml_(code);
  if (page === 'certificate' || (code && page !== 'ping')) {
    return certificateHtml_(code);
  }
  if (String(p.action || '') === 'ping') {
    return json_({ ok: true, message: 'Lune Nailss Spa API activa' });
  }
  return json_({
    ok: true,
    service: 'Lune Nailss Spa API',
    hint: 'Usa el frontend externo (index.html / student.html / admin.html) o llama por POST.'
  });
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) body = JSON.parse(e.postData.contents);
    var action = String(body.action || '');
    var payload = body.payload || {};
    var token = body.token || null;
    return json_(route_(action, payload, token));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function route_(action, payload, token) {
  switch (action) {
    /* --- Público --- */
    case 'ping': return { ok: true };
    case 'getPublicConfig': return getPublicConfig();
    case 'getPublishedCourses': return getPublishedCourses();
    case 'getPublishedCourseDetail': return getPublishedCourseDetail(payload.courseId);
    case 'getPublicAnnouncements': return getPublicAnnouncements();
    case 'registerStudent': return registerStudent(payload);
    case 'loginUser': return loginUser(payload);
    case 'logoutUser': return logoutUser(token);
    case 'loginStudent': return loginStudent(payload);   // compatibilidad
    case 'adminLogin': return adminLogin(payload);       // compatibilidad
    case 'getCertificateByCode': return getCertificateByCode(payload.code);

    /* --- Estudiante --- */
    case 'requestPasswordReset': return requestPasswordReset(payload);
    case 'resetPassword': return resetPassword(payload);
    case 'getStudentDashboard': return getStudentDashboard(token);
    case 'saveStudentNotes': return saveStudentNotes(token, payload);
    case 'submitPractice': return submitPractice(token, payload);
    case 'getPracticePhoto': return getPracticePhoto(token, payload);
    case 'getStudentLiveSessions': return getStudentLiveSessions(token);
    case 'getCourseChat': return getCourseChat(token, payload);
    case 'sendCourseChatMessage': return sendCourseChatMessage(token, payload);
    case 'markSessionComplete': return markSessionComplete(token, payload);
    case 'setSessionProgress': return setSessionProgress(token, payload);

    /* --- Admin / Instructor --- */
    case 'adminGetDashboard': return adminGetDashboard(token);
    case 'adminSaveConfig': return adminSaveConfig(token, payload);
    case 'adminChangeOwnPassword': return adminChangeOwnPassword(token, payload);
    case 'adminSaveUser': return adminSaveUser(token, payload);
    case 'adminUpsertStudent': return adminUpsertStudent(token, payload); // compatibilidad
    case 'adminSaveCourse': return adminSaveCourse(token, payload);
    case 'adminDeleteCourse': return adminDeleteCourse(token, payload.courseId);
    case 'adminSaveModule': return adminSaveModule(token, payload);
    case 'adminDeleteModule': return adminDeleteModule(token, payload.moduleId);
    case 'adminSaveStage': return adminSaveStage(token, payload);
    case 'adminDeleteStage': return adminDeleteStage(token, payload.stageId);
    case 'adminSaveSession': return adminSaveSession(token, payload);
    case 'adminDeleteSession': return adminDeleteSession(token, payload.sessionId);
    case 'adminSaveLesson': return adminSaveSession(token, payload);      // compatibilidad
    case 'adminDeleteLesson': return adminDeleteSession(token, payload.lessonId);
    case 'adminUploadVideoToDrive': return adminUploadVideoToDrive(token, payload);
    case 'adminSaveEnrollment': return adminSaveEnrollment(token, payload);
    case 'adminDeleteEnrollment': return adminDeleteEnrollment(token, payload.enrollmentId);
    case 'adminMarkPayment': return adminSaveEnrollment(token, payload);
    case 'adminIssueCertificate': return adminIssueCertificate(token, payload);
    case 'adminRevokeCertificate': return adminRevokeCertificate(token, payload.certificateId);
    case 'adminSyncDriveAccess': return adminSyncDriveAccess(token, payload.courseId);
    case 'adminSaveAnnouncement': return adminSaveAnnouncement(token, payload);
    case 'adminDeleteAnnouncement': return adminDeleteAnnouncement(token, payload);
    case 'adminDeleteChatMessage': return adminDeleteChatMessage(token, payload);
    case 'adminReviewPractice': return adminReviewPractice(token, payload);
    case 'adminSaveCohort': return adminSaveCohort(token, payload);
    case 'adminArchiveCohort': return adminArchiveCohort(token, payload);
    case 'adminSaveSkillRubric': return adminSaveSkillRubric(token, payload);
    case 'studentSetPortfolioVisibility': return studentSetPortfolioVisibility(token, payload);
    case 'getPublicPortfolio': return getPublicPortfolio(payload);
    case 'getNotifications': return getNotifications(token);
    case 'markNotificationsRead': return markNotificationsRead(token, payload);

        case 'adminSendPaymentFollowup': return adminSendPaymentFollowup(token, payload);
        case 'publicSubmitPaymentProof': return publicSubmitPaymentProof(payload, token);
        case 'studentSubmitPaymentProof': return studentSubmitPaymentProof(token, payload);
        case 'requestNameChange': return requestNameChange(token, payload);
        case 'requestAccountDeletion': return requestAccountDeletion(token, payload);
        case 'adminResolveAccountRequest': return adminResolveAccountRequest(token, payload);
    default: throw new Error('Acción no válida: ' + action);
  }
}

/* ============================== Setup / Migración ============================== */

function getSpreadsheet_() {
  // Script ligado al Sheet: usa SIEMPRE ese mismo Sheet.
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}

  // Script independiente: usa ID guardado.
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (e2) {}
  }
  throw new Error('Abre tu Google Sheet > Extensiones > Apps Script, pega este código y ejecuta setupLune().');
}

function ss_() { return getSpreadsheet_(); }

function ensureSheet_(name, headers) {
  var sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F3EDE7');
    sh.setFrozenRows(1);
    return sh;
  }
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var existing = sh.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });

  var hasAnyHeader = existing.some(function (h) { return h !== ''; });
  if (!hasAnyHeader) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F3EDE7');
    sh.setFrozenRows(1);
    return sh;
  }

  var missing = headers.filter(function (h) { return existing.indexOf(h) === -1; });
  if (missing.length) {
    sh.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
    sh.getRange(1, existing.length + 1, 1, missing.length).setFontWeight('bold').setBackground('#F3EDE7');
  }
  return sh;
}

/**
 * EJECUTAR UNA SOLA VEZ (o de nuevo sin miedo: es idempotente).
 * - Usa el Sheet activo, NO crea otro.
 * - Agrega columnas faltantes a pestañas antiguas sin borrar datos.
 * - Migra Students/Lessons/Enrollments viejos a Users/Modules/Stages/Sessions.
 * - Siembra admin + instructor si no existen.
 * - Crea carpetas en Drive.
 */
function setupLune() {
  var ss = getSpreadsheet_();
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', ss.getId());

  Object.keys(SCHEMA).forEach(function (name) { ensureSheet_(name, SCHEMA[name]); });

  // Carpetas Drive
  var rootFolder   = getOrCreateFolder_('Lune Nailss Spa');
  var videosFolder = getOrCreateFolder_('Videos', rootFolder);
  var matsFolder   = getOrCreateFolder_('Materiales', rootFolder);
  var imgsFolder   = getOrCreateFolder_('Imagenes', rootFolder);
  var practiceFolder = getOrCreateFolder_('Entregas', rootFolder);
  props.setProperty('DRIVE_ROOT_FOLDER_ID', rootFolder.getId());
  props.setProperty('DRIVE_VIDEOS_FOLDER_ID', videosFolder.getId());
  props.setProperty('DRIVE_PRACTICE_FOLDER_ID', practiceFolder.getId());

  // Config (solo agrega claves faltantes; NO sobrescribe contractación editada)
  var defaults = [
    ['brand_name', 'Lune Nailss Spa'],
    ['tagline', 'Masterclasses de manicure & pedicure'],
    ['contact_email', 'tu-correo@ejemplo.com'],
    ['instagram', '@lune_nailssspa'],
    ['whatsapp', '+1 000 000 0000'],
    ['currency', 'USD'],
    ['payment_instructions', 'Pago manual (EE. UU.):\n• Zelle: tu-correo@ejemplo.com\n• CashApp: $tuusuario\n• Venmo: @tuusuario\n\nEnvía tu comprobante por WhatsApp o Instagram con tu nombre y la masterclass deseada. Tu acceso se activa al confirmar el pago.'],
    ['certificate_min_progress', '100'],
    ['video_provider_default', 'youtube'],
    ['drive_video_sharing', 'private'],
    ['drive_videos_folder_id', videosFolder.getId()],
    ['allowed_embed_domain', '']
  ];
  var cfg = getConfigMap_();
  defaults.forEach(function (kv) {
    if (!cfg[kv[0]]) ss.getSheetByName('Config').appendRow(kv);
  });
  // La configuración heredada 'link' exponía los videos: se fuerza el modo privado.
  var configSheet = ss.getSheetByName('Config');
  var configValues = configSheet.getDataRange().getValues();
  for (var ci = 1; ci < configValues.length; ci++) { if (String(configValues[ci][0]) === 'drive_video_sharing') configSheet.getRange(ci + 1, 2).setValue('private'); }

  // Bootstrap seguro: define INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_NAME e INITIAL_ADMIN_PASSWORD
  // en Configuración del proyecto > Propiedades del script antes de ejecutar setupLune().
  var admin = rows_('Users').find(function (u) { return String(u.role) === 'admin'; }) || null;
  if (!admin) {
    var bootEmail = normalizeEmail_(props.getProperty('INITIAL_ADMIN_EMAIL'));
    var bootName = String(props.getProperty('INITIAL_ADMIN_NAME') || 'Administración Lune').trim();
    var bootPassword = String(props.getProperty('INITIAL_ADMIN_PASSWORD') || '');
    if (!bootEmail || bootPassword.length < 12) {
      throw new Error('Falta crear la cuenta inicial. Configura INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_NAME e INITIAL_ADMIN_PASSWORD (mínimo 12 caracteres) en Propiedades del script y vuelve a ejecutar setupLune().');
    }
    admin = seedUser_(bootEmail, bootName, 'admin', bootPassword, []);
    props.deleteProperty('INITIAL_ADMIN_PASSWORD');
    props.deleteProperty('INITIAL_ADMIN_EMAIL');
    props.deleteProperty('INITIAL_ADMIN_NAME');
  }

  // Migración de datos anteriores (si los hay)
  var migrated = migrateLegacy_(admin);

  // Si no hay cursos ni migración, dejamos 1 ejemplo completo Course->Module->Stage->Session
  if (rows_('Courses').length === 0) {
    seedDemoCourse_(admin);
  }
  var securedDriveFiles = secureExistingDriveVideos_();

  Logger.log('====================================================');
  Logger.log('SETUP COMPLETADO - LUNE NAILSS SPA');
  Logger.log('====================================================');
  Logger.log('Hoja usada (MISMA): ' + ss.getUrl());
  Logger.log('ID: ' + ss.getId());
  Logger.log('Carpeta raíz Drive: https://drive.google.com/drive/folders/' + rootFolder.getId());
  Logger.log('Carpeta Videos: https://drive.google.com/drive/folders/' + videosFolder.getId());
  Logger.log('Carpeta Materiales: https://drive.google.com/drive/folders/' + matsFolder.getId());
  Logger.log('Carpeta Entregas (privada): https://drive.google.com/drive/folders/' + practiceFolder.getId());
  if (migrated.courses || migrated.students || migrated.enrollments) {
    Logger.log('Migración: cursos=' + migrated.courses + ', alumnas=' + migrated.students + ', accesos=' + migrated.enrollments);
  }
  Logger.log('SIGUIENTE: Implementar > Nueva implementación > Aplicación web y pegar la URL /exec en API_URL.');
  Logger.log('====================================================');

  return {
    ok: true,
    spreadsheetUrl: ss.getUrl(),
    spreadsheetId: ss.getId(),
    driveVideosUrl: 'https://drive.google.com/drive/folders/' + videosFolder.getId(),
    securedDriveFiles: securedDriveFiles,
    migrated: migrated
  };
}

function seedUser_(email, name, role, password, createdAccounts) {
  email = normalizeEmail_(email);
  var existing = rows_('Users').find(function (u) { return normalizeEmail_(u.email) === email; });
  if (existing) return existing;
  var salt = makeSalt_();
  var user = {
    id: newId_('u'),
    name: name,
    email: email,
    password_hash: hashPassword_(password, salt),
    salt: salt,
    role: role,
    status: 'active',
    session_version: 0,
    created_at: nowIso_(),
    updated_at: nowIso_()
  };
  appendRow_('Users', user);
  return user;
}

function migrateLegacy_(adminUser) {
  var count = { students: 0, courses: 0, sessions: 0, enrollments: 0 };

  // 1) Students -> Users
  var legacyStudents = safeRows_('Students');
  legacyStudents.forEach(function (s) {
    var email = normalizeEmail_(s.email);
    if (!email) return;
    var exists = rows_('Users').find(function (u) { return normalizeEmail_(u.email) === email; });
    if (!exists) {
      var salt = makeSalt_();
      appendRow_('Users', {
        id: newId_('u'),
        name: s.name || email,
        email: email,
        password_hash: String(s.password || ''), // legacy SHA-256 sin salt; verifyPassword_ lo acepta
        salt: '',
        role: 'student',
        status: String(s.status || 'active').toLowerCase() === 'blocked' ? 'blocked' : 'active',
        created_at: s.created_at || nowIso_(),
        updated_at: nowIso_()
      });
      count.students++;
    }
  });

  // 2) Courses + Lessons -> Courses/Modules/Stages/Sessions
  var legacyCourses = safeRows_('Courses');
  var legacyLessons = safeRows_('Lessons');
  legacyCourses.forEach(function (c) {
    var exists = rows_('Courses').find(function (x) { return String(x.id) === String(c.id); });
    if (!exists) {
      var title = String(c.title || 'Masterclass');
      appendRow_('Courses', {
        id: c.id || newId_('c'),
        title: title,
        subtitle: '',
        description: c.description || '',
        category: /pedicure/i.test(title) ? 'Pedicure' : 'Manicure',
        level: c.level || '',
        price_usd: Number(c.price_usd || 0),
        cover_url: c.image_url || '',
        instructor_id: adminUser.id,
        status: String(c.status || 'draft').toLowerCase(),
        created_at: c.created_at || nowIso_(),
        updated_at: nowIso_()
      });
      count.courses++;
    }

    var courseId = String(c.id);
    var module = rows_('Modules').find(function (m) { return String(m.course_id) === courseId; });
    if (!module) {
      module = { id: 'm_' + courseId, course_id: courseId, title: 'Módulo 1 · Fundamentos', description: '', order_index: 1 };
      appendRow_('Modules', module);
    }
    var stage = rows_('Stages').find(function (st) { return String(st.course_id) === courseId; });
    if (!stage) {
      stage = { id: 'st_' + courseId, course_id: courseId, module_id: module.id, title: 'Etapa 1 · Clases', description: '', order_index: 1 };
      appendRow_('Stages', stage);
    }

    legacyLessons.filter(function (l) { return String(l.course_id) === courseId; }).forEach(function (l) {
      var sessExists = rows_('Sessions').find(function (x) { return String(x.id) === String(l.id); });
      if (sessExists) return;
      var meta = inspectVideoUrl_(l.video_url || '');
      appendRow_('Sessions', {
        id: l.id || newId_('ses'),
        course_id: courseId,
        module_id: module.id,
        stage_id: stage.id,
        title: l.title || 'Sesión',
        description: l.description || '',
        video_provider: meta.provider,
        video_id: meta.video_id,
        video_url: meta.embed_url,
        open_url: meta.open_url,
        duration_min: Number(l.duration_min || 0),
        material_url: l.material_url || '',
        order_index: Number(l.order || 1),
        is_preview: false
      });
      count.sessions++;
    });
  });

  // 3) Enrollments viejos -> nuevos con user_id
  var legacyEnrolls = safeRows_('Enrollments');
  legacyEnrolls.forEach(function (e) {
    var email = normalizeEmail_(e.student_email);
    if (!email) return;
    var user = rows_('Users').find(function (u) { return normalizeEmail_(u.email) === email; });
    if (!user) {
      var salt = makeSalt_();
      // No inventar contraseñas compartidas al migrar inscripciones antiguas.
      // La cuenta queda bloqueada hasta que administración le asigne una clave individual.
      user = { id: newId_('u'), name: email.split('@')[0], email: email, password_hash: hashPassword_(Utilities.getUuid() + Utilities.getUuid(), salt), salt: salt, role: 'student', status: 'blocked', session_version: 0, created_at: nowIso_(), updated_at: nowIso_() };
      appendRow_('Users', user);
    }
    var dup = rows_('Enrollments').find(function (x) {
      return String(x.user_id) === String(user.id) && String(x.course_id) === String(e.course_id);
    });
    if (dup) return;
    appendRow_('Enrollments', {
      id: e.id || newId_('en'),
      user_id: user.id,
      student_email: email,
      course_id: e.course_id,
      status: String(e.status || 'active').toLowerCase(),
      payment_method: e.payment_method || 'manual',
      payment_ref: e.payment_ref || '',
      enrolled_at: e.created_at || e.enrolled_at || nowIso_(),
      completed_at: '',
      cancelled_at: ''
    });
    count.enrollments++;
  });

  // Asegurar instructor_id en cursos existentes
  rows_('Courses').forEach(function (c) {
    if (!c.instructor_id) updateRowById_('Courses', c.id, { instructor_id: adminUser.id });
  });

  return count;
}

function seedDemoCourse_(admin) {
  var courseId = 'c_demo1';
  if (!findRow_('Courses', 'id', courseId)) {
    appendRow_('Courses', {
      id: courseId,
      title: 'Manicure Ruso Profesional',
      subtitle: 'Técnica, precisión y acabado impecable',
      description: 'Masterclass completa paso a paso: preparación, limpieza de cutícula, nivelación y acabado profesional. Organizada por módulos, etapas y sesiones.',
      category: 'Manicure',
      level: 'Principiante a Intermedio',
      price_usd: 79,
      cover_url: '',
      instructor_id: admin.id,
      status: 'published',
      created_at: nowIso_(),
      updated_at: nowIso_()
    });
  }
  var mId = 'm_demo1';
  if (!findRow_('Modules', 'id', mId)) appendRow_('Modules', { id: mId, course_id: courseId, title: 'Módulo 1 · Preparación', description: 'Bases y herramientas', order_index: 1 });
  var stId = 'st_demo1';
  if (!findRow_('Stages', 'id', stId)) appendRow_('Stages', { id: stId, course_id: courseId, module_id: mId, title: 'Etapa 1 · Set-up y materiales', description: '', order_index: 1 });

  if (rows_('Sessions').filter(function (s) { return String(s.course_id) === courseId; }).length === 0) {
    var meta = inspectVideoUrl_('PEGA_AQUI_TU_URL_DE_YOUTUBE_O_DRIVE');
    appendRow_('Sessions', {
      id: 'ses_demo1', course_id: courseId, module_id: mId, stage_id: stId,
      title: 'Bienvenida y herramientas', description: 'Conoce el kit y la preparación del espacio.',
      video_provider: meta.provider, video_id: meta.video_id, video_url: '', open_url: '',
      duration_min: 10, material_url: '', order_index: 1, is_preview: false
    });
  }
}

function getOrCreateFolder_(name, parent) {
  var base = parent || DriveApp.getRootFolder();
  var folders = base.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  return base.createFolder(name);
}

/* ============================== Helpers: Sheets ============================== */

function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Falta la pestaña ' + name + '. Ejecuta setupLune().');
  return sh;
}

function safeRows_(name) {
  try { return rows_(name); } catch (e) { return []; }
}

function rows_(name) {
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.every(function (c) { return c === '' || c === null; })) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) obj[headers[j]] = row[j];
    out.push(obj);
  }
  return out;
}

function findRow_(name, col, value) {
  return rows_(name).find(function (r) { return String(r[col]) === String(value); }) || null;
}

function findUserByEmail_(email) {
  email = normalizeEmail_(email);
  return rows_('Users').find(function (u) { return normalizeEmail_(u.email) === email; }) || null;
}

function appendRow_(name, obj) {
  var sh = sheet_(name);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  sh.appendRow(headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ''; }));
  return obj;
}

function updateRowById_(name, id, updates) {
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var idIdx = headers.indexOf('id');
  if (idIdx === -1) throw new Error('La pestaña ' + name + ' no tiene columna id');
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][idIdx]) === String(id)) {
      Object.keys(updates).forEach(function (key) {
        var col = headers.indexOf(key);
        if (col !== -1) sh.getRange(i + 1, col + 1).setValue(updates[key]);
      });
      return true;
    }
  }
  return false;
}

function deleteRowById_(name, id) {
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var idIdx = headers.indexOf('id');
  if (idIdx === -1) throw new Error('La pestaña ' + name + ' no tiene columna id');
  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][idIdx]) === String(id)) { sh.deleteRow(i + 1); return true; }
  }
  return false;
}

function nextOrder_(name, colName, filterFn) {
  var list = rows_(name).filter(filterFn);
  var max = 0;
  list.forEach(function (r) { max = Math.max(max, Number(r[colName] || 0)); });
  return max + 1;
}

function newId_(prefix) { return prefix + '_' + Utilities.getUuid().slice(0, 8); }
function nowIso_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'America/New_York', 'yyyy-MM-dd HH:mm:ss'); }
function normalizeEmail_(email) { return String(email || '').trim().toLowerCase(); }
function makeSalt_() { return Utilities.getUuid().replace(/-/g, ''); }

function audit_(actor, action, entityType, entityId, summary) {
  try {
    ensureSheet_('AuditLog', SCHEMA.AuditLog);
    appendRow_('AuditLog', { id: newId_('audit'), actor_id: actor && actor.id || '', actor_role: actor && actor.role || '', action: action, entity_type: entityType, entity_id: String(entityId || ''), summary: String(summary || '').slice(0, 500), created_at: nowIso_() });
  } catch (e) { Logger.log('No se pudo registrar auditoría: ' + e.message); }
}

function notifyUser_(userId, type, title, body, targetUrl, sendEmail) {
  try {
    ensureSheet_('Notifications', SCHEMA.Notifications);
    var user = findRow_('Users', 'id', userId);
    if (!user || !user.email) return null;
    var resolvedUrl = String(targetUrl || '');
    if (resolvedUrl && !/^https?:\/\//i.test(resolvedUrl)) resolvedUrl = getConfigValue_(String(user.role) === 'student' ? 'student_panel_url' : 'admin_panel_url', 'https://lunenailssspa.com/' + (String(user.role) === 'student' ? 'student.html' : 'admin.html'));
    var row = { id: newId_('ntf'), user_id: String(userId), type: String(type || 'info'), title: String(title || 'Aviso').slice(0, 160), body: String(body || '').slice(0, 1000), target_url: resolvedUrl, is_read: false, email_status: 'not_sent', created_at: nowIso_() };
    appendRow_('Notifications', row);
    if (sendEmail) {
      try {
        MailApp.sendEmail({ to: user.email, subject: 'Lune Nailss Spa · ' + row.title, body: row.body + (row.target_url ? '\n\nVer: ' + row.target_url : ''), htmlBody: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#3f3530"><h2>' + escapeHtml_(row.title) + '</h2><p>' + escapeHtml_(row.body).replace(/\n/g, '<br>') + '</p>' + (row.target_url ? '<p><a href="' + escapeHtml_(row.target_url) + '">Abrir mi panel</a></p>' : '') + '<p style="color:#81746b;font-size:12px">Lune Nailss Spa</p></div>' });
        row.email_status = 'sent';
      } catch (mailErr) { row.email_status = 'failed'; Logger.log('Falló correo transaccional: ' + mailErr.message); }
      updateRowById_('Notifications', row.id, { email_status: row.email_status });
    }
    return row;
  } catch (e) { Logger.log('No se pudo crear notificación: ' + e.message); return null; }
}

function notificationsFor_(userId) {
  return safeRows_('Notifications').filter(function (n) { return String(n.user_id) === String(userId); })
    .sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); }).slice(0, 50);
}

function notifyCourseManagers_(courseId, type, title, body, sendEmail) {
  var course = findRow_('Courses', 'id', courseId);
  var ids = {};
  rows_('Users').forEach(function (u) { if (String(u.role) === 'admin' || (String(u.role) === 'instructor' && course && String(u.id) === String(course.instructor_id))) ids[String(u.id)] = true; });
  Object.keys(ids).forEach(function (id) { notifyUser_(id, type, title, body, 'admin.html?role=instructor', !!sendEmail); });
}

function getNotifications(token) {
  var s = session_(token, ['student', 'instructor', 'admin']);
  return { ok: true, notifications: notificationsFor_(s.id) };
}

function adminSaveSkillRubric(token, payload) {
  var s = requireManager_(token), p = payload || {}, courseId = String(p.course_id || '').trim();
  assertCanManageCourse_(s, courseId);
  var name = String(p.name || 'Evaluación técnica').trim().slice(0, 120);
  var criteria = Array.isArray(p.criteria) ? p.criteria : String(p.criteria_text || '').split(/\r?\n/).map(function (line) { return { name: line.trim(), max_score: 5 }; });
  criteria = criteria.map(function (c) { return { name: String((c && c.name) || '').trim().slice(0, 100), max_score: 5 }; }).filter(function (c) { return c.name; }).slice(0, 12);
  if (criteria.length < 2) throw new Error('Agrega al menos dos criterios, uno por línea.');
  ensureSheet_('SkillRubrics', SCHEMA.SkillRubrics);
  var existing = rows_('SkillRubrics').find(function (r) { return String(r.course_id) === courseId && String(r.active) !== 'false'; });
  var data = { course_id: courseId, name: name, criteria_json: JSON.stringify(criteria), active: true, updated_at: nowIso_() };
  if (existing) updateRowById_('SkillRubrics', existing.id, data);
  else { data.id = newId_('rubric'); data.created_at = nowIso_(); appendRow_('SkillRubrics', data); existing = data; }
  audit_(s, 'save', 'skill_rubric', existing.id, 'Rúbrica actualizada: ' + name);
  return { ok: true, rubric: findRow_('SkillRubrics', 'id', existing.id) };
}

function ensureSkillRubrics_(courses) {
  ensureSheet_('SkillRubrics', SCHEMA.SkillRubrics);
  var existing = rows_('SkillRubrics');
  var defaults = ['Preparación e higiene', 'Control y cuidado de cutícula', 'Arquitectura y estructura', 'Técnica y aplicación de producto', 'Acabado y simetría', 'Fotografía y presentación'];
  (courses || []).forEach(function (course) {
    if (String(course.status) === 'archived') return;
    if (existing.some(function (r) { return String(r.course_id) === String(course.id) && (r.active === true || String(r.active).toLowerCase() === 'true'); })) return;
    var row = { id: newId_('rubric'), course_id: course.id, name: 'Rúbrica técnica de belleza', criteria_json: JSON.stringify(defaults.map(function (name) { return { name: name, max_score: 5 }; })), active: true, created_at: nowIso_(), updated_at: nowIso_() };
    appendRow_('SkillRubrics', row); existing.push(row);
  });
}

function skillPassport_(userId) {
  var approved = {};
  safeRows_('PracticeSubmissions').forEach(function (p) { if (String(p.user_id) === String(userId) && String(p.status) === 'approved') approved[String(p.id)] = true; });
  var assessments = safeRows_('SkillAssessments').filter(function (a) { return String(a.user_id) === String(userId) && approved[String(a.submission_id)]; });
  var skills = {};
  assessments.forEach(function (a) {
    var scores = []; try { scores = JSON.parse(String(a.scores_json || '[]')); } catch (e) {}
    scores.forEach(function (item) {
      var key = String(item.name || '').trim(); if (!key) return;
      if (!skills[key]) skills[key] = { name: key, sum: 0, count: 0, evidence_count: 0 };
      var max = Number(item.max_score || 5), score = Number(item.score || 0);
      if (max > 0) { skills[key].sum += score / max * 100; skills[key].count++; skills[key].evidence_count++; }
    });
  });
  return Object.keys(skills).map(function (key) {
    var skill = skills[key], percent = skill.count ? Math.round(skill.sum / skill.count) : 0;
    return { name: skill.name, percent: percent, evidence_count: skill.evidence_count, level: percent >= 90 ? 'Dominio avanzado' : percent >= 75 ? 'Competente' : 'En desarrollo' };
  }).sort(function (a, b) { return b.percent - a.percent; });
}

function studentSetPortfolioVisibility(token, payload) {
  var s = session_(token, ['student']), p = payload || {};
  var submissionId = String(p.submission_id || '').trim();
  var item = findRow_('PracticeSubmissions', 'id', submissionId);
  if (!item || String(item.user_id) !== String(s.id)) throw new Error('No se encontró tu práctica.');
  var visible = p.visible === true;
  if (visible && String(item.status) !== 'approved') throw new Error('Solo puedes publicar prácticas aprobadas por tu instructora.');
  if (visible && p.consent !== true) throw new Error('Confirma que autorizas mostrar esta práctica en tu portafolio público.');
  var user = findRow_('Users', 'id', s.id), code = String(user.portfolio_code || '');
  if (visible && !code) { code = Utilities.getUuid().replace(/-/g, '').toLowerCase(); updateRowById_('Users', user.id, { portfolio_code: code }); }
  updateRowById_('PracticeSubmissions', submissionId, {
    portfolio_visible: visible,
    portfolio_title: visible ? String(p.title || item.session_title || 'Trabajo de práctica').trim().slice(0, 120) : String(item.portfolio_title || ''),
    portfolio_description: visible ? String(p.description || '').trim().slice(0, 500) : String(item.portfolio_description || ''),
    updated_at: nowIso_()
  });
  audit_(s, visible ? 'publish' : 'unpublish', 'portfolio_item', submissionId, 'Consentimiento de portafolio actualizado.');
  return { ok: true, visible: visible, portfolio_url: visible ? ScriptApp.getService().getUrl() + '?page=portfolio&code=' + encodeURIComponent(code) : '' };
}

function getPublicPortfolio(payload) {
  var code = String(payload && payload.code || '').trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(code)) throw new Error('El enlace de portafolio no es válido.');
  var user = rows_('Users').find(function (u) { return String(u.portfolio_code || '').toLowerCase() === code && String(u.status) === 'active'; });
  if (!user) throw new Error('No se encontró el portafolio.');
  var courseMap = {}; rows_('Courses').forEach(function (c) { courseMap[String(c.id)] = c.title || ''; });
  var items = rows_('PracticeSubmissions').filter(function (r) { return String(r.user_id) === String(user.id) && String(r.status) === 'approved' && (r.portfolio_visible === true || String(r.portfolio_visible).toLowerCase() === 'true'); }).slice(0, 6)
    .map(function (r) {
      var image = '';
      try { var blob = DriveApp.getFileById(String(r.photo_file_id)).getBlob(); var bytes = blob.getBytes(); if (bytes.length <= 2800000) image = 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(bytes); } catch (e) {}
      return { title: String(r.portfolio_title || 'Trabajo de práctica'), description: String(r.portfolio_description || ''), course_title: courseMap[String(r.course_id)] || '', image_data: image };
    });
  return { ok: true, name: user.name, items: items };
}

function portfolioHtml_(code) {
  var data;
  try { data = getPublicPortfolio({ code: code }); } catch (e) { data = { ok: false, error: e.message, items: [] }; }
  var body = data.ok ? '<p class="eyebrow">Portafolio profesional</p><h1>' + escapeHtml_(data.name) + '</h1><p class="muted">Trabajos seleccionados de su formación en Lune Nailss Spa.</p>' +
    (data.items.length ? '<div class="grid">' + data.items.map(function (item) { return '<article><img src="' + item.image_data + '" alt="' + escapeHtml_(item.title) + '"><div class="copy"><span>' + escapeHtml_(item.course_title) + '</span><h2>' + escapeHtml_(item.title) + '</h2><p>' + escapeHtml_(item.description) + '</p></div></article>'; }).join('') + '</div>' : '<div class="empty">Este portafolio todavía no tiene trabajos publicados.</div>') : '<h1>Portafolio no disponible</h1><p>' + escapeHtml_(data.error) + '</p>';
  var html = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Portafolio · Lune Nailss Spa</title><style>*{box-sizing:border-box}body{margin:0;background:#f8f5f1;color:#3f3530;font:16px Arial,sans-serif}.wrap{max-width:1100px;margin:auto;padding:48px 22px}.eyebrow{color:#a47a43;text-transform:uppercase;letter-spacing:.18em;font-size:11px}h1{font:500 clamp(36px,6vw,62px) Georgia,serif;margin:8px 0}.muted{color:#756a62;line-height:1.6}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:22px;margin-top:30px}article{background:#fff;border:1px solid #e9dfd5;border-radius:18px;overflow:hidden}img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#eee}.copy{padding:18px}.copy span{color:#987447;font-size:11px;text-transform:uppercase;letter-spacing:.1em}.copy h2{font:500 25px Georgia,serif;margin:8px 0}.copy p{color:#756a62;line-height:1.6}.empty{margin-top:30px;padding:25px;background:#fff;border-radius:14px}</style></head><body><main class="wrap">' + body + '<p class="muted" style="margin-top:45px">Lune Nailss Spa · Formación de belleza</p></main></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('Portafolio · Lune Nailss Spa').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function markNotificationsRead(token, payload) {
  var s = session_(token, ['student', 'instructor', 'admin']);
  ensureSheet_('Notifications', SCHEMA.Notifications);
  var requested = payload && Array.isArray(payload.ids) ? payload.ids.map(String) : null;
  var changed = 0;
  rows_('Notifications').forEach(function (n) {
    if (String(n.user_id) === String(s.id) && String(n.is_read) !== 'true' && (!requested || requested.indexOf(String(n.id)) !== -1)) {
      updateRowById_('Notifications', n.id, { is_read: true }); changed++;
    }
  });
  return { ok: true, updated: changed };
}

function sha256_(str) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { var v = (b < 0) ? b + 256 : b; return ('0' + v.toString(16)).slice(-2); }).join('');
}
function pbkdf2Hash_(password, salt, iterations) {
  // PBKDF2-HMAC-SHA256, un bloque de 32 bytes. Iteraciones deliberadamente moderadas
  // para Apps Script; para alto volumen conviene un proveedor de identidad dedicado.
  var rounds = Number(iterations || 12000);
  var key = Utilities.newBlob(String(password || ''), 'text/plain').getBytes();
  var saltBytes = Utilities.newBlob(String(salt || ''), 'text/plain').getBytes();
  var block = saltBytes.concat([0, 0, 0, 1]);
  var u = Utilities.computeHmacSha256Signature(block, key);
  var out = u.slice();
  for (var i = 1; i < rounds; i++) {
    u = Utilities.computeHmacSha256Signature(u, key);
    for (var j = 0; j < out.length; j++) out[j] = out[j] ^ u[j];
  }
  return out.map(function (b) { var v = b < 0 ? b + 256 : b; return ('0' + v.toString(16)).slice(-2); }).join('');
}
function hashPassword_(password, salt) { return 'pbkdf2$12000$' + pbkdf2Hash_(password, salt, 12000); }
function verifyPassword_(password, user) {
  var h = String(user.password_hash || '');
  if (h.indexOf('pbkdf2$') === 0) {
    var parts = h.split('$');
    return parts.length === 3 && parts[2] === pbkdf2Hash_(password, user.salt || '', Number(parts[1]));
  }
  // Compatibilidad temporal: hashes SHA-256 antiguos se migran al iniciar sesión.
  var valid = user.salt ? h === sha256_(String(user.salt) + '::' + String(password || '')) : h === sha256_(String(password || ''));
  if (valid && user.id) { var migratedSalt = user.salt || makeSalt_(); updateRowById_('Users', user.id, { password_hash: hashPassword_(password, migratedSalt), salt: migratedSalt }); }
  return valid;
}
function publicUser_(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, created_at: u.created_at };
}

function getConfigMap_() {
  var map = {};
  safeRows_('Config').forEach(function (r) {
    var k = String(r.key || '').trim();
    if (k) map[k] = r.value;
  });
  return map;
}
function getConfigValue_(key, fallback) {
  var v = getConfigMap_()[key];
  return (v === undefined || v === '') ? fallback : v;
}

/* ============================== Autenticación ============================== */

function tokenSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('TOKEN_SECRET');
  if (!secret) { secret = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('TOKEN_SECRET', secret); }
  return secret;
}

function makeToken_(payload) {
  var body = Utilities.base64EncodeWebSafe(JSON.stringify({
    p: payload,
    exp: Date.now() + (1000 * 60 * 60 * 24 * 7) // 7 días
  }));
  var sig = Utilities.computeHmacSha256Signature(body, tokenSecret_());
  var sigHex = sig.map(function (b) { var v = (b < 0) ? b + 256 : b; return ('0' + v.toString(16)).slice(-2); }).join('');
  return body + '.' + sigHex;
}

function readToken_(token, allowedRoles) {
  if (!token) throw new Error('Sesión no válida. Inicia sesión de nuevo.');
  var parts = String(token).split('.');
  if (parts.length !== 2) throw new Error('Sesión no válida.');
  var body = parts[0], sigHex = parts[1];
  var expected = Utilities.computeHmacSha256Signature(body, tokenSecret_())
    .map(function (b) { var v = (b < 0) ? b + 256 : b; return ('0' + v.toString(16)).slice(-2); }).join('');
  if (sigHex !== expected) throw new Error('Sesión inválida.');
  var data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(body)).getDataAsString());
  if (!data.exp || Date.now() > data.exp) throw new Error('Tu sesión expiró. Inicia sesión de nuevo.');
  var p = data.p;
  if (!p || !p.id) throw new Error('Sesión inválida.');
  var current = findRow_('Users', 'id', p.id);
  if (!current || String(current.status).toLowerCase() !== 'active') throw new Error('Tu cuenta está inactiva o fue deshabilitada.');
  if (String(current.role) !== String(p.role)) throw new Error('Tus permisos cambiaron. Inicia sesión nuevamente.');
  if (Number(current.session_version || 0) !== Number(p.ver || 0)) throw new Error('Tu sesión fue revocada. Inicia sesión nuevamente.');
  if (allowedRoles && allowedRoles.indexOf(current.role) === -1) throw new Error('No tienes permiso para esta acción.');
  p.email = current.email; p.name = current.name;
  return p;
}

function session_(token, allowedRoles) { return readToken_(token, allowedRoles); }

function requireManager_(token) { return session_(token, ['admin', 'instructor']); }
function requireAdmin_(token) { return session_(token, ['admin']); }

function canManageCourse_(session, course) {
  if (!course) return false;
  if (session.role === 'admin') return true;
  return !!course.instructor_id && String(course.instructor_id) === String(session.id);
}

function assertCanManageCourse_(session, courseId) {
  var course = findRow_('Courses', 'id', courseId);
  if (!course) throw new Error('No se encontró la masterclass.');
  if (!canManageCourse_(session, course)) throw new Error('No puedes editar esta masterclass (pertenece a otra instructora).');
  return course;
}

function requestPasswordReset(payload) {
  var email = normalizeEmail_(payload.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Escribe un correo válido.');
  var cache = CacheService.getScriptCache();
  var user = findUserByEmail_(email);
  if (user && String(user.status) === 'active' && !cache.get('wait:' + email)) {
    var code = String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 1000000);
    while (code.length < 6) code = '0' + code;
    cache.put('reset:' + email, JSON.stringify({ code: code, tries: 0, until: Date.now() + 900000 }), 900);
    cache.put('wait:' + email, '1', 60);
    MailApp.sendEmail(email, 'Tu código para cambiar la contraseña', 'Tu código de Lune Nailss Spa es ' + code + '. Vence en 15 minutos. Si no lo pediste, ignora este correo.');
  }
  return { ok: true };
}

function resetPassword(payload) {
  var email = normalizeEmail_(payload.email);
  var password = String(payload.password || '');
  if (password.length < 8 || password.length > 128) throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cache = CacheService.getScriptCache();
    var data = JSON.parse(cache.get('reset:' + email) || 'null');
    if (!data || data.tries >= 5 || Date.now() > data.until) throw new Error('El código venció. Pide uno nuevo.');
    if (String(payload.code || '').trim() !== data.code) {
      data.tries++;
      cache.put('reset:' + email, JSON.stringify(data), Math.max(1, Math.round((data.until - Date.now()) / 1000)));
      throw new Error('El código no es correcto.');
    }
    var user = findUserByEmail_(email);
    if (!user) throw new Error('El código venció. Pide uno nuevo.');
    var salt = makeSalt_();
    updateRowById_('Users', user.id, { password_hash: hashPassword_(password, salt), salt: salt, updated_at: nowIso_() });
    revokeUserSessions_(user.id);
    cache.remove('reset:' + email);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function saveConsent_(user, type, accepted) {
  appendRow_('Consents', { id: newId_('co'), user_id: user.id, student_name: user.name, student_email: user.email, type: type, version: '2.0', accepted: accepted ? 'si' : 'no', created_at: nowIso_() });
}

function registerStudent(payload) {
  if (payload.accept_terms !== true) throw new Error('Debes aceptar los términos para crear tu cuenta.');
  var name = String(payload.name || '').trim();
  var email = normalizeEmail_(payload.email);
  var password = String(payload.password || '');
  if (!name || name.length > 120 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) throw new Error('Introduce un nombre y correo válidos, y una contraseña.');
  if (password.length < 8 || password.length > 128) throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
  if (findUserByEmail_(email)) throw new Error('Ya existe una cuenta con este correo.');
  var salt = makeSalt_();
  var user = {
    id: newId_('u'), name: name, email: email,
    password_hash: hashPassword_(password, salt), salt: salt,
    role: 'student', status: 'active', session_version: 0, created_at: nowIso_(), updated_at: nowIso_()
  };
  ensureSheet_('Consents', ['id', 'user_id', 'student_name', 'student_email', 'type', 'version', 'accepted', 'created_at']);
  appendRow_('Users', user);
  saveConsent_(user, 'terminos_privacidad_acuerdo', true);
  saveConsent_(user, 'promociones', payload.accept_promos === true);
  return { ok: true, student: publicUser_(user), user: publicUser_(user) };
}


function loginRateKey_(email) { return 'lune_login_' + sha256_(normalizeEmail_(email)).slice(0, 32); }
function assertLoginAllowed_(email) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get(loginRateKey_(email)) || 0);
  if (n >= 8) throw new Error('Demasiados intentos. Espera 15 minutos antes de volver a intentar.');
}
function recordLoginFailure_(email) {
  var cache = CacheService.getScriptCache(), key = loginRateKey_(email);
  var n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 900);
}
function clearLoginFailures_(email) { CacheService.getScriptCache().remove(loginRateKey_(email)); }
function revokeUserSessions_(userId) {
  var u = findRow_('Users', 'id', userId);
  if (u) updateRowById_('Users', userId, { session_version: Number(u.session_version || 0) + 1, updated_at: nowIso_() });
}
function logoutUser(token) {
  var s = session_(token, ['admin', 'instructor', 'student']);
  revokeUserSessions_(s.id);
  return { ok: true };
}

function loginUser(payload) {
  var email = normalizeEmail_(payload.email);
  var password = String(payload.password || '');
  if (!email || password.length > 128) throw new Error('Correo o contraseña incorrectos.');
  assertLoginAllowed_(email);
  var user = findUserByEmail_(email);
  if (!user || String(user.status).toLowerCase() !== 'active' || !verifyPassword_(password, user)) {
    recordLoginFailure_(email);
    throw new Error('Correo o contraseña incorrectos.');
  }
  clearLoginFailures_(email);
  // Compatibilidad: usuarios previos a la columna de versión arrancan en versión cero.
  if (user.session_version === undefined || user.session_version === '') updateRowById_('Users', user.id, { session_version: 0 });
  var token = makeToken_({ role: String(user.role), email: user.email, name: user.name, id: user.id, ver: Number(user.session_version || 0) });
  return { ok: true, token: token, role: user.role, user: publicUser_(user), student: publicUser_(user) };
}

function loginStudent(payload) {
  var res = loginUser(payload);
  if (res.role !== 'student') throw new Error('Usa el panel de instructora para acceder.');
  return res;
}

function adminLogin(payload) {
  var res = loginUser(payload);
  if (res.role !== 'admin' && res.role !== 'instructor') throw new Error('Credenciales de estudiante: entra por el panel de alumna.');
  return res;
}

function adminSaveConfig(token, payload) {
  requireAdmin_(token);
  var allowed = [
    'brand_name', 'tagline', 'contact_email', 'instagram', 'whatsapp', 'currency',
    'payment_instructions', 'certificate_min_progress', 'video_provider_default',
    'drive_video_sharing', 'allowed_embed_domain'
  ];
  var sh = sheet_('Config');
  var values = sh.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var keyCol = headers.indexOf('key') + 1;
  var valCol = headers.indexOf('value') + 1;
  if (!keyCol || !valCol) throw new Error('La pestaña Config no tiene columnas key/value.');

  var map = {};
  for (var i = 1; i < values.length; i++) map[String(values[i][keyCol - 1] || '').trim()] = i + 1;

  allowed.forEach(function (key) {
    if (payload[key] === undefined) return;
    var val = String(payload[key]);
    if (key === 'certificate_min_progress') {
      var n = Number(val);
      if (isNaN(n) || n < 1 || n > 100) throw new Error('El progreso mínimo del certificado debe estar entre 1 y 100.');
      val = String(Math.round(n));
    }
    if (key === 'drive_video_sharing' && val !== 'private') {
      throw new Error('Por seguridad, los videos de Drive deben permanecer en modo privado.');
    }
    if (key === 'video_provider_default' && ['youtube', 'drive'].indexOf(val) === -1) {
      throw new Error('Proveedor de video no válido.');
    }
    if (map[key]) sh.getRange(map[key], valCol).setValue(val);
    else sh.appendRow([key, val]);
  });
  return { ok: true, config: getPublicConfig() };
}

function adminChangeOwnPassword(token, payload) {
  var s = session_(token, ['admin', 'instructor']);
  var user = findRow_('Users', 'id', s.id);
  if (!user) throw new Error('Usuario no encontrado.');
  if (!verifyPassword_(payload.current_password, user)) throw new Error('La contraseña actual es incorrecta.');
  var np = String(payload.new_password || '');
  if (np.length < 8 || np.length > 128) throw new Error('La nueva contraseña debe tener entre 8 y 128 caracteres.');
  var salt = makeSalt_();
  updateRowById_('Users', user.id, { password_hash: hashPassword_(np, salt), salt: salt, session_version: Number(user.session_version || 0) + 1, updated_at: nowIso_() });
  return { ok: true, message: 'Contraseña actualizada.' };
}

function adminSaveUser(token, payload) {
  var s = requireAdmin_(token);
  var email = normalizeEmail_(payload.email);
  var name = String(payload.name || '').trim();
  var role = String(payload.role || 'student').toLowerCase();
  var status = String(payload.status || 'active').toLowerCase();
  var password = String(payload.password || '');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 120) throw new Error('Nombre y correo válidos son obligatorios.');
  if (['admin', 'instructor', 'student'].indexOf(role) === -1) throw new Error('Rol no válido.');
  if (['active', 'blocked'].indexOf(status) === -1) throw new Error('Estado de usuario no válido.');
  var existing = findUserByEmail_(email);
  if (existing) {
    var updates = { name: name, role: role, status: status, session_version: Number(existing.session_version || 0) + 1, updated_at: nowIso_() };
    if (password) {
      if (password.length < 8 || password.length > 128) throw new Error('La contraseña debe tener entre 8 y 128 caracteres.');
      var salt = makeSalt_();
      updates.password_hash = hashPassword_(password, salt);
      updates.salt = salt;
    }
    updateRowById_('Users', existing.id, updates);
    audit_(s, 'update', 'user', existing.id, 'Actualizó usuario ' + email + ' · rol ' + role + ' · estado ' + status + '.');
    return { ok: true, updated: true, user: publicUser_(findRow_('Users', 'id', existing.id)) };
  }
  if (!password || password.length < 8 || password.length > 128) throw new Error('Para un usuario nuevo define una contraseña de entre 8 y 128 caracteres.');
  var salt2 = makeSalt_();
  var user = { id: newId_('u'), name: name, email: email, password_hash: hashPassword_(password, salt2), salt: salt2, role: role, status: status, session_version: 0, created_at: nowIso_(), updated_at: nowIso_() };
  appendRow_('Users', user);
  audit_(s, 'create', 'user', user.id, 'Creó usuario ' + email + ' · rol ' + role + '.');
  return { ok: true, created: true, user: publicUser_(user) };
}

function adminUpsertStudent(token, payload) {
  var s = requireAdmin_(token);
  var email = normalizeEmail_(payload.email);
  var name = String(payload.name || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 120) throw new Error('Nombre y correo válidos son obligatorios.');
  var existing = findUserByEmail_(email);
  if (existing && existing.role !== 'student') throw new Error('Ese correo pertenece a un usuario administrativo.');
  var pass = String(payload.password || '');
  var status = String(payload.status || 'active').toLowerCase();
  if (['active', 'blocked'].indexOf(status) === -1) status = 'active';

  if (existing) {
    var up = { name: name, status: status, updated_at: nowIso_() };
    if (pass) {
      if (pass.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
      var salt = makeSalt_();
      up.password_hash = hashPassword_(pass, salt);
      up.salt = salt;
    }
    up.session_version = Number(existing.session_version || 0) + 1;
    updateRowById_('Users', existing.id, up);
    return { ok: true, updated: true, user: publicUser_(findRow_('Users', 'id', existing.id)) };
  }
  if (!pass || pass.length < 8) throw new Error('Define una contraseña individual de al menos 8 caracteres. No se permiten contraseñas predeterminadas.');
  var salt2 = makeSalt_();
  var user = {
    id: newId_('u'), name: name, email: email,
    password_hash: hashPassword_(pass, salt2), salt: salt2,
    role: 'student', status: status, session_version: 0, created_at: nowIso_(), updated_at: nowIso_()
  };
  appendRow_('Users', user);
  return { ok: true, created: true, user: publicUser_(user) };
}

/* ============================== Video helpers ============================== */

function inspectVideoUrl_(raw) {
  raw = String(raw || '').trim();
  var yt = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  if (yt) {
    return {
      provider: 'youtube', video_id: yt[1],
      embed_url: 'https://www.youtube.com/embed/' + yt[1],
      open_url: 'https://www.youtube.com/watch?v=' + yt[1]
    };
  }
  var dr = raw.match(/\/d\/([A-Za-z0-9_-]+)/);
  if (dr) {
    return {
      provider: 'drive', video_id: dr[1],
      embed_url: 'https://drive.google.com/file/d/' + dr[1] + '/preview',
      open_url: 'https://drive.google.com/file/d/' + dr[1] + '/view'
    };
  }
  if (/^[\w-]{11}$/.test(raw)) {
    return {
      provider: 'youtube', video_id: raw,
      embed_url: 'https://www.youtube.com/embed/' + raw,
      open_url: 'https://www.youtube.com/watch?v=' + raw
    };
  }
  if (/^[A-Za-z0-9_-]{25,}$/.test(raw)) {
    return {
      provider: 'drive', video_id: raw,
      embed_url: 'https://drive.google.com/file/d/' + raw + '/preview',
      open_url: 'https://drive.google.com/file/d/' + raw + '/view'
    };
  }
  return { provider: 'custom', video_id: '', embed_url: raw, open_url: raw };
}

function buildPlayer_(sessionRow) {
  var provider = String(sessionRow.video_provider || 'custom').toLowerCase();
  var raw = String(sessionRow.video_url || '').trim();
  var open = String(sessionRow.open_url || '').trim();
  var id = String(sessionRow.video_id || '').trim();

  if (provider === 'youtube') {
    var meta = inspectVideoUrl_(raw || id);
    var embed = meta.embed_url ? (meta.embed_url + (meta.embed_url.indexOf('?') === -1 ? '?' : '&') + 'rel=0&modestbranding=1&enablejsapi=1') : meta.embed_url;
    return {
      provider: 'youtube',
      player_mode: 'iframe',
      video_url: embed,
      open_url: meta.open_url || open,
      privacy_note: ''
    };
  }
  if (provider === 'drive') {
    var sharing = 'private';
    var driveId = id || (raw.match(/\/d\/([A-Za-z0-9_-]+)/) || [])[1] || '';
    if (sharing === 'private') {
      return {
        provider: 'drive',
        player_mode: 'link',
        video_url: 'https://drive.google.com/file/d/' + driveId + '/view',
        open_url: 'https://drive.google.com/file/d/' + driveId + '/view',
        privacy_note: ''
      };
    }
    return {
      provider: 'drive',
      player_mode: 'iframe',
      video_url: 'https://drive.google.com/file/d/' + driveId + '/preview',
      open_url: 'https://drive.google.com/file/d/' + driveId + '/view',
      privacy_note: ''
    };
  }
  return {
    provider: provider || 'custom',
    player_mode: 'iframe',
    video_url: raw,
    open_url: open || raw,
    privacy_note: ''
  };
}

/**
 * Drag & drop directo a Drive (archivos pequeños / clips / materiales).
 * Para masterclasses largas, sube manualmente a la carpeta Drive o a YouTube.
 */
function adminUploadVideoToDrive(token, payload) {
  var uploader = requireManager_(token);
  if (!payload.course_id) throw new Error('Selecciona una masterclass antes de subir el video.');
  assertCanManageCourse_(uploader, payload.course_id);
  var name = String(payload.name || 'clase.mp4').trim();
  var mime = String(payload.mimeType || 'video/mp4');
  var b64 = String(payload.base64 || '').replace(/^data:[^;]+;base64,/, '');
  if (!b64) throw new Error('No se recibió archivo.');
  if (mime.indexOf('video/') !== 0) throw new Error('Solo se permiten archivos de video.');
  name = name.replace(/[\\/:*?"<>|]/g, '_').slice(0, 150) || 'clase.mp4';
  var approxMb = (b64.length * 3) / 4 / 1024 / 1024;
  if (approxMb > MAX_UPLOAD_MB) {
    throw new Error('El archivo pesa ~' + approxMb.toFixed(1) + ' MB. Apps Script solo admite hasta ' + MAX_UPLOAD_MB + ' MB por carga. Sube el video completo manualmente a Drive o YouTube y pega el enlace.');
  }
  var bytes = Utilities.base64Decode(b64);
  var root = getOrCreateFolder_('Lune Nailss Spa');
  var folder = getOrCreateFolder_('Videos', root);
  var file = folder.createFile(Utilities.newBlob(bytes, mime, name));

  var sharing = 'private';
  var synced = 0;
  if (sharing === 'private') {
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.VIEW);
    try { file.addViewer(String(session_(token).email || '')); } catch (e) {}
    if (payload.course_id) {
      rows_('Enrollments').filter(function (e) {
        return String(e.course_id) === String(payload.course_id) &&
          ['active', 'completed'].indexOf(String(e.status)) !== -1;
      }).forEach(function (e) {
        var u = findRow_('Users', 'id', e.user_id);
        if (u && u.email) { try { file.addViewer(u.email); synced++; } catch (err) {} }
      });
    }
  }

  var meta = inspectVideoUrl_('https://drive.google.com/file/d/' + file.getId() + '/preview');
  return {
    ok: true,
    file_id: file.getId(),
    file_url: 'https://drive.google.com/drive/folders/' + folder.getId(),
    video_provider: 'drive',
    video_id: file.getId(),
    video_url: meta.embed_url,
    open_url: meta.open_url,
    name: name,
    size_mb: Number(approxMb.toFixed(2)),
    sharing: sharing,
    viewers_synced: synced
  };
}

function secureExistingDriveVideos_() {
  var secured = 0;
  rows_('Sessions').filter(function (s) { return String(s.video_provider).toLowerCase() === 'drive' && s.video_id; }).forEach(function (sess) {
    try {
      var file = DriveApp.getFileById(String(sess.video_id));
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.VIEW);
      rows_('Enrollments').filter(function (e) { return String(e.course_id) === String(sess.course_id) && ['active','completed'].indexOf(String(e.status).toLowerCase()) !== -1; }).forEach(function (e) {
        var u = findRow_('Users', 'id', e.user_id); if (u && u.email) { try { file.addViewer(u.email); } catch (ignore) {} }
      });
      secured++;
    } catch (err) { Logger.log('No se pudo privatizar el video ' + sess.video_id + ': ' + err.message); }
  });
  return secured;
}

function syncDriveAccessForEnrollment_(enrollment, grant) {
  if (String(getConfigValue_('drive_video_sharing', 'private')).toLowerCase() !== 'private') return 0;
  var user = findRow_('Users', 'id', enrollment.user_id);
  if (!user || !user.email) return 0;
  var sessions = rows_('Sessions').filter(function (s) {
    return String(s.course_id) === String(enrollment.course_id) &&
           String(s.video_provider).toLowerCase() === 'drive' && s.video_id;
  });
  var done = 0;
  sessions.forEach(function (s) {
    try {
      var file = DriveApp.getFileById(String(s.video_id));
      if (grant) file.addViewer(user.email); else file.removeViewer(user.email);
      done++;
    } catch (e) {}
  });
  return done;
}

/* ============================== Público ============================== */

function getPublicConfig() {
  var c = getConfigMap_();
  return {
    ok: true,
    brand_name: c.brand_name || 'Lune Nailss Spa',
    tagline: c.tagline || 'Masterclasses de manicure & pedicure',
    contact_email: c.contact_email || '',
    instagram: c.instagram || '@lune_nailssspa',
    whatsapp: c.whatsapp || '',
    payment_instructions: c.payment_instructions || 'Pago manual: Zelle / CashApp / Venmo.',
    currency: c.currency || 'USD',
    certificate_min_progress: Number(c.certificate_min_progress || 100),
    video_provider_default: c.video_provider_default || 'youtube',
    drive_video_sharing: 'private',
    baseUrl: ScriptApp.getService().getUrl() || ''
  };
}

function getPublishedCourses() {
  var modules = rows_('Modules'), sessions = rows_('Sessions');
  return rows_('Courses')
    .filter(function (c) { return String(c.status).toLowerCase() === 'published'; })
    .map(function (c) {
      var cid = String(c.id);
      var ss_ = sessions.filter(function (s) { return String(s.course_id) === cid; });
      return {
        id: c.id, title: c.title, subtitle: c.subtitle, description: c.description,
        price_usd: c.price_usd, image_url: c.cover_url, cover_url: c.cover_url,
        level: c.level, category: c.category, status: c.status,
        module_count: modules.filter(function (m) { return String(m.course_id) === cid; }).length,
        session_count: ss_.length,
        total_duration_min: ss_.reduce(function (a, s) { return a + Number(s.duration_min || 0); }, 0)
      };
    });
}

function getPublishedCourseDetail(courseId) {
  var course = rows_('Courses').find(function (c) {
    return String(c.id) === String(courseId) && String(c.status).toLowerCase() === 'published';
  });
  if (!course) return null;
  var tree = getCourseTree_(courseId, true); // true = solo previews públicos
  return {
    id: course.id, title: course.title, subtitle: course.subtitle, description: course.description,
    price_usd: course.price_usd, image_url: course.cover_url, cover_url: course.cover_url,
    level: course.level, category: course.category,
    modules: tree.modules,
    lessons: tree.flat.map(function (s) { // compatibilidad con landing anterior
      return { id: s.id, title: s.title, description: s.description, order: s.order_index, duration_min: s.duration_min };
    })
  };
}

/* ============================== Estructura Course -> Module -> Stage -> Session ============================== */

function getCourseTree_(courseId, publicOnly) {
  var cid = String(courseId);
  var modules = rows_('Modules').filter(function (m) { return String(m.course_id) === cid && String(m.status || 'active') !== 'archived'; })
    .sort(function (a, b) { return Number(a.order_index || 0) - Number(b.order_index || 0); });
  var stages = rows_('Stages').filter(function (st) { return String(st.course_id) === cid && String(st.status || 'active') !== 'archived'; })
    .sort(function (a, b) { return Number(a.order_index || 0) - Number(b.order_index || 0); });
  var sessions = rows_('Sessions').filter(function (s) { return String(s.course_id) === cid && String(s.status || 'active') !== 'archived'; })
    .sort(function (a, b) { return Number(a.order_index || 0) - Number(b.order_index || 0); });

  var flat = [];
  var outModules = modules.map(function (m) {
    var mStages = stages.filter(function (st) { return String(st.module_id) === String(m.id); })
      .map(function (st) {
        var stSessions = sessions.filter(function (s) {
          return String(s.module_id) === String(m.id) && String(s.stage_id) === String(st.id);
        }).map(function (s) {
          var item = {
            id: s.id, course_id: s.course_id, module_id: s.module_id, stage_id: s.stage_id,
            title: s.title, description: s.description, duration_min: s.duration_min,
            material_url: s.material_url, order_index: s.order_index,
            is_preview: String(s.is_preview).toLowerCase() === 'true' || s.is_preview === true,
            is_final_challenge: String(s.is_final_challenge).toLowerCase() === 'true' || s.is_final_challenge === true
          };
          if (!publicOnly || item.is_preview) {
            var pl = buildPlayer_(s);
            item.video_provider = pl.provider;
            item.player_mode = pl.player_mode;
            item.video_url = pl.video_url;
            item.open_url = pl.open_url;
            item.privacy_note = pl.privacy_note;
          }
          flat.push(item);
          return item;
        });
        return { id: st.id, title: st.title, description: st.description, order_index: st.order_index, sessions: stSessions };
      });
    return { id: m.id, title: m.title, description: m.description, order_index: m.order_index, stages: mStages };
  });

  // sesiones sin módulo/etapa asignada (por si hay datos sueltos)
  var orphan = sessions.filter(function (s) {
    return !modules.some(function (m) { return String(m.id) === String(s.module_id); }) ||
           !stages.some(function (st) { return String(st.id) === String(s.stage_id); });
  }).map(function (s) {
    var item = { id: s.id, course_id: s.course_id, title: s.title, description: s.description, duration_min: s.duration_min, order_index: s.order_index };
    if (!publicOnly) { var pl = buildPlayer_(s); item.video_url = pl.video_url; item.player_mode = pl.player_mode; }
    flat.push(item);
    return item;
  });

  return { modules: outModules, orphan_sessions: orphan, flat: flat };
}

function adminSaveCourse(token, payload) {
  var s = requireManager_(token);
  var course = {
    id: payload.id || newId_('c'),
    title: String(payload.title || '').trim(),
    subtitle: String(payload.subtitle || '').trim(),
    description: String(payload.description || '').trim(),
    category: String(payload.category || 'Manicure').trim(),
    level: String(payload.level || '').trim(),
    price_usd: Number(payload.price_usd || 0),
    cover_url: String(payload.cover_url || payload.image_url || '').trim(),
    instructor_id: s.role === 'instructor' ? s.id : String(payload.instructor_id || ((findRow_('Courses', 'id', payload.id) || {}).instructor_id || s.id)),
    status: String(payload.status || 'draft').trim(),
    created_at: payload.created_at || nowIso_(),
    updated_at: nowIso_()
  };
  if (!course.title) throw new Error('El título del curso es obligatorio.');
  if (['draft', 'published', 'archived'].indexOf(course.status) === -1) throw new Error('Estado de masterclass no válido.');
  if (s.role === 'admin' && course.instructor_id) { var assigned = findRow_('Users', 'id', course.instructor_id); if (!assigned || ['admin','instructor'].indexOf(String(assigned.role)) === -1) throw new Error('La instructora asignada no es válida.'); }
  if (payload.id) { assertCanManageCourse_(s, payload.id); updateRowById_('Courses', payload.id, course); }
  else { appendRow_('Courses', course); }
  audit_(s, payload.id ? 'update' : 'create', 'course', course.id, 'Masterclass: ' + course.title + ' · ' + course.status);
  return { ok: true, course: course };
}

function adminDeleteCourse(token, courseId) {
  var s = requireManager_(token);
  var course = assertCanManageCourse_(s, courseId);
  var archived = String(course.status || '').toLowerCase() === 'archived';
  var nextStatus = archived ? (course.archived_from || 'draft') : 'archived';
  updateRowById_('Courses', courseId, { status: nextStatus, archived_from: archived ? '' : (course.status || 'draft'), updated_at: nowIso_() });
  audit_(s, archived ? 'restore' : 'archive', 'course', courseId, archived ? 'Masterclass restaurada.' : 'Masterclass archivada; registros y accesos históricos conservados.');
  return { ok: true, archived: !archived, status: nextStatus };
}

function adminSaveModule(token, payload) {
  var s = requireManager_(token);
  assertCanManageCourse_(s, payload.course_id);
  if (payload.id) { var oldMod = findRow_('Modules', 'id', payload.id); if (!oldMod || String(oldMod.course_id) !== String(payload.course_id)) throw new Error('El módulo que intentas editar no pertenece a esta masterclass.'); }
  var mod = {
    id: payload.id || newId_('m'),
    course_id: String(payload.course_id),
    title: String(payload.title || '').trim(),
    description: String(payload.description || '').trim(),
    order_index: Number(payload.order_index || nextOrder_('Modules', 'order_index', function (r) { return String(r.course_id) === String(payload.course_id); })),
    status: String(payload.status || (payload.id && findRow_('Modules', 'id', payload.id).status) || 'active')
  };
  if (!mod.title) throw new Error('El título del módulo es obligatorio.');
  if (['active', 'archived'].indexOf(mod.status) === -1) throw new Error('Estado de módulo no válido.');
  if (payload.id) updateRowById_('Modules', payload.id, mod); else appendRow_('Modules', mod);
  audit_(s, payload.id ? 'update' : 'create', 'module', mod.id, mod.title);
  return { ok: true, module: mod };
}

function adminDeleteModule(token, moduleId) {
  var s = requireManager_(token);
  var mod = findRow_('Modules', 'id', moduleId);
  if (!mod) throw new Error('Módulo no encontrado.');
  assertCanManageCourse_(s, mod.course_id);
  var archived = String(mod.status || '').toLowerCase() === 'archived';
  var nextStatus = archived ? (mod.archived_from || 'active') : 'archived';
  updateRowById_('Modules', moduleId, { status: nextStatus, archived_from: archived ? '' : (mod.status || 'active') });
  rows_('Stages').filter(function (x) { return String(x.module_id) === String(moduleId); }).forEach(function (x) {
    if (!archived && String(x.status || '') !== 'archived') updateRowById_('Stages', x.id, { status: 'archived', archived_from: x.status || 'active' });
    else if (archived && String(x.status || '') === 'archived' && x.archived_from) updateRowById_('Stages', x.id, { status: x.archived_from, archived_from: '' });
  });
  rows_('Sessions').filter(function (x) { return String(x.module_id) === String(moduleId); }).forEach(function (x) {
    if (!archived && String(x.status || '') !== 'archived') updateRowById_('Sessions', x.id, { status: 'archived', archived_from: x.status || 'active' });
    else if (archived && String(x.status || '') === 'archived' && x.archived_from) updateRowById_('Sessions', x.id, { status: x.archived_from, archived_from: '' });
  });
  audit_(s, archived ? 'restore' : 'archive', 'module', moduleId, archived ? 'Módulo y contenido relacionado restaurados.' : 'Módulo y contenido relacionado archivados.');
  return { ok: true, archived: !archived };
}

function adminSaveStage(token, payload) {
  var s = requireManager_(token);
  assertCanManageCourse_(s, payload.course_id);
  var mod = findRow_('Modules', 'id', payload.module_id);
  if (!mod || String(mod.course_id) !== String(payload.course_id)) throw new Error('El módulo no pertenece a esta masterclass.');
  if (payload.id) { var oldStage = findRow_('Stages', 'id', payload.id); if (!oldStage || String(oldStage.course_id) !== String(payload.course_id) || String(oldStage.module_id) !== String(payload.module_id)) throw new Error('La etapa que intentas editar no pertenece a este módulo/masterclass.'); }
  var stage = {
    id: payload.id || newId_('st'),
    course_id: String(payload.course_id),
    module_id: String(payload.module_id),
    title: String(payload.title || '').trim(),
    description: String(payload.description || '').trim(),
    order_index: Number(payload.order_index || nextOrder_('Stages', 'order_index', function (r) { return String(r.module_id) === String(payload.module_id); })),
    status: String(payload.status || (payload.id && findRow_('Stages', 'id', payload.id).status) || 'active')
  };
  if (!stage.title) throw new Error('El título de la etapa es obligatorio.');
  if (['active', 'archived'].indexOf(stage.status) === -1) throw new Error('Estado de etapa no válido.');
  if (payload.id) updateRowById_('Stages', payload.id, stage); else appendRow_('Stages', stage);
  audit_(s, payload.id ? 'update' : 'create', 'stage', stage.id, stage.title);
  return { ok: true, stage: stage };
}

function adminDeleteStage(token, stageId) {
  var s = requireManager_(token);
  var stage = findRow_('Stages', 'id', stageId);
  if (!stage) throw new Error('Etapa no encontrada.');
  assertCanManageCourse_(s, stage.course_id);
  var archived = String(stage.status || '').toLowerCase() === 'archived';
  var nextStatus = archived ? (stage.archived_from || 'active') : 'archived';
  updateRowById_('Stages', stageId, { status: nextStatus, archived_from: archived ? '' : (stage.status || 'active') });
  rows_('Sessions').filter(function (x) { return String(x.stage_id) === String(stageId); }).forEach(function (x) {
    if (!archived && String(x.status || '') !== 'archived') updateRowById_('Sessions', x.id, { status: 'archived', archived_from: x.status || 'active' });
    else if (archived && String(x.status || '') === 'archived' && x.archived_from) updateRowById_('Sessions', x.id, { status: x.archived_from, archived_from: '' });
  });
  audit_(s, archived ? 'restore' : 'archive', 'stage', stageId, archived ? 'Etapa y sesiones relacionadas restauradas.' : 'Etapa y sesiones relacionadas archivadas.');
  return { ok: true, archived: !archived };
}

function adminSaveSession(token, payload) {
  var s = requireManager_(token);
  assertCanManageCourse_(s, payload.course_id);
  var mod = findRow_('Modules', 'id', payload.module_id);
  var stage = findRow_('Stages', 'id', payload.stage_id);
  if (!mod || String(mod.course_id) !== String(payload.course_id)) throw new Error('Selecciona un módulo válido.');
  if (!stage || String(stage.module_id) !== String(mod.id)) throw new Error('La etapa no pertenece al módulo seleccionado.');

  if (payload.id) { var oldSession = findRow_('Sessions', 'id', payload.id); if (!oldSession || String(oldSession.course_id) !== String(payload.course_id) || String(oldSession.module_id) !== String(payload.module_id) || String(oldSession.stage_id) !== String(payload.stage_id)) throw new Error('La sesión que intentas editar no pertenece a esta etapa/masterclass.'); }
  var rawVideo = String(payload.video_url || payload.video_id || '').trim();
  var meta = inspectVideoUrl_(rawVideo);
  var provider = String(payload.video_provider || meta.provider || getConfigValue_('video_provider_default', 'youtube')).toLowerCase();

  var sess = {
    id: payload.id || newId_('ses'),
    course_id: String(payload.course_id),
    module_id: String(mod.id),
    stage_id: String(stage.id),
    title: String(payload.title || '').trim(),
    description: String(payload.description || '').trim(),
    video_provider: provider,
    video_id: meta.video_id,
    video_url: rawVideo ? (provider === meta.provider ? meta.embed_url : rawVideo) : '',
    open_url: rawVideo ? (provider === meta.provider ? meta.open_url : rawVideo) : '',
    duration_min: Number(payload.duration_min || 0),
    material_url: String(payload.material_url || '').trim(),
    order_index: Number(payload.order_index || nextOrder_('Sessions', 'order_index', function (r) { return String(r.stage_id) === String(stage.id); })),
    is_preview: (payload.is_preview === true || String(payload.is_preview).toLowerCase() === 'true'),
    is_final_challenge: (payload.is_final_challenge === true || String(payload.is_final_challenge).toLowerCase() === 'true'),
    status: String(payload.status || (payload.id && findRow_('Sessions', 'id', payload.id).status) || 'active')
  };
  if (!sess.title) throw new Error('El título de la sesión es obligatorio.');
  if (['active', 'archived'].indexOf(sess.status) === -1) throw new Error('Estado de sesión no válido.');
  if (sess.is_final_challenge && rows_('Sessions').some(function (r) { return String(r.course_id) === String(sess.course_id) && String(r.id) !== String(sess.id) && String(r.is_final_challenge).toLowerCase() === 'true' && String(r.status || 'active') !== 'archived'; })) throw new Error('Cada masterclass puede tener un solo reto final de graduación.');
  if (payload.id) updateRowById_('Sessions', payload.id, sess); else appendRow_('Sessions', sess);
  audit_(s, payload.id ? 'update' : 'create', 'session', sess.id, sess.title);
  return { ok: true, session: sess, player: buildPlayer_(sess) };
}

function adminDeleteSession(token, sessionId) {
  var s = requireManager_(token);
  var sess = findRow_('Sessions', 'id', sessionId);
  if (!sess) throw new Error('Sesión no encontrada.');
  assertCanManageCourse_(s, sess.course_id);
  var archived = String(sess.status || '').toLowerCase() === 'archived';
  updateRowById_('Sessions', sessionId, { status: archived ? 'active' : 'archived' });
  audit_(s, archived ? 'restore' : 'archive', 'session', sessionId, archived ? 'Sesión restaurada.' : 'Sesión archivada; progreso y notas conservados.');
  return { ok: true, archived: !archived };
}

/* ============================== Inscripciones / Pagos ============================== */

function getActiveEnrollment_(userId, courseId) {
  return rows_('Enrollments').find(function (e) {
    return String(e.user_id) === String(userId) && String(e.course_id) === String(courseId) &&
      ['active', 'completed'].indexOf(String(e.status).toLowerCase()) !== -1;
  }) || null;
}

function adminSaveEnrollment(token, payload) {
  var s = requireManager_(token);
  assertCanManageCourse_(s, payload.course_id);

  var user = payload.user_id ? findRow_('Users', 'id', payload.user_id) : findUserByEmail_(payload.student_email);
  if (!user && payload.student_email) {
    throw new Error('La alumna debe crear primero su cuenta desde la página de registro. Luego podrás inscribirla con su correo.');
  }
  if (!user) throw new Error('Indica el correo o ID de la alumna.');
  if (user.role !== 'student') throw new Error('Ese usuario no es estudiante.');
  var cohortId = String(payload.cohort_id || '').trim();
  if (cohortId) {
    var cohort = findRow_('Cohorts', 'id', cohortId);
    if (!cohort || String(cohort.course_id) !== String(payload.course_id) || String(cohort.status) === 'archived') throw new Error('El grupo seleccionado no pertenece a esta masterclass o está archivado.');
  }

  var status = String(payload.status || 'active').toLowerCase();
  if (['pending', 'active', 'completed', 'cancelled'].indexOf(status) === -1) throw new Error('Estado de inscripción no válido.');

  var existing = rows_('Enrollments').find(function (e) {
    return String(e.user_id) === String(user.id) && String(e.course_id) === String(payload.course_id);
  });
  var enrollmentCourse = findRow_('Courses', 'id', payload.course_id);
  if (!enrollmentCourse) throw new Error('No se encontró la masterclass.');
  if (status === 'active' && String(enrollmentCourse.status || '').toLowerCase() === 'archived' && (!existing || ['active', 'completed'].indexOf(String(existing.status)) === -1)) throw new Error('Restaura la masterclass antes de reactivar o crear accesos nuevos.');
  var enrollment;
  if (existing) {
    enrollment = {
      id: existing.id, user_id: user.id, student_email: user.email,
      course_id: String(payload.course_id), status: status,
      payment_method: payload.payment_method || existing.payment_method || 'manual',
      payment_ref: payload.payment_ref !== undefined ? String(payload.payment_ref) : (existing.payment_ref || ''),
      enrolled_at: existing.enrolled_at || nowIso_(),
      completed_at: status === 'completed' ? (existing.completed_at || nowIso_()) : '',
      cancelled_at: status === 'cancelled' ? nowIso_() : '',
      cohort_id: payload.cohort_id !== undefined ? cohortId : (existing.cohort_id || '')
    };
    updateRowById_('Enrollments', existing.id, enrollment);
  } else {
    if (status === 'active' && getActiveEnrollment_(user.id, payload.course_id)) {
      throw new Error('Esta alumna ya tiene acceso activo a la masterclass.');
    }
    enrollment = {
      id: newId_('en'), user_id: user.id, student_email: user.email,
      course_id: String(payload.course_id), status: status,
      payment_method: String(payload.payment_method || 'manual'),
      payment_ref: String(payload.payment_ref || ''),
      enrolled_at: nowIso_(), completed_at: status === 'completed' ? nowIso_() : '',
      cancelled_at: status === 'cancelled' ? nowIso_() : '',
      cohort_id: cohortId
    };
    appendRow_('Enrollments', enrollment);
  }

  var driveSynced = syncDriveAccessForEnrollment_(enrollment, status === 'active' || status === 'completed');
  if ((status === 'active' || status === 'completed') && (!existing || String(existing.status) !== status)) {
    var courseName = String((findRow_('Courses', 'id', enrollment.course_id) || {}).title || '');
    notifyUser_(user.id, 'enrollment', 'Tu acceso está listo', 'Ya puedes entrar a la masterclass ' + courseName + '.', 'student.html', true);
  }
  audit_(s, 'save', 'enrollment', enrollment.id, 'Inscripción de ' + user.email + ' actualizada a ' + status + '.');
  return { ok: true, enrollment: enrollment, drive_access_synced: driveSynced, student: publicUser_(user) };
}

function adminSaveCohort(token, payload) {
  var s = requireManager_(token), p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var id = String(p.id || '').trim();
  var name = String(p.name || '').trim();
  assertCanManageCourse_(s, courseId);
  if (name.length < 2 || name.length > 120) throw new Error('El nombre del grupo debe tener entre 2 y 120 caracteres.');
  var data = { course_id: courseId, name: name, starts_at: String(p.starts_at || '').trim(), ends_at: String(p.ends_at || '').trim(), status: String(p.status || 'active') === 'archived' ? 'archived' : 'active' };
  if (data.starts_at && data.ends_at && data.ends_at < data.starts_at) throw new Error('La fecha de cierre debe ser igual o posterior al inicio.');
  if (id) {
    var old = findRow_('Cohorts', 'id', id);
    if (!old || String(old.course_id) !== courseId) throw new Error('No se encontró el grupo de esta masterclass.');
    updateRowById_('Cohorts', id, data);
  } else { data.id = newId_('cohort'); data.created_at = nowIso_(); data.created_by = s.id; appendRow_('Cohorts', data); id = data.id; }
  audit_(s, 'save', 'cohort', id, 'Grupo de formación: ' + name);
  return { ok: true, cohort: findRow_('Cohorts', 'id', id) };
}

function adminArchiveCohort(token, payload) {
  var s = requireManager_(token), id = String(payload && payload.id || '').trim();
  var cohort = findRow_('Cohorts', 'id', id);
  if (!cohort) throw new Error('No se encontró el grupo.');
  assertCanManageCourse_(s, cohort.course_id);
  var archived = String(cohort.status) !== 'archived';
  updateRowById_('Cohorts', id, { status: archived ? 'archived' : 'active' });
  audit_(s, archived ? 'archive' : 'restore', 'cohort', id, cohort.name);
  return { ok: true, archived: archived };
}

function adminDeleteEnrollment(token, enrollmentId) {
  var s = requireManager_(token);
  var e = findRow_('Enrollments', 'id', enrollmentId);
  if (!e) throw new Error('Inscripción no encontrada.');
  assertCanManageCourse_(s, e.course_id);
  syncDriveAccessForEnrollment_(e, false);
  updateRowById_('Enrollments', enrollmentId, { status: 'cancelled', cancelled_at: nowIso_() });
  audit_(s, 'cancel', 'enrollment', enrollmentId, 'Inscripción cancelada; historial conservado y permisos de Drive sincronizados.');
  return { ok: true, status: 'cancelled' };
}

function adminSyncDriveAccess(token, courseId) {
  var s = requireManager_(token);
  assertCanManageCourse_(s, courseId);
  var list = rows_('Enrollments').filter(function (e) {
    return String(e.course_id) === String(courseId) && ['active', 'completed'].indexOf(String(e.status)) !== -1;
  });
  var total = 0;
  list.forEach(function (e) { total += syncDriveAccessForEnrollment_(e, true); });
  return { ok: true, enrollments: list.length, drive_files_synced: total };
}

/* ============================== Progreso de clases ============================== */

function calculateProgress_(userId, courseId) {
  return progressByEnrollment_([{ user_id: userId, course_id: courseId }])[String(userId) + '|' + String(courseId)];
}

function progressByEnrollment_(enrollments) {
  var requested = {};
  (enrollments || []).forEach(function (e) { requested[String(e.user_id) + '|' + String(e.course_id)] = { user_id: String(e.user_id), course_id: String(e.course_id) }; });
  var sessions = rows_('Sessions').filter(function (s) { return String(s.status || 'active') !== 'archived' && Object.keys(requested).some(function (key) { return requested[key].course_id === String(s.course_id); }); });
  var activeSession = {};
  var byCourse = {};
  sessions.forEach(function (s) {
    activeSession[String(s.id)] = true;
    var cid = String(s.course_id); byCourse[cid] = (byCourse[cid] || 0) + 1;
  });
  var completed = {};
  rows_('Progress').forEach(function (p) {
    var key = String(p.user_id) + '|' + String(p.course_id);
    if (requested[key] && activeSession[String(p.session_id)] && (p.completed === true || String(p.completed).toLowerCase() === 'true')) {
      if (!completed[key]) completed[key] = {};
      completed[key][String(p.session_id)] = true;
    }
  });
  var out = {};
  Object.keys(requested).forEach(function (key) {
    var total = byCourse[requested[key].course_id] || 0;
    var done = Object.keys(completed[key] || {}).length;
    out[key] = { completed: done, total: total, percent: total ? Math.round(done / total * 100) : 0, by_module: {} };
  });
  return out;
}

function setSessionProgress(token, payload) {
  var s = session_(token, ['student', 'instructor', 'admin']);
  var sess = findRow_('Sessions', 'id', payload.session_id);
  if (!sess) throw new Error('Sesión no encontrada.');
  var userId = s.role === 'student' ? s.id : (payload.user_id || s.id);
  if (s.role !== 'student') {
    assertCanManageCourse_(s, sess.course_id);
    if (!getActiveEnrollment_(userId, sess.course_id)) throw new Error('La alumna no tiene una inscripción activa en esta masterclass.');
  }
  if (s.role === 'student' && !getActiveEnrollment_(userId, sess.course_id)) {
    throw new Error('No tienes acceso activo a esta masterclass.');
  }
  var courseId = String(sess.course_id);
  var existing = rows_('Progress').find(function (p) {
    return String(p.user_id) === String(userId) && String(p.session_id) === String(sess.id);
  });
  var completed = payload.completed === undefined ? true : (payload.completed === true || String(payload.completed).toLowerCase() === 'true');
  var row = {
    id: existing ? existing.id : newId_('pr'),
    user_id: String(userId), course_id: courseId, session_id: String(sess.id),
    completed: completed, completed_at: completed ? nowIso_() : ''
  };
  if (existing) updateRowById_('Progress', existing.id, row); else appendRow_('Progress', row);

  var progress = calculateProgress_(userId, courseId);
  var enrollment = rows_('Enrollments').find(function (e) {
    return String(e.user_id) === String(userId) && String(e.course_id) === courseId;
  });
  if (enrollment && progress.total > 0 && progress.percent === 100 && enrollment.status !== 'completed') {
    updateRowById_('Enrollments', enrollment.id, { status: 'completed', completed_at: nowIso_() });
  }
  return {
    ok: true,
    progress: progress,
    certificate: getCertificateByUserCourse_(userId, courseId)
  };
}

function markSessionComplete(token, payload) {
  payload.completed = true;
  return setSessionProgress(token, payload);
}

/* ============================== Panel Estudiante ============================== */

function getStudentDashboard(token) {
  var s = session_(token, ['student']);
  ensureStudentNotesSheet_();
  ensurePracticeSubmissionsSheet_();
  var user = findRow_('Users', 'id', s.id);
  if (!user) throw new Error('Usuario no encontrado.');
  var courses = rows_('Courses');
  var progressRows = rows_('Progress');
  var doneMap = {};
  progressRows.forEach(function (p) {
    if (String(p.user_id) === String(user.id) && (p.completed === true || String(p.completed).toLowerCase() === 'true')) {
      doneMap[String(p.session_id)] = p.completed_at;
    }
  });

  var enrollments = rows_('Enrollments').filter(function (e) {
    return String(e.user_id) === String(user.id) && ['active', 'completed'].indexOf(String(e.status).toLowerCase()) !== -1;
  });
  var studentProgressMap = progressByEnrollment_(enrollments);

  var myCourses = enrollments.map(function (en) {
    var course = courses.find(function (c) { return String(c.id) === String(en.course_id); });
    if (!course) return null;
    var tree = getCourseTree_(course.id, false);
    // inyectar progreso por sesión
    tree.flat.forEach(function (ses) { ses.completed = !!doneMap[String(ses.id)]; ses.completed_at = doneMap[String(ses.id)] || ''; });
    tree.modules.forEach(function (m) {
      m.stages.forEach(function (st) {
        st.sessions.forEach(function (ses) { ses.completed = !!doneMap[String(ses.id)]; ses.completed_at = doneMap[String(ses.id)] || ''; });
      });
    });
    var progress = studentProgressMap[String(user.id) + '|' + String(course.id)] || { completed: 0, total: 0, percent: 0 };
    var cert = getCertificateByUserCourse_(user.id, course.id);
    return {
      id: course.id, title: course.title, subtitle: course.subtitle, description: course.description,
      image_url: course.cover_url, cover_url: course.cover_url, level: course.level, category: course.category,
      enrollment_status: en.status, enrolled_at: en.enrolled_at,
      progress: { completed: progress.completed, total: progress.total, percent: progress.percent },
      modules: tree.modules,
      lessons: tree.flat, // compatibilidad con student.html anterior
      certificate: cert
    };
  }).filter(Boolean);
  var allCourses = rows_('Courses');
  var courseMap = {};
  allCourses.forEach(function (c) { courseMap[String(c.id)] = c; });
  var myEnrolls = rows_('Enrollments').filter(function (e) {
    return String(e.user_id) === String(user.id) || normalizeEmail_(e.student_email) === normalizeEmail_(user.email);
  });
  var paymentsOut = myEnrolls.map(function (e) {
    var c = courseMap[String(e.course_id)] || {};
    return {
      id: e.id, course_id: e.course_id, course_title: c.title || e.course_id,
      price_usd: Number(c.price_usd || 0), payment_method: e.payment_method || 'manual',
      payment_ref: e.payment_ref || '', enrolled_at: e.enrolled_at || '', status: e.status || 'pending'
    };
  });
  var availableCourses = allCourses.filter(function (c) { return String(c.status || '').toLowerCase() === 'published'; })
    .map(function (c) {
      return { id: c.id, title: c.title, subtitle: c.subtitle || '', category: c.category || '', price_usd: Number(c.price_usd || 0), status: c.status };
    });
  var myReqs = (typeof safeRows_ === 'function' ? safeRows_('AccountRequests') : rows_('AccountRequests')).filter(function (r) {
    return String(r.user_id) === String(user.id) || normalizeEmail_(r.student_email) === normalizeEmail_(user.email);
  }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  var myCourseIds = {};
  myCourses.forEach(function (c) { myCourseIds[String(c.id)] = true; });
  var studentNotes = rows_('StudentNotes').filter(function (n) {
    return String(n.user_id) === String(user.id) && myCourseIds[String(n.course_id)];
  });
  var sessionTitleMap = {};
  rows_('Sessions').forEach(function (sessRow) { sessionTitleMap[String(sessRow.id)] = String(sessRow.title || ''); });
  var practiceSubmissions = rows_('PracticeSubmissions').filter(function (r) {
    return String(r.user_id) === String(user.id) && myCourseIds[String(r.course_id)];
  }).map(function (r) { return Object.assign({}, r, { course_title: (courseMap[String(r.course_id)] || {}).title || '', session_title: sessionTitleMap[String(r.session_id)] || '' }); })
    .sort(function (a, b) { return String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')); });
  var cohortIds = {};
  enrollments.forEach(function (e) { if (e.cohort_id) cohortIds[String(e.cohort_id)] = true; });
  var cohorts = safeRows_('Cohorts').filter(function (c) { return cohortIds[String(c.id)] && String(c.status) !== 'archived'; });
  var skillAssessments = safeRows_('SkillAssessments').filter(function (a) { return String(a.user_id) === String(user.id); });
  var hasPublicPortfolioWork = practiceSubmissions.some(function (r) { return String(r.status) === 'approved' && (r.portfolio_visible === true || String(r.portfolio_visible).toLowerCase() === 'true'); });
  var portfolioUrl = user.portfolio_code && hasPublicPortfolioWork ? ScriptApp.getService().getUrl() + '?page=portfolio&code=' + encodeURIComponent(user.portfolio_code) : '';
  return { ok: true, student: publicUser_(user), courses: myCourses, payments: paymentsOut, available_courses: availableCourses, requests: myReqs, student_notes: studentNotes, practice_submissions: practiceSubmissions, cohorts: cohorts, skill_assessments: skillAssessments, skill_passport: skillPassport_(user.id), portfolio_url: portfolioUrl, notifications: notificationsFor_(user.id) };
}

function ensureStudentNotesSheet_() {
  return ensureSheet_('StudentNotes', SCHEMA.StudentNotes);
}

function ensurePracticeSubmissionsSheet_() {
  return ensureSheet_('PracticeSubmissions', SCHEMA.PracticeSubmissions);
}

function saveStudentNotes(token, payload) {
  var sess = session_(token, ['student']);
  var p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var sessionId = String(p.session_id || '').trim();
  if (!courseId || !sessionId) throw new Error('Falta la masterclass o la sesión de estas notas.');
  var lesson = findRow_('Sessions', 'id', sessionId);
  if (!lesson || String(lesson.course_id) !== courseId) throw new Error('La sesión no pertenece a esta masterclass.');
  if (!getActiveEnrollment_(sess.id, courseId)) throw new Error('Necesitas una inscripción activa o completada para guardar notas.');
  var notes = String(p.notes || '').slice(0, 10000);
  var checklist = p.checklist || [];
  if (typeof checklist === 'string') {
    try { checklist = JSON.parse(checklist); } catch (e) { checklist = []; }
  }
  if (!Array.isArray(checklist)) checklist = [];
  checklist = checklist.slice(0, 80).map(function (item) {
    return { text: String((item && item.text) || '').trim().slice(0, 80), done: !!(item && item.done) };
  }).filter(function (item) { return !!item.text; });
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ensureStudentNotesSheet_();
    var existing = rows_('StudentNotes').find(function (r) {
      return String(r.user_id) === String(sess.id) && String(r.session_id) === sessionId;
    });
    var record = {
      user_id: sess.id,
      course_id: courseId,
      session_id: sessionId,
      notes: notes,
      checklist_json: JSON.stringify(checklist),
      updated_at: nowIso_()
    };
    if (existing) updateRowById_('StudentNotes', existing.id, record);
    else { record.id = newId_('note'); appendRow_('StudentNotes', record); }
    return { ok: true, note: existing ? findRow_('StudentNotes', 'id', existing.id) : record };
  } finally {
    lock.releaseLock();
  }
}

function submitPractice(token, payload) {
  var sess = session_(token, ['student']);
  ensurePracticeSubmissionsSheet_();
  var p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var sessionId = String(p.session_id || '').trim();
  var note = String(p.note || '').trim().slice(0, 1500);
  var mime = String(p.photo_mime || '').toLowerCase();
  var b64 = String(p.photo_base64 || '').trim();
  if (!courseId || !sessionId) throw new Error('Falta la masterclass o la clase de esta práctica.');
  var lesson = findRow_('Sessions', 'id', sessionId);
  if (!lesson || String(lesson.course_id) !== courseId) throw new Error('La sesión no pertenece a esta masterclass.');
  if (!getActiveEnrollment_(sess.id, courseId)) throw new Error('Necesitas una inscripción activa o completada para enviar tu práctica.');
  if (!b64) throw new Error('Adjunta una foto de tu práctica.');
  if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) === -1) throw new Error('La foto debe ser JPG, PNG o WebP.');
  if (b64.length > 3800000) throw new Error('La foto es demasiado pesada. Reduce su tamaño e inténtalo de nuevo.');
  var bytes;
  try { bytes = Utilities.base64Decode(b64); } catch (e) { throw new Error('No se pudo leer la foto. Vuelve a seleccionarla.'); }
  if (bytes.length > 2800000) throw new Error('La foto supera el límite de 2.8 MB después de comprimirla.');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var latest = rows_('PracticeSubmissions').filter(function (r) {
      return String(r.user_id) === String(sess.id) && String(r.session_id) === sessionId;
    }).sort(function (a, b) { return String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')); })[0];
    if (latest && String(latest.status) === 'submitted') throw new Error('Tu práctica ya está enviada y espera revisión.');
    if (latest && String(latest.status) === 'approved') throw new Error('Tu práctica ya fue aprobada.');
    var props = PropertiesService.getScriptProperties();
    var folderId = props.getProperty('DRIVE_PRACTICE_FOLDER_ID');
    var folder = folderId ? DriveApp.getFolderById(folderId) : getOrCreateFolder_('Entregas', getOrCreateFolder_('Lune Nailss Spa'));
    var safeName = ('practica_' + sess.id + '_' + sessionId + '_' + Date.now() + '.jpg').replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 150);
    var file = folder.createFile(Utilities.newBlob(bytes, mime, safeName));
    file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.VIEW);
    var record = {
      id: newId_('practice'), user_id: sess.id, student_name: sess.name,
      student_email: sess.email, course_id: courseId, session_id: sessionId,
      note: note, photo_file_id: file.getId(), status: 'submitted', feedback: '',
      submitted_at: nowIso_(), reviewed_at: '', reviewed_by: '', updated_at: nowIso_()
    };
    appendRow_('PracticeSubmissions', record);
    return { ok: true, submission: record };
  } finally {
    lock.releaseLock();
  }
}

function getPracticePhoto(token, payload) {
  var sess = session_(token, ['student', 'admin', 'instructor']);
  var submissionId = String((payload && payload.submission_id) || '').trim();
  if (!submissionId) throw new Error('Falta el id de la entrega.');
  ensurePracticeSubmissionsSheet_();
  var submission = findRow_('PracticeSubmissions', 'id', submissionId);
  if (!submission) throw new Error('No se encontró la entrega.');
  if (sess.role === 'student') {
    if (String(submission.user_id) !== String(sess.id) || !getActiveEnrollment_(sess.id, String(submission.course_id))) throw new Error('No tienes permiso para ver esta foto.');
  } else {
    assertCanManageCourse_(sess, String(submission.course_id));
  }
  if (!submission.photo_file_id) throw new Error('Esta entrega no tiene una foto guardada.');
  var file = DriveApp.getFileById(String(submission.photo_file_id));
  var blob = file.getBlob();
  var mime = blob.getContentType() || 'image/jpeg';
  if (mime.indexOf('image/') !== 0) throw new Error('El archivo de esta entrega no es una imagen válida.');
  return { ok: true, data_url: 'data:' + mime + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

function adminReviewPractice(token, payload) {
  var sess = requireManager_(token);
  var p = payload || {};
  var submissionId = String(p.submission_id || '').trim();
  var decision = String(p.decision || '').trim();
  var feedback = String(p.feedback || '').trim().slice(0, 2000);
  if (!submissionId) throw new Error('Falta el id de la entrega.');
  if (['approved', 'needs_revision'].indexOf(decision) === -1) throw new Error('Elige si apruebas la práctica o solicitas una corrección.');
  if (decision === 'needs_revision' && !feedback) throw new Error('Escribe qué debe corregir la alumna.');
  ensurePracticeSubmissionsSheet_();
  var submission = findRow_('PracticeSubmissions', 'id', submissionId);
  if (!submission) throw new Error('No se encontró la entrega.');
  assertCanManageCourse_(sess, String(submission.course_id));
  var annotations = Array.isArray(p.annotations) ? p.annotations : [];
  if (annotations.length > 24) throw new Error('Una práctica puede tener hasta 24 marcas.');
  annotations = annotations.map(function (a) {
    var x = Number(a && a.x), y = Number(a && a.y), text = String(a && a.text || '').trim().slice(0, 240);
    if (isNaN(x) || isNaN(y) || x < 0 || x > 100 || y < 0 || y > 100 || !text) throw new Error('Hay una marca de foto incompleta o fuera de lugar.');
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, text: text };
  });

  var rubric = safeRows_('SkillRubrics').find(function (r) { return String(r.course_id) === String(submission.course_id) && (r.active === true || String(r.active).toLowerCase() === 'true'); });
  var assessmentData = null;
  if (rubric) {
    var criteria = []; try { criteria = JSON.parse(String(rubric.criteria_json || '[]')); } catch (e) {}
    var suppliedScores = Array.isArray(p.scores) ? p.scores : [];
    if (!criteria.length || suppliedScores.length !== criteria.length) throw new Error('Completa la calificación de cada criterio de la rúbrica.');
    var scoreMap = {};
    suppliedScores.forEach(function (x) { scoreMap[String(x.name || '')] = Number(x.score); });
    var scored = criteria.map(function (c) {
      var score = scoreMap[String(c.name)];
      if (isNaN(score) || score < 1 || score > 5 || Math.floor(score) !== score) throw new Error('Cada criterio debe tener una calificación entre 1 y 5.');
      return { name: c.name, score: score, max_score: 5 };
    });
    var pct = Math.round(scored.reduce(function (sum, c) { return sum + c.score / c.max_score * 100; }, 0) / scored.length);
    assessmentData = { rubric_id: rubric.id, scores_json: JSON.stringify(scored), score_percent: pct };
  }

  updateRowById_('PracticeSubmissions', submissionId, {
    status: decision, feedback: feedback, annotation_json: JSON.stringify(annotations), reviewed_at: nowIso_(), reviewed_by: sess.id, updated_at: nowIso_()
  });
  if (assessmentData) {
    var oldAssessment = safeRows_('SkillAssessments').find(function (a) { return String(a.submission_id) === submissionId; });
    var assessment = { submission_id: submissionId, user_id: submission.user_id, course_id: submission.course_id, session_id: submission.session_id, rubric_id: assessmentData.rubric_id, scores_json: assessmentData.scores_json, score_percent: assessmentData.score_percent, feedback: feedback, evaluated_by: sess.id, evaluated_at: nowIso_() };
    if (oldAssessment) updateRowById_('SkillAssessments', oldAssessment.id, assessment);
    else { assessment.id = newId_('skill'); appendRow_('SkillAssessments', assessment); }
  }
  notifyUser_(submission.user_id, 'practice', decision === 'approved' ? 'Tu práctica fue aprobada' : 'Tu práctica necesita ajustes', feedback || (decision === 'approved' ? 'Tu instructora aprobó tu práctica.' : 'Entra a tu panel para revisar la retroalimentación.'), 'student.html', true);
  audit_(sess, 'review', 'practice', submissionId, 'Práctica evaluada: ' + decision);
  return { ok: true, submission: findRow_('PracticeSubmissions', 'id', submissionId) };
}
/* ============================== Panel Admin / Instructor ============================== */

/* ============================== Agenda: masterclasses en vivo y avisos ============================== */

function ensureAnnouncementsSheet_() {
  ensureSheet_('Announcements', SCHEMA.Announcements);
}

function safePublicLink_(raw) {
  var url = String(raw || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) throw new Error('El enlace debe comenzar con https:// o http://');
  if (/drive\.google\.com/i.test(url)) throw new Error('Usa un enlace de reunión o YouTube Live, no un archivo de Drive.');
  return url;
}

function announcementOrderKey_(a, now) {
  var t = a.event_at ? new Date(String(a.event_at).replace(' ', 'T')).getTime() : NaN;
  return { time: isNaN(t) ? 0 : t, upcoming: a.type === 'live' && !isNaN(t) && t >= now };
}

function sortAnnouncements_(items) {
  var now = Date.now() - 24 * 60 * 60 * 1000;
  return items.sort(function (a, b) {
    var ka = announcementOrderKey_(a, now), kb = announcementOrderKey_(b, now);
    if (ka.upcoming && kb.upcoming) return ka.time - kb.time;
    if (ka.upcoming) return -1;
    if (kb.upcoming) return 1;
    return String(b.created_at || b.event_at || '').localeCompare(String(a.created_at || a.event_at || ''));
  }).slice(0, 12);
}

function getPublicAnnouncements() {
  ensureAnnouncementsSheet_();
  var publishedTitles = {};
  rows_('Courses').forEach(function (c) {
    if (String(c.status || '').toLowerCase() === 'published') publishedTitles[String(c.id)] = String(c.title || '').trim();
  });
  var list = rows_('Announcements').filter(function (a) {
    if (String(a.status || '').toLowerCase() !== 'published') return false;
    var cid = String(a.course_id || '').trim();
    return !cid || !!publishedTitles[cid];
  }).map(function (a) {
    var cid = String(a.course_id || '').trim();
    return {
      id: a.id,
      title: String(a.title || '').trim(),
      type: String(a.type || 'aviso') === 'live' ? 'live' : 'aviso',
      summary: String(a.summary || '').trim(),
      body: String(a.body || '').trim(),
      event_at: String(a.event_at || '').trim(),
      duration_min: Math.max(0, Number(a.duration_min || 0) || 0),
      course_title: publishedTitles[cid] || '',
      created_at: String(a.created_at || '').trim()
    };
  });
  return { ok: true, announcements: sortAnnouncements_(list) };
}

function getStudentLiveSessions(token) {
  var s = session_(token, ['student']);
  ensureAnnouncementsSheet_();
  var enrollments = rows_('Enrollments').filter(function (e) {
    return String(e.user_id) === String(s.id) && ['active', 'completed'].indexOf(String(e.status || '').toLowerCase()) !== -1;
  });
  var paidCourseIds = {};
  var courseTitles = {};
  rows_('Courses').forEach(function (c) { courseTitles[String(c.id)] = String(c.title || '').trim(); });
  enrollments.forEach(function (e) { paidCourseIds[String(e.course_id)] = true; });
  var list = rows_('Announcements').filter(function (a) {
    if (String(a.status || '').toLowerCase() !== 'published' || String(a.type || '') !== 'live') return false;
    var cid = String(a.course_id || '').trim();
    return cid ? !!paidCourseIds[cid] : enrollments.length > 0;
  }).map(function (a) {
    var cid = String(a.course_id || '').trim();
    var meetingUrl = '';
    try { meetingUrl = safePublicLink_(a.meeting_url); } catch (e) { meetingUrl = ''; }
    return {
      id: a.id,
      title: String(a.title || '').trim(),
      type: 'live',
      summary: String(a.summary || '').trim(),
      body: String(a.body || '').trim(),
      event_at: String(a.event_at || '').trim(),
      duration_min: Math.max(0, Number(a.duration_min || 0) || 0),
      meeting_url: meetingUrl,
      course_title: courseTitles[cid] || '',
      created_at: String(a.created_at || '').trim()
    };
  });
  return { ok: true, live_sessions: sortAnnouncements_(list), has_enrollment: enrollments.length > 0 };
}

function adminSaveAnnouncement(token, payload) {
  var s = requireManager_(token);
  ensureAnnouncementsSheet_();
  var p = payload || {};
  var id = String(p.id || '').trim();
  var title = String(p.title || '').trim();
  var summary = String(p.summary || '').trim();
  var type = String(p.type || 'aviso') === 'live' ? 'live' : 'aviso';
  var status = String(p.status || 'published').toLowerCase() === 'draft' ? 'draft' : 'published';
  var eventAt = String(p.event_at || '').trim();
  var duration = Math.max(0, Math.min(600, Math.round(Number(p.duration_min || 0) || 0)));
  var courseId = String(p.course_id || '').trim();
  if (title.length < 3) throw new Error('Escribe un título de al menos 3 caracteres.');
  if (!summary) throw new Error('Escribe un resumen para la publicación.');
  if (type === 'live' && !eventAt) throw new Error('Indica la fecha y hora de la masterclass en vivo.');
  if (courseId) assertCanManageCourse_(s, courseId);
  var old = id ? findRow_('Announcements', 'id', id) : null;
  if (id && !old) throw new Error('No se encontró la publicación.');
  if (old && old.course_id) assertCanManageCourse_(s, String(old.course_id));
  var data = {
    title: title,
    type: type,
    summary: summary,
    body: String(p.body || '').trim(),
    event_at: type === 'live' ? eventAt : '',
    duration_min: type === 'live' ? duration : 0,
    meeting_url: type === 'live' ? safePublicLink_(p.meeting_url) : '',
    course_id: type === 'live' ? courseId : '',
    status: status,
    updated_at: nowIso_()
  };
  if (id) {
    updateRowById_('Announcements', id, data);
  } else {
    data.id = newId_('an');
    data.created_at = data.updated_at;
    data.created_by = s.id;
    appendRow_('Announcements', data);
    id = data.id;
  }
  var becamePublished = status === 'published' && (!old || String(old.status) !== 'published');
  audit_(s, old ? 'update' : 'create', 'announcement', id, 'Publicación: ' + title);
  if (becamePublished) {
    var recipients = rows_('Enrollments').filter(function (en) { return ['active', 'completed'].indexOf(String(en.status || '').toLowerCase()) !== -1 && (!courseId || String(en.course_id) === courseId); });
    var recipientIds = {};
    recipients.forEach(function (en) { if (en.user_id) recipientIds[String(en.user_id)] = true; });
    Object.keys(recipientIds).forEach(function (userId) { notifyUser_(userId, type === 'live' ? 'live' : 'announcement', type === 'live' ? 'Nueva clase en vivo' : 'Nuevo aviso de la academia', title + (summary ? ' · ' + summary : ''), 'student.html', true); });
  }
  return { ok: true, id: id, announcement: findRow_('Announcements', 'id', id) };
}

function adminDeleteAnnouncement(token, payload) {
  var s = requireManager_(token);
  ensureAnnouncementsSheet_();
  var id = String((payload && (payload.id || payload.announcementId)) || '').trim();
  if (!id) throw new Error('Falta el id de la publicación.');
  var row = findRow_('Announcements', 'id', id);
  if (!row) throw new Error('No se encontró la publicación.');
  if (row.course_id) assertCanManageCourse_(s, String(row.course_id));
  deleteRowById_('Announcements', id);
  return { ok: true };
}

/* ============================== Comunidad por masterclass ============================== */

function ensureMessagesSheet_() {
  ensureSheet_('Messages', SCHEMA.Messages);
}

function assertCanUseCourseChat_(sess, courseId, cohortId) {
  var course = findRow_('Courses', 'id', courseId);
  if (!course) throw new Error('No se encontró la masterclass.');
  if (cohortId) {
    var cohort = findRow_('Cohorts', 'id', cohortId);
    if (!cohort || String(cohort.course_id) !== String(courseId) || String(cohort.status) === 'archived') throw new Error('Este grupo no está disponible.');
  }
  if (sess.role === 'student') {
    if (!getActiveEnrollment_(sess.id, courseId)) throw new Error('El chat se habilita para alumnas con inscripción activa o completada.');
    if (cohortId) {
      var enrollment = rows_('Enrollments').find(function (e) { return String(e.user_id) === String(sess.id) && String(e.course_id) === String(courseId) && String(e.cohort_id || '') === String(cohortId); });
      if (!enrollment) throw new Error('No tienes acceso al chat de este grupo.');
    }
  } else {
    assertCanManageCourse_(sess, courseId);
  }
  return course;
}

function getCourseChat(token, payload) {
  var sess = session_(token, ['student', 'admin', 'instructor']);
  var courseId = String((payload && payload.course_id) || '').trim();
  var cohortId = String((payload && payload.cohort_id) || '').trim();
  if (!courseId) throw new Error('Selecciona una masterclass.');
  var course = assertCanUseCourseChat_(sess, courseId, cohortId);
  ensureMessagesSheet_();
  var messages = rows_('Messages').filter(function (m) {
    return String(m.course_id) === courseId && String(m.cohort_id || '') === cohortId;
  }).sort(function (a, b) {
    return String(a.created_at || '').localeCompare(String(b.created_at || ''));
  }).slice(-80).map(function (m) {
    return {
      id: String(m.id || ''),
      course_id: courseId,
      sender_id: String(m.sender_id || ''),
      sender_name: String(m.sender_name || 'Participante'),
      sender_role: String(m.sender_role || 'student'),
      body: m.deleted_at ? 'Mensaje eliminado por moderación.' : String(m.body || ''),
      created_at: String(m.created_at || ''),
      deleted: !!m.deleted_at
    };
  });
  var cohort = cohortId ? findRow_('Cohorts', 'id', cohortId) : null;
  return { ok: true, course_id: courseId, cohort_id: cohortId, course_title: String(course.title || ''), cohort_title: cohort ? String(cohort.name || '') : '', messages: messages, limit: 80 };
}

function sendCourseChatMessage(token, payload) {
  var sess = session_(token, ['student', 'admin', 'instructor']);
  var p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var cohortId = String(p.cohort_id || '').trim();
  var body = String(p.body || '').trim();
  if (!courseId) throw new Error('Selecciona una masterclass.');
  assertCanUseCourseChat_(sess, courseId, cohortId);
  if (!body) throw new Error('Escribe un mensaje antes de enviarlo.');
  if (body.length > 2000) throw new Error('El mensaje no puede superar 2,000 caracteres.');
  var cache = CacheService.getScriptCache();
  var rateKey = 'lune_chat_' + String(sess.id).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 80);
  if (cache.get(rateKey)) throw new Error('Espera un momento antes de enviar otro mensaje.');
  cache.put(rateKey, '1', 2);
  ensureMessagesSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var message = {
      id: newId_('msg'),
      course_id: courseId,
      sender_id: sess.id,
      sender_name: String(sess.name || 'Participante').slice(0, 120),
      sender_role: sess.role,
      body: body,
      created_at: nowIso_(),
      deleted_at: '',
      deleted_by: '',
      cohort_id: cohortId
    };
    appendRow_('Messages', message);
    return { ok: true, message: message };
  } finally {
    lock.releaseLock();
  }
}

function adminDeleteChatMessage(token, payload) {
  var sess = requireManager_(token);
  var messageId = String((payload && payload.message_id) || '').trim();
  if (!messageId) throw new Error('Falta el id del mensaje.');
  ensureMessagesSheet_();
  var message = findRow_('Messages', 'id', messageId);
  if (!message) throw new Error('No se encontró el mensaje.');
  assertCanManageCourse_(sess, String(message.course_id || ''));
  if (!message.deleted_at) updateRowById_('Messages', messageId, { deleted_at: nowIso_(), deleted_by: sess.id });
  return { ok: true };
}

function adminGetDashboard(token) {
  var s = requireManager_(token);
  ensureAnnouncementsSheet_();
  ensurePracticeSubmissionsSheet_();
  var allCourses = rows_('Courses');
  var courses = s.role === 'admin' ? allCourses : allCourses.filter(function (c) { return canManageCourse_(s, c); });
  ensureSkillRubrics_(courses);
  var allowedIds = {};
  courses.forEach(function (c) { allowedIds[String(c.id)] = true; });

  var modules = rows_('Modules').filter(function (r) { return allowedIds[String(r.course_id)]; });
  var stages = rows_('Stages').filter(function (r) { return allowedIds[String(r.course_id)]; });
  var sessions = rows_('Sessions').filter(function (r) { return allowedIds[String(r.course_id)]; })
    .map(function (r) { var pl = buildPlayer_(r); return Object.assign({}, r, { player: pl, video_url: pl.video_url, player_mode: pl.player_mode }); });

  var enrollments = rows_('Enrollments').filter(function (e) { return allowedIds[String(e.course_id)]; });
  var studentIds = {};
  enrollments.forEach(function (e) { studentIds[String(e.user_id)] = true; });

  var users = rows_('Users').map(publicUser_).filter(function (u) {
    return s.role === 'admin' ? true : (u.role === 'student' && studentIds[String(u.id)]);
  });

  var students = users.filter(function (u) { return u.role === 'student'; }); // compatibilidad
  var courseMap = {};
  allCourses.forEach(function (c) { courseMap[String(c.id)] = c.title; });
  var cohortMap = {};
  safeRows_('Cohorts').forEach(function (c) { cohortMap[String(c.id)] = c.name || ''; });
  var userMap = {};
  rows_('Users').forEach(function (u) { userMap[String(u.id)] = u; });

  var progressMap = progressByEnrollment_(enrollments);
  var enrichedEnrollments = enrollments.map(function (e) {
    var u = userMap[String(e.user_id)];
    return Object.assign({}, e, {
      student_email: e.student_email || (u ? u.email : ''),
      student_name: u ? u.name : '',
      course_title: courseMap[String(e.course_id)] || e.course_id,
      cohort_name: cohortMap[String(e.cohort_id || '')] || '',
      progress_percent: (progressMap[String(e.user_id) + '|' + String(e.course_id)] || {}).percent || 0
    });
  }).sort(function (a, b) { return String(b.enrolled_at).localeCompare(String(a.enrolled_at)); });

  var certificates = rows_('Certificates').filter(function (cert) { return allowedIds[String(cert.course_id)]; })
    .map(function (cert) {
      var u = userMap[String(cert.user_id)];
      return Object.assign({}, cert, { student_name: u ? u.name : '', student_email: u ? u.email : '', course_title: courseMap[String(cert.course_id)] || cert.course_id });
    });

  var announcements = rows_('Announcements').filter(function (a) {
    return s.role === 'admin' || !a.course_id || allowedIds[String(a.course_id)];
  });
  var accountRequests = safeRows_('AccountRequests').filter(function (r) {
    return s.role === 'admin' || studentIds[String(r.user_id)];
  }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  var sessionTitles = {};
  rows_('Sessions').forEach(function (r) { sessionTitles[String(r.id)] = String(r.title || 'Clase'); });
  var practiceSubmissions = rows_('PracticeSubmissions').filter(function (r) {
    return !!allowedIds[String(r.course_id)];
  }).map(function (r) {
    return Object.assign({}, r, {
      student_name: r.student_name || (userMap[String(r.user_id)] && userMap[String(r.user_id)].name) || r.student_email || '',
      student_email: r.student_email || (userMap[String(r.user_id)] && userMap[String(r.user_id)].email) || '',
      course_title: courseMap[String(r.course_id)] || r.course_id,
      session_title: sessionTitles[String(r.session_id)] || r.session_id
    });
  }).sort(function (a, b) { return String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')); });
  var cohorts = safeRows_('Cohorts').filter(function (c) { return !!allowedIds[String(c.course_id)]; });
  var skillRubrics = safeRows_('SkillRubrics').filter(function (r) { return !!allowedIds[String(r.course_id)]; });
  var notifications = notificationsFor_(s.id);
  var pendingEnrollments = enrichedEnrollments.filter(function (e) { return String(e.status) === 'pending'; }).length;
  var pendingPractices = practiceSubmissions.filter(function (r) { return String(r.status) === 'submitted'; }).length;
  var upcomingLives = announcements.filter(function (a) { return String(a.type) === 'live' && String(a.status) === 'published' && new Date(String(a.event_at || '').replace(' ', 'T')).getTime() >= Date.now(); }).length;
  var coursesMissingContent = courses.filter(function (c) { return String(c.status) !== 'archived' && !sessions.some(function (ses) { return String(ses.course_id) === String(c.id) && String(ses.status || 'active') !== 'archived'; }); }).map(function (c) { return { id: c.id, title: c.title, reason: 'Sin sesiones activas' }; });
  var cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
  var studentActivity = {};
  rows_('Progress').forEach(function (p) { if (allowedIds[String(p.course_id)] && p.completed_at) studentActivity[String(p.user_id)] = Math.max(studentActivity[String(p.user_id)] || 0, new Date(String(p.completed_at).replace(' ', 'T')).getTime() || 0); });
  rows_('StudentNotes').forEach(function (n) { if (allowedIds[String(n.course_id)] && n.updated_at) studentActivity[String(n.user_id)] = Math.max(studentActivity[String(n.user_id)] || 0, new Date(String(n.updated_at).replace(' ', 'T')).getTime() || 0); });
  var inactiveStudents = students.filter(function (u) { return enrichedEnrollments.some(function (e) { return String(e.user_id) === String(u.id) && ['active', 'completed'].indexOf(String(e.status)) !== -1; }) && (!studentActivity[String(u.id)] || studentActivity[String(u.id)] < cutoff); }).length;

  return {
    ok: true,
    role: s.role,
    session_user: publicUser_(findRow_('Users', 'id', s.id)),
    courses: courses,
    modules: modules,
    stages: stages,
    sessions: sessions,
    lessons: sessions.map(function (l) { return Object.assign({}, l, { order: l.order_index }); }), // compatibilidad
    users: users,
    students: students,
    enrollments: enrichedEnrollments,
    progress: rows_('Progress').filter(function (p) { return allowedIds[String(p.course_id)]; }),
    certificates: certificates,
    account_requests: accountRequests,
    announcements: announcements,
    practice_submissions: practiceSubmissions,
    cohorts: cohorts,
    skill_rubrics: skillRubrics,
    skill_assessments: safeRows_('SkillAssessments').filter(function (a) { return !!allowedIds[String(a.course_id)]; }),
    notifications: notifications,
    audit_log: safeRows_('AuditLog').filter(function (a) { return s.role === 'admin' || String(a.actor_id) === String(s.id); }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); }).slice(0, 100),
    operations: { pending_enrollments: pendingEnrollments, pending_practices: pendingPractices, upcoming_lives: upcomingLives, inactive_students_14d: inactiveStudents, courses_missing_content: coursesMissingContent },
    config: getPublicConfig()
  };
}

/* ============================== Certificados ============================== */

function getCertificateRequirements_(userId, courseId) {
  var enrollment = getActiveEnrollment_(userId, courseId);
  var progress = calculateProgress_(userId, courseId);
  var min = Number(getConfigValue_('certificate_min_progress', 100));
  var finalSessions = rows_('Sessions').filter(function (session) {
    return String(session.course_id) === String(courseId) && String(session.status || 'active') !== 'archived' && String(session.is_final_challenge).toLowerCase() === 'true';
  });
  var finalChallengeRequired = finalSessions.length > 0;
  var finalIds = {}; finalSessions.forEach(function (session) { finalIds[String(session.id)] = true; });
  var finalChallengePassed = !finalChallengeRequired || rows_('PracticeSubmissions').some(function (practice) {
    return String(practice.user_id) === String(userId) && String(practice.course_id) === String(courseId) && finalIds[String(practice.session_id)] && String(practice.status) === 'approved';
  });
  return {
    eligible: !!enrollment && progress.total > 0 && progress.percent >= min && finalChallengePassed,
    enrolled: !!enrollment,
    percent: progress.percent,
    min_percent: min,
    completed: progress.completed,
    total: progress.total,
    final_challenge_required: finalChallengeRequired,
    final_challenge_passed: finalChallengePassed
  };
}

function getCertificateByUserCourse_(userId, courseId) {
  var cert = rows_('Certificates').find(function (c) {
    return String(c.user_id) === String(userId) && String(c.course_id) === String(courseId) &&
      String(c.status).toLowerCase() === 'valid';
  });
  if (!cert) return null;
  return getCertificateByCode_(cert.certificate_code);
}

function getCertificateByCode(code) {
  return getCertificateByCode_(code);
}

function getCertificateByCode_(code) {
  code = String(code || '').trim().toUpperCase();
  if (!code) return null;
  var cert = rows_('Certificates').find(function (c) { return String(c.certificate_code).toUpperCase() === code; });
  if (!cert) return null;
  var user = findRow_('Users', 'id', cert.user_id);
  var course = findRow_('Courses', 'id', cert.course_id);
  var progress = calculateProgress_(cert.user_id, cert.course_id);
  var issuedBy = findRow_('Users', 'id', cert.issued_by);
  return {
    ok: true,
    code: cert.certificate_code,
    status: cert.status,
    issued_at: cert.issued_at,
    issued_by_name: issuedBy ? issuedBy.name : 'Lune Nailss Spa',
    progress_percent: Number(cert.progress_percent || progress.percent),
    student_name: user ? user.name : '',
    course_title: course ? course.title : '',
    course_category: course ? course.category : '',
    course_hours: sessionsMinutes_(cert.course_id),
    verify_url: (ScriptApp.getService().getUrl() || '') + '?page=certificate&code=' + encodeURIComponent(cert.certificate_code)
  };
}

function sessionsMinutes_(courseId) {
  return rows_('Sessions').filter(function (s) { return String(s.course_id) === String(courseId); })
    .reduce(function (a, s) { return a + Number(s.duration_min || 0); }, 0);
}

function adminIssueCertificate(token, payload) {
  var s = requireManager_(token);
  var userId = payload.user_id;
  var courseId = String(payload.course_id || '');
  assertCanManageCourse_(s, courseId);

  var user = findRow_('Users', 'id', userId);
  if (!user || user.role !== 'student') throw new Error('Selecciona una estudiante válida.');
  var existing = getCertificateByUserCourse_(user.id, courseId);
  if (existing) return { ok: true, already_issued: true, certificate: existing };

  var req = getCertificateRequirements_(user.id, courseId);
  if (!req.enrolled) throw new Error('La estudiante no tiene inscripción activa en esta masterclass.');
  if (!req.eligible) {
    if (req.final_challenge_required && !req.final_challenge_passed) throw new Error('El reto final de graduación debe estar aprobado antes de emitir el certificado.');
    throw new Error('Aún no cumple el requisito: ' + req.completed + '/' + req.total + ' sesiones (' + req.percent + '%). Mínimo requerido: ' + req.min_percent + '%.');
  }

  var code = 'LUNE-' + Utilities.formatDate(new Date(), 'UTC', 'yyyy') + '-' + Utilities.getUuid().slice(0, 6).toUpperCase();
  var cert = {
    id: newId_('cert'),
    certificate_code: code,
    user_id: user.id,
    course_id: courseId,
    status: 'valid',
    issued_at: nowIso_(),
    issued_by: s.id,
    progress_percent: req.percent
  };
  appendRow_('Certificates', cert);
  audit_(s, 'issue', 'certificate', cert.id, 'Certificado emitido para ' + user.email + ' en masterclass ' + courseId + '.');
  return { ok: true, certificate: getCertificateByCode_(code) };
}

function adminRevokeCertificate(token, certificateId) {
  var s = requireManager_(token);
  var cert = findRow_('Certificates', 'id', certificateId);
  if (!cert) throw new Error('Certificado no encontrado.');
  assertCanManageCourse_(s, cert.course_id);
  updateRowById_('Certificates', cert.id, { status: 'revoked' });
  audit_(s, 'revoke', 'certificate', cert.id, 'Certificado revocado.');
  return { ok: true };
}

function escapeHtml_(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function cleanInstructorName_(name) {
  var n = String(name || '').replace(/\s*\(admin\)\s*/ig, ' ').replace(/\s+/g, ' ').trim();
  return n || 'Lune Nailss Spa';
}

function formatCertDate_(value) {
  if (!value) return '';
  try {
    if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
      return Utilities.formatDate(value, Session.getScriptTimeZone() || 'America/New_York', 'dd / MM / yyyy');
    }
    var s = String(value).trim();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) return m[3] + ' / ' + m[2] + ' / ' + m[1];
    var d = new Date(s.replace(' ', 'T'));
    if (!isNaN(d.getTime())) {
      return Utilities.formatDate(d, Session.getScriptTimeZone() || 'America/New_York', 'dd / MM / yyyy');
    }
  } catch (e) {}
  return String(value);
}

function certificateHtml_(code) {
  var data = getCertificateByCode_(code);
  var valid = data && String(data.status).toLowerCase() === 'valid';
  var cfg = getConfigMap_();
  var brand = cfg.brand_name || 'Lune Nailss Spa';
  var dateStr = data ? formatCertDate_(data.issued_at) : '';
  var hours = data ? Math.round(Number(data.course_hours || 0) / 6) / 10 : 0;
  var instructor = data ? cleanInstructorName_(data.issued_by_name) : '';

  var inner = valid
    ? '<p class="eyebrow">Certificado de finalización</p>' +
      '<h1>Lune <span>Nailss Spa</span></h1>' +
      '<p class="lead">Se otorga el presente certificado a</p>' +
      '<div class="student">' + escapeHtml_(data.student_name) + '</div>' +
      '<p class="lead">por completar satisfactoriamente la masterclass</p>' +
      '<div class="course">' + escapeHtml_(data.course_title) + '</div>' +
      '<p class="meta">' + escapeHtml_(data.course_category || 'Manicure & Pedicure') +
        (hours > 0 ? ' · ' + hours + ' horas de formación' : '') +
        ' · ' + data.progress_percent + '% de progreso</p>' +
      '<div class="footer-row">' +
        '<div><div class="line"></div><div class="sig">' + escapeHtml_(instructor) + '</div><div class="role">Instructora · ' + escapeHtml_(brand) + '</div></div>' +
        '<div class="seal">✦<small>' + escapeHtml_(data.code) + '</small></div>' +
        '<div style="text-align:right"><div class="line"></div><div class="sig">' + escapeHtml_(dateStr) + '</div><div class="role">Fecha de emisión</div></div>' +
      '</div>' +
      '<p class="verify">Código de verificación: ' + escapeHtml_(data.code) + '</p>'
    : '<h1>Certificado no disponible</h1><p class="lead">El código no existe o fue revocado. Contacta con ' + escapeHtml_(brand) + '.</p>';

  var html = '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Certificado | ' + escapeHtml_(brand) + '</title>' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@300;400;500&display=swap" rel="stylesheet">' +
    '<style>' +
    'body{margin:0;background:#EFE8E0;color:#3F3530;font-family:Inter,sans-serif;padding:32px 16px}' +
    '.sheet{max-width:900px;margin:0 auto;background:#FCF9F5;border:1px solid #E3D7CA;box-shadow:0 20px 60px rgba(63,53,48,.12);padding:56px 64px 44px;position:relative;overflow:hidden}' +
    '.sheet:before{content:"";position:absolute;top:-120px;right:-120px;width:320px;height:320px;border-radius:50%;border:1px solid #E4D5BE}' +
    '.sheet:after{content:"";position:absolute;bottom:-90px;left:-90px;width:220px;height:220px;border-radius:50%;border:1px solid #EDE0CC}' +
    '.moon{width:74px;height:74px;position:relative;margin:0 auto 18px}' +
    '.moon .c{position:absolute;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#FFF9EC,#E7D6B8);top:5px;left:5px}' +
    '.moon .k{position:absolute;width:54px;height:54px;border-radius:50%;background:#FCF9F5;top:0;left:28px}' +
    '.eyebrow{text-align:center;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#A8895B;margin:0 0 14px}' +
    'h1{text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:44px;margin:0 0 26px}h1 span{color:#A8895B}' +
    '.lead{text-align:center;color:#7A6F68;font-size:14px;margin:0 0 10px}' +
    '.student{text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:52px;color:#352D29;border-bottom:1px solid #E3D7CA;padding:6px 24px 14px;max-width:640px;margin:0 auto 26px}' +
    '.course{text-align:center;font-family:"Cormorant Garamond",Georgia,serif;font-size:34px;color:#A8895B;margin-bottom:8px}' +
    '.meta{text-align:center;font-size:12px;color:#8A7F77;letter-spacing:.05em;margin:0 0 54px}' +
    '.footer-row{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;border-top:1px solid #E8DDD3;padding-top:28px}' +
    '.footer-row>div{flex:1}.line{height:1px;background:#C8A97A;margin-bottom:10px}.sig{font-family:"Cormorant Garamond",Georgia,serif;font-size:22px}.role{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#8A7F77;margin-top:4px}' +
    '.seal{text-align:center;flex:0 0 110px;width:110px;height:110px;border:1px solid #C8A97A;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#A8895B;font-size:28px}' +
    '.seal small{font-size:9px;letter-spacing:.08em;margin-top:4px;color:#7A6F68}' +
    '.verify{margin-top:26px;text-align:center;font-size:10px;color:#9C9088;word-break:break-all}' +
    '.toolbar{max-width:900px;margin:0 auto 16px;display:flex;justify-content:flex-end;gap:10px}' +
    'button{background:#3F3530;color:#FAF7F3;border:0;border-radius:999px;padding:10px 20px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}' +
    '@media print{body{background:#fff;padding:0}.toolbar{display:none}.sheet{box-shadow:none;border:0;max-width:none;padding:40px}}' +
    '</style></head><body>' +
    '<div class="toolbar"><button onclick="window.print()">Imprimir / Guardar PDF</button></div>' +
    '<div class="sheet"><div class="moon" aria-hidden="true"><div class="c"></div><div class="k"></div></div>' + inner + '</div>' +
    '</body></html>';

  return HtmlService.createHtmlOutput(html).setTitle('Certificado | ' + brand);
}

/* ============================== Plantillas HTML de correo Lune ============================== */

function luneEmailLayout_(opts) {
  var o = opts || {};
  var brand = o.brand || getConfigValue_('brand_name', 'Lune Nailss Spa');
  var contactEmail = o.contactEmail || getConfigValue_('contact_email', '');
  var instagram = o.instagram || getConfigValue_('instagram', '');
  var title = o.title || brand;
  var preheader = o.preheader || '';
  var greeting = o.greeting || 'Hola,';
  var badgeText = o.badgeText || '';
  var paragraphs = o.paragraphs || [];
  var details = o.details || [];
  var highlightCode = o.highlightCode || '';
  var highlightLabel = o.highlightLabel || '';
  var ctaText = o.ctaText || '';
  var ctaUrl = o.ctaUrl || '';
  var footerNote = o.footerNote || 'Si tienes dudas, responde a este correo o contáctanos por nuestros canales oficiales.';

  var detailRows = details.map(function (d) {
    return '<tr>' +
      '<td style="padding:8px 12px;border-bottom:1px solid #EFE4D4;color:#7A6A5E;font-size:13px;width:38%;">' + luneEscapeHtml_(d.label) + '</td>' +
      '<td style="padding:8px 12px;border-bottom:1px solid #EFE4D4;color:#2A211B;font-size:13px;font-weight:600;word-break:break-word;">' + luneEscapeHtml_(d.value) + '</td>' +
    '</tr>';
  }).join('');

  var codeBox = highlightCode
    ? '<div style="margin:20px 0;padding:18px;border-radius:12px;background:#FCF8F2;border:1px dashed #C8A97A;text-align:center;">' +
        (highlightLabel ? '<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#8A6D43;margin-bottom:6px;">' + luneEscapeHtml_(highlightLabel) + '</div>' : '') +
        '<div style="font-size:28px;letter-spacing:6px;font-weight:700;color:#2A211B;font-family:Georgia,serif;">' + luneEscapeHtml_(highlightCode) + '</div>' +
      '</div>'
    : '';

  var ctaHtml = (ctaText && ctaUrl)
    ? '<div style="margin:24px 0 8px;text-align:center;">' +
        '<a href="' + luneEscapeHtml_(ctaUrl) + '" target="_blank" rel="noopener" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#2A211B;color:#FBF6EE;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.3px;border:1px solid #C8A97A;">' + luneEscapeHtml_(ctaText) + '</a>' +
      '</div>'
    : '';

  var pHtml = paragraphs.map(function (txt) {
    return '<p style="margin:0 0 13px;color:#3B2F27;font-size:15px;line-height:1.65;">' + luneEscapeHtml_(txt) + '</p>';
  }).join('');

  var metaParts = [contactEmail, instagram].filter(Boolean).join(' · ');

  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>' + luneEscapeHtml_(title) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#F6EFE6;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#2A211B;">' +
      '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' + luneEscapeHtml_(preheader) + '</div>' +
      '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F6EFE6;padding:28px 14px;">' +
        '<tr><td align="center">' +
          '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFDF9;border-radius:18px;overflow:hidden;border:1px solid #E7D8C3;box-shadow:0 10px 30px rgba(42,33,27,0.06);">' +
            '<tr><td style="background:linear-gradient(135deg,#2A211B 0%,#463529 100%);padding:26px 28px;text-align:center;border-bottom:3px solid #C8A97A;">' +
              '<div style="color:#E6CFA8;font-size:20px;letter-spacing:2px;margin-bottom:4px;">☾</div>' +
              '<div style="color:#FFFDF9;font-size:21px;font-family:Georgia,serif;letter-spacing:0.6px;">' + luneEscapeHtml_(brand) + '</div>' +
              (badgeText ? '<div style="display:inline-block;margin-top:10px;padding:4px 12px;border-radius:999px;background:rgba(200,169,122,0.18);color:#F3DFC1;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;border:1px solid rgba(200,169,122,0.45);">' + luneEscapeHtml_(badgeText) + '</div>' : '') +
            '</td></tr>' +
            '<tr><td style="padding:30px 28px 24px;">' +
              '<h1 style="margin:0 0 14px;font-size:21px;font-family:Georgia,serif;color:#2A211B;font-weight:600;">' + luneEscapeHtml_(title) + '</h1>' +
              '<p style="margin:0 0 13px;color:#2A211B;font-size:15px;line-height:1.65;">' + luneEscapeHtml_(greeting) + '</p>' +
              pHtml +
              codeBox +
              (detailRows ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;border-collapse:collapse;background:#FCF8F2;border-radius:12px;overflow:hidden;border:1px solid #EFE4D4;">' + detailRows + '</table>' : '') +
              ctaHtml +
              '<p style="margin:18px 0 0;color:#7A6A5E;font-size:13px;line-height:1.6;">' + luneEscapeHtml_(footerNote) + '</p>' +
            '</td></tr>' +
            '<tr><td style="background:#F7EFE4;padding:18px 28px;text-align:center;border-top:1px solid #E7D8C3;">' +
              '<div style="color:#5B4A3E;font-size:12.5px;font-weight:600;">' + luneEscapeHtml_(brand) + '</div>' +
              (metaParts ? '<div style="color:#8A796C;font-size:11.5px;margin-top:4px;">' + luneEscapeHtml_(metaParts) + '</div>' : '') +
            '</td></tr>' +
          '</table>' +
        '</td></tr>' +
      '</table>' +
    '</body></html>';
}

function luneEscapeHtml_(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function sendLuneHtmlEmail_(to, subject, opts, plainFallback) {
  var email = normalizeEmail_(to);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  var htmlBody = luneEmailLayout_(opts);
  var textBody = plainFallback || (opts && opts.paragraphs ? opts.paragraphs.join('\n') : subject);
  MailApp.sendEmail({
    to: email,
    subject: subject,
    body: textBody,
    htmlBody: htmlBody
  });
}

function sendVerificationCodeEmail_(email, name, code) {
  var brand = getConfigValue_('brand_name', 'Lune Nailss Spa');
  sendLuneHtmlEmail_(email, brand + ' · Código de verificación', {
    brand: brand,
    badgeText: 'Verificación de cuenta',
    title: 'Confirma tu correo electrónico',
    preheader: 'Tu código de verificación es ' + code,
    greeting: 'Hola ' + (name || 'alumna') + ',',
    paragraphs: [
      'Recibimos una solicitud para verificar tu cuenta en ' + brand + '. Ingresa el siguiente código para continuar:'
    ],
    highlightLabel: 'Código de verificación',
    highlightCode: String(code || ''),
    footerNote: 'Este código tiene vigencia limitada. Si tú no lo solicitaste, puedes ignorar este mensaje.'
  });
}

function sendPasswordResetEmail_(email, name, code) {
  var brand = getConfigValue_('brand_name', 'Lune Nailss Spa');
  sendLuneHtmlEmail_(email, brand + ' · Restablecer contraseña', {
    brand: brand,
    badgeText: 'Seguridad de cuenta',
    title: 'Restablecimiento de contraseña',
    preheader: 'Código para restablecer tu contraseña: ' + code,
    greeting: 'Hola ' + (name || 'alumna') + ',',
    paragraphs: [
      'Solicitaste restablecer la contraseña de tu cuenta en ' + brand + '. Usa el código que aparece abajo para crear una nueva contraseña:'
    ],
    highlightLabel: 'Código de restablecimiento',
    highlightCode: String(code || ''),
    footerNote: 'Si no solicitaste este cambio, tu contraseña actual sigue segura y puedes ignorar este correo.'
  });
}

function sendAccountRequestEmail_(reqRow, decision, adminNote) {
  var brand = getConfigValue_('brand_name', 'Lune Nailss Spa');
  var tipoLabel = String(reqRow.type) === 'name_change' ? 'cambio de nombre' : 'eliminación de cuenta';
  var approved = decision === 'approved';
  var statusLabel = approved ? 'APROBADA' : 'RECHAZADA';
  var details = [];
  if (reqRow.requested_value) details.push({ label: 'Nombre solicitado', value: reqRow.requested_value });
  if (adminNote) details.push({ label: 'Nota de administración', value: adminNote });

  var plain = [
    'Hola ' + (reqRow.student_name || 'alumna') + ',',
    'Tu solicitud de ' + tipoLabel + ' fue ' + statusLabel + ' por administración.',
    adminNote ? ('Nota de administración: ' + adminNote) : '',
    'Si tienes dudas, responde a este correo o contáctanos por nuestros canales oficiales.',
    brand
  ].filter(Boolean).join('\n');

  sendLuneHtmlEmail_(reqRow.student_email, brand + ' · Solicitud de ' + tipoLabel + ' ' + statusLabel, {
    brand: brand,
    badgeText: approved ? 'Solicitud aprobada' : 'Solicitud rechazada',
    title: approved ? 'Tu solicitud fue aprobada' : 'Tu solicitud fue rechazada',
    preheader: 'Tu solicitud de ' + tipoLabel + ' fue ' + statusLabel + '.',
    greeting: 'Hola ' + (reqRow.student_name || 'alumna') + ',',
    paragraphs: [
      'Tu solicitud de ' + tipoLabel + ' fue ' + statusLabel + ' por administración.'
    ],
    details: details,
    footerNote: 'Si tienes dudas, responde a este correo o contáctanos por nuestros canales oficiales.'
  }, plain);
}

function sendPaymentSuccessEmail_(email, name, courseTitle, methodLabel, ref, panelUrl) {
  var brand = getConfigValue_('brand_name', 'Lune Nailss Spa');
  sendLuneHtmlEmail_(email, brand + ' · Pago aprobado — ' + (courseTitle || 'Masterclass'), {
    brand: brand,
    badgeText: 'Pago exitoso · Acceso activo',
    title: '¡Tu pago fue aprobado!',
    preheader: 'Ya tienes acceso a ' + (courseTitle || 'tu masterclass') + ' en tu panel.',
    greeting: 'Hola ' + (name || 'alumna') + ',',
    paragraphs: [
      'Confirmamos tu pago y ya habilitamos la masterclass ' + (courseTitle || '') + ' en tu panel de alumna. Ya puedes ingresar a ver tus clases y avanzar a tu ritmo.'
    ],
    details: [
      { label: 'Masterclass', value: courseTitle || 'Masterclass' },
      { label: 'Método de pago', value: methodLabel || 'Manual' },
      { label: 'Referencia', value: ref || '-' },
      { label: 'Estado', value: 'Activo / Habilitado' }
    ],
    ctaText: 'Ir a mi panel de clases →',
    ctaUrl: panelUrl || getConfigValue_('student_panel_url', 'https://lunenailsspa.com/student.html')
  });
}

function sendPaymentNotFoundEmail_(email, name, courseTitle, methodLabel, ref, adminNote, panelUrl) {
  var brand = getConfigValue_('brand_name', 'Lune Nailss Spa');
  var details = [
    { label: 'Masterclass', value: courseTitle || 'Masterclass' },
    { label: 'Método reportado', value: methodLabel || 'Manual' },
    { label: 'Referencia enviada', value: ref || '-' }
  ];
  if (adminNote) details.push({ label: 'Información solicitada', value: adminNote });
  sendLuneHtmlEmail_(email, brand + ' · No encontramos tu pago — Información adicional', {
    brand: brand,
    badgeText: 'Verificación pendiente',
    title: 'No encontramos tu pago todavía',
    preheader: 'Necesitamos información adicional para verificar tu comprobante.',
    greeting: 'Hola ' + (name || 'alumna') + ',',
    paragraphs: [
      'Revisamos el comprobante enviado para ' + (courseTitle || 'tu masterclass') + ', pero aún no encontramos el registro del pago.',
      'Por favor envíanos información adicional (captura legible a pantalla completa, nombre exacto del titular, fecha/hora aproximada o los últimos 4 dígitos correctos) para poder validar tu acceso.'
    ],
    details: details,
    ctaText: 'Actualizar comprobante en mi panel →',
    ctaUrl: panelUrl || getConfigValue_('student_panel_url', 'https://lunenailsspa.com/student.html')
  });
}

/* ============================== Fin Plantillas HTML ============================== */

function adminSendPaymentFollowup(token, payload) {
  var sess = requireAdmin_(token);
  var p = payload || {};
  var enrollmentId = String(p.enrollment_id || '').trim();
  var note = String(p.admin_note || '').trim();
  if (!enrollmentId) throw new Error('Falta el ID de inscripción.');
  var en = findRow_('Enrollments', 'id', enrollmentId);
  if (!en) throw new Error('No se encontró la inscripción.');
  var course = findRow_('Courses', 'id', en.course_id) || {};
  var user = en.user_id ? findRow_('Users', 'id', en.user_id) : null;
  var name = (user && user.name) || en.student_email || 'alumna';
  updateRowById_('Enrollments', en.id, { status: 'pending' });
  sendPaymentNotFoundEmail_(en.student_email, name, course.title || en.course_id, en.payment_method, en.payment_ref, note);
  return { ok: true, id: en.id, status: 'pending' };
}


function publicSubmitPaymentProof(payload, token) {
  var p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var courseTitle = String(p.course_title || '').trim();
  var method = String(p.payment_method || 'manual').trim();
  var customMethod = String(p.custom_payment_method || '').trim();
  var ref = String(p.payment_ref || '').trim();
  var proofUrl = String(p.proof_url || '').trim();
  var proofName = String(p.proof_file_name || '').trim();
  var proofBase64 = String(p.proof_base64 || '').trim();
  var proofMime = String(p.proof_mime || '').trim();
  var email = typeof normalizeEmail_ === 'function' ? normalizeEmail_(p.student_email || '') : String(p.student_email || '').trim().toLowerCase();
  var name = String(p.student_name || '').trim();

  var sessUser = null;
  if (token && typeof session_ === 'function') {
    try {
      sessUser = session_(token, ['student', 'admin', 'instructor']);
    } catch (e) {
      sessUser = null;
    }
  }
  if (sessUser) {
    email = typeof normalizeEmail_ === 'function' ? normalizeEmail_(sessUser.email || email) : String(sessUser.email || email).trim().toLowerCase();
    name = String(sessUser.name || name || '').trim();
  }

  var course = null;
  if (courseId && typeof findRow_ === 'function') {
    course = findRow_('Courses', 'id', courseId);
  }
  if (!course && courseTitle && typeof rows_ === 'function') {
    course = rows_('Courses').find(function (c) {
      return String(c.title || '').trim().toLowerCase() === courseTitle.toLowerCase();
    }) || null;
  }
  if (!course) throw new Error('No se encontró la masterclass.');
  courseId = String(course.id);
  if (String(course.status || '').toLowerCase() !== 'published' && !(sessUser && sessUser.role !== 'student')) throw new Error('Esta masterclass no está disponible para nuevas solicitudes de pago.');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Indica un correo válido para registrar tu comprobante.');
  }
  if (method === 'manual' && !customMethod) {
    throw new Error('Especifica cuál método de pago utilizaste.');
  }
  if (!ref) {
    throw new Error('Indica la referencia o últimos 4 dígitos del pago.');
  }
  if (!proofUrl && !proofBase64) {
    throw new Error('Adjunta o pega el enlace de tu comprobante de pago.');
  }
  if (proofUrl && (proofUrl.length > 2048 || !/^https:\/\//i.test(proofUrl))) throw new Error('El enlace del comprobante debe ser HTTPS y tener menos de 2,048 caracteres.');
  var proofCache = CacheService.getScriptCache();
  var proofRateKey = 'lune_proof_' + sha256_(email).slice(0, 32);
  var proofCount = Number(proofCache.get(proofRateKey) || 0);
  if (proofCount >= 4) throw new Error('Ya enviaste varios comprobantes. Espera 15 minutos antes de volver a intentarlo.');
  proofCache.put(proofRateKey, String(proofCount + 1), 900);
  if (proofBase64) {
    var mime = String(proofMime || '').toLowerCase();
    if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(mime) === -1) throw new Error('El comprobante debe ser una imagen JPG, PNG, WebP o PDF.');
    if (proofBase64.length > 9000000) throw new Error('El comprobante supera el límite de 6 MB.');
  }

  var finalProofUrl = proofUrl;
  if (!finalProofUrl && proofBase64) {
    try {
      var cleanB64 = proofBase64.indexOf(',') !== -1 ? proofBase64.split(',')[1] : proofBase64;
      var bytes = Utilities.base64Decode(cleanB64);
      if (bytes.length > 6 * 1024 * 1024) throw new Error('El comprobante supera el límite de 6 MB.');
      if (['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].indexOf(String(proofMime || '').toLowerCase()) === -1) throw new Error('Tipo de archivo no permitido.');
      var blob = Utilities.newBlob(bytes, proofMime || 'application/octet-stream', proofName || ('comprobante_' + Date.now()));
      var folderId = (typeof getConfigValue_ === 'function' ? (getConfigValue_('proofs_folder_id', '') || getConfigValue_('drive_folder_id', '')) : '');
      var file = folderId ? DriveApp.getFolderById(folderId).createFile(blob) : DriveApp.createFile(blob);
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.VIEW);
      finalProofUrl = file.getUrl();
    } catch (e) {
      throw new Error('No se pudo guardar el archivo de comprobante en Drive: ' + (e.message || e));
    }
  }

  var methodLabel = method === 'manual' ? ('Otro/Manual: ' + customMethod) : method;
  var refParts = ['Ref/4 dígitos: ' + ref];
  if (finalProofUrl) refParts.push('Comprobante: ' + finalProofUrl);
  var combinedRef = refParts.join(' | ');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var paymentResult = null;
  try {
    var user = null;
    if (typeof findUserByEmail_ === 'function') {
      user = findUserByEmail_(email);
    } else if (typeof findRow_ === 'function') {
      user = findRow_('Users', 'email', email);
    }
    var userId = user ? user.id : '';

    var existing = rows_('Enrollments').find(function (e) {
      var sameCourse = String(e.course_id) === courseId;
      var sameUser = (userId && String(e.user_id) === String(userId)) ||
        ((typeof normalizeEmail_ === 'function' ? normalizeEmail_(e.student_email) : String(e.student_email || '').trim().toLowerCase()) === email);
      return sameCourse && sameUser;
    });

    if (existing) {
      var nextStatus = String(existing.status || '').toLowerCase() === 'active' ? 'active' : 'pending';
      updateRowById_('Enrollments', existing.id, {
        user_id: userId || existing.user_id || '',
        student_email: email,
        payment_method: methodLabel,
        payment_ref: combinedRef,
        status: nextStatus
      });
      paymentResult = { ok: true, enrollment_id: existing.id, status: nextStatus, proof_url: finalProofUrl, course_title: course.title };
    } else {
      var id = newId_('en');
      appendRow_('Enrollments', {
        id: id,
        user_id: userId,
        student_email: email,
        course_id: courseId,
        status: 'pending',
        payment_method: methodLabel,
        payment_ref: combinedRef,
        enrolled_at: nowIso_(),
        completed_at: '',
        cancelled_at: ''
      });
      paymentResult = { ok: true, enrollment_id: id, status: 'pending', proof_url: finalProofUrl, course_title: course.title };
    }
  } finally {
    lock.releaseLock();
  }
  notifyCourseManagers_(courseId, 'payment', 'Nuevo comprobante recibido', 'Hay un comprobante pendiente para ' + course.title + ' de ' + email + '.', true);
  audit_(sessUser || { role: 'public', id: '' }, 'submit', 'payment_proof', paymentResult.enrollment_id, 'Nuevo comprobante recibido para ' + course.title + '.');
  return paymentResult;
}


/* ============================== Handlers de alumna y solicitudes (v20) ============================== */

function ensureAccountRequestsSheet_() {
  return ensureSheet_('AccountRequests', [
    'id', 'user_id', 'student_name', 'student_email', 'type',
    'requested_value', 'reason', 'status', 'admin_note',
    'created_at', 'resolved_at', 'resolved_by'
  ]);
}

function studentSubmitPaymentProof(token, payload) {
  var sess = session_(token, ['student']);
  var p = payload || {};
  var courseId = String(p.course_id || '').trim();
  var method = String(p.payment_method || 'manual').trim();
  var customMethod = String(p.custom_payment_method || '').trim();
  var ref = String(p.payment_ref || '').trim();
  if (!courseId) throw new Error('Selecciona una masterclass.');
  if (!ref) throw new Error('Indica la referencia o enlace de tu comprobante.');

  var course = findRow_('Courses', 'id', courseId);
  if (!course) throw new Error('No se encontró la masterclass.');
  if (String(course.status || '').toLowerCase() !== 'published') throw new Error('Esta masterclass no está disponible para nuevas solicitudes de pago.');

  var methodLabel = method === 'manual' && customMethod ? ('Otro/Manual: ' + customMethod) : method;

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var paymentResult = null;
  try {
    var existing = rows_('Enrollments').find(function (e) {
      return String(e.user_id) === String(sess.id) && String(e.course_id) === courseId;
    });
    if (existing) {
      var nextStatus = String(existing.status || '').toLowerCase() === 'active' ? 'active' : 'pending';
      updateRowById_('Enrollments', existing.id, {
        payment_method: methodLabel,
        payment_ref: ref,
        status: nextStatus
      });
      paymentResult = { ok: true, enrollment_id: existing.id, status: nextStatus };
    } else {
      var id = newId_('en');
      appendRow_('Enrollments', {
        id: id,
        user_id: sess.id,
        student_email: sess.email,
        course_id: courseId,
        status: 'pending',
        payment_method: methodLabel,
        payment_ref: ref,
        enrolled_at: nowIso_(),
        completed_at: '',
        cancelled_at: ''
      });
      paymentResult = { ok: true, enrollment_id: id, status: 'pending' };
    }
  } finally {
    lock.releaseLock();
  }
  notifyCourseManagers_(courseId, 'payment', 'Nuevo comprobante recibido', 'Hay un comprobante pendiente para ' + course.title + ' de ' + sess.email + '.', true);
  audit_(sess, 'submit', 'payment_proof', paymentResult.enrollment_id, 'Comprobante enviado para ' + course.title + '.');
  return paymentResult;
}

function requestNameChange(token, payload) {
  var sess = session_(token, ['student', 'admin', 'instructor']);
  var p = payload || {};
  var newName = String(p.new_name || '').trim();
  var reason = String(p.reason || '').trim();
  if (!newName || newName.length < 2 || newName.length > 120) {
    throw new Error('Escribe un nombre válido (entre 2 y 120 caracteres).');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ensureAccountRequestsSheet_();
    var pending = rows_('AccountRequests').find(function (r) {
      return String(r.user_id) === String(sess.id) && String(r.type) === 'name_change' && String(r.status) === 'pending';
    });
    if (pending) {
      updateRowById_('AccountRequests', pending.id, { requested_value: newName, reason: reason, created_at: nowIso_() });
      return { ok: true, id: pending.id, status: 'pending' };
    }
    var id = newId_('req');
    appendRow_('AccountRequests', {
      id: id, user_id: sess.id, student_name: sess.name, student_email: sess.email,
      type: 'name_change', requested_value: newName, reason: reason,
      status: 'pending', admin_note: '', created_at: nowIso_(), resolved_at: '', resolved_by: ''
    });
    return { ok: true, id: id, status: 'pending' };
  } finally {
    lock.releaseLock();
  }
}

function requestAccountDeletion(token, payload) {
  var sess = session_(token, ['student', 'admin', 'instructor']);
  var p = payload || {};
  var reason = String(p.reason || '').trim();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ensureAccountRequestsSheet_();
    var pending = rows_('AccountRequests').find(function (r) {
      return String(r.user_id) === String(sess.id) && String(r.type) === 'account_deletion' && String(r.status) === 'pending';
    });
    if (pending) {
      updateRowById_('AccountRequests', pending.id, { reason: reason, created_at: nowIso_() });
      return { ok: true, id: pending.id, status: 'pending' };
    }
    var id = newId_('req');
    appendRow_('AccountRequests', {
      id: id, user_id: sess.id, student_name: sess.name, student_email: sess.email,
      type: 'account_deletion', requested_value: '', reason: reason,
      status: 'pending', admin_note: '', created_at: nowIso_(), resolved_at: '', resolved_by: ''
    });
    return { ok: true, id: id, status: 'pending' };
  } finally {
    lock.releaseLock();
  }
}

function adminResolveAccountRequest(token, payload) {
  var sess = requireAdmin_(token);
  var p = payload || {};
  var reqId = String(p.request_id || '').trim();
  var decision = String(p.decision || '').trim().toLowerCase();
  var adminNote = String(p.admin_note || '').trim();
  if (!reqId) throw new Error('Falta el ID de la solicitud.');
  if (decision !== 'approved' && decision !== 'rejected') throw new Error('Decisión no válida.');

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ensureAccountRequestsSheet_();
    var reqRow = findRow_('AccountRequests', 'id', reqId);
    if (!reqRow) throw new Error('No se encontró la solicitud.');
    updateRowById_('AccountRequests', reqId, {
      status: decision, admin_note: adminNote, resolved_at: nowIso_(), resolved_by: sess.email
    });
    if (decision === 'approved' && reqRow.user_id) {
      if (String(reqRow.type) === 'name_change' && reqRow.requested_value) {
        updateRowById_('Users', reqRow.user_id, { name: String(reqRow.requested_value).trim(), updated_at: nowIso_() });
      } else if (String(reqRow.type) === 'account_deletion') {
        updateRowById_('Users', reqRow.user_id, { status: 'blocked', updated_at: nowIso_() });
        rows_('Enrollments').filter(function (e) { return String(e.user_id) === String(reqRow.user_id) && ['active', 'completed'].indexOf(String(e.status)) !== -1; }).forEach(function (e) {
          syncDriveAccessForEnrollment_(e, false);
          updateRowById_('Enrollments', e.id, { status: 'cancelled', cancelled_at: nowIso_() });
        });
        if (typeof revokeUserSessions_ === 'function') revokeUserSessions_(reqRow.user_id);
      }
    }
    if (typeof sendAccountRequestEmail_ === 'function') sendAccountRequestEmail_(reqRow, decision, adminNote);
    if (reqRow.user_id) notifyUser_(reqRow.user_id, 'account_request', decision === 'approved' ? 'Tu solicitud fue aprobada' : 'Tu solicitud fue revisada', adminNote || (decision === 'approved' ? 'La administración aprobó tu solicitud.' : 'La administración revisó tu solicitud.'), 'student.html', false);
    audit_(sess, decision, 'account_request', reqId, 'Solicitud de cuenta ' + decision + ': ' + reqRow.type);
    return { ok: true, id: reqId, status: decision };
  } finally {
    lock.releaseLock();
  }
}
