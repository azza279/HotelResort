/* الملفات المرفقة (صور الهوية وPDF) تُحفظ على الجهاز في IndexedDB، لأن localStorage مساحته صغيرة.
   الجداول تحفظ اسم الملف ومعرّفه فقط: { id, name }. */

const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const FILE_MAX_MB = 10;

function fileError(file) {
  if (!FILE_TYPES.includes(file.type)) return 'نوع الملف غير مدعوم. أرفق صورة JPG أو PNG أو WebP، أو ملف PDF.';
  if (file.size > FILE_MAX_MB * 1024 * 1024) return `حجم الملف أكبر من ${FILE_MAX_MB} ميجابايت.`;
  return '';
}

function openFilesDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hotel-ui-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ينفذ العملية في معاملة واحدة: إما تُحفظ كلها أو لا يُحفظ شيء.
async function withFiles(mode, run) {
  const database = await openFilesDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('files', mode);
      const request = run(transaction.objectStore('files'));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

const saveFiles = list => withFiles('readwrite', store => { list.forEach(({ id, file }) => store.put(file, id)); });
const readFile = id => withFiles('readonly', store => store.get(id));

// يحذف الملفات التي لم يعد يشير إليها أي عميل أو إيجار.
async function cleanFiles() {
  try {
    const used = new Set([...db.customers.map(c => c.idFile), ...db.rentals.flatMap(r => r.files)].map(file => file?.id));
    const unused = (await withFiles('readonly', store => store.getAllKeys())).filter(id => !used.has(id));
    if (unused.length) await withFiles('readwrite', store => { unused.forEach(id => store.delete(id)); });
  } catch { /* الملفات الزائدة لا تؤثر على العمل، وتُحذف في المرة القادمة */ }
}

let shownUrl = null;
function showFile(file, name) {
  const url = URL.createObjectURL(file);
  if (file.type === 'application/pdf') {
    Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }
  shownUrl = url;
  $('#fileTitle').textContent = name;
  $('#fileImage').src = url;
  $('#fileImage').alt = name;
  $('#fileDialog').showModal();
}

async function openFile(id, name) {
  if (!id) { ask({ title: 'مرفق تجريبي', text: 'هذا المرفق من البيانات التجريبية، ولا يوجد خلفه ملف حقيقي.' }); return; }
  const file = await readFile(id).catch(() => null);
  if (file) showFile(file, name);
  else ask({ title: 'الملف غير موجود', text: 'لم نجد هذا الملف على هذا الجهاز. أرفقه مرة أخرى من شاشة التعديل.' });
}
