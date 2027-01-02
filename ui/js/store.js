/* حفظ البيانات على جهاز المستخدم داخل المتصفح (localStorage).
   لا يوجد باك إند: كل جهاز وكل متصفح له بياناته الخاصة. الملفات المرفقة تُحفظ وحدها في files.js. */

const STORE_KEY = 'hotel-ui-data';
const STORE_VERSION = 3; // عند تغيير شكل البيانات: زِد الرقم وأضف التحويل من النسخة السابقة في upgrade
const TABLES = ['roomTypes', 'floors', 'rooms', 'customers', 'rentals'];
const demoData = structuredClone(db);

// هل توجد تعديلات محفوظة على هذا الجهاز؟
let hasSavedData = false;

// النسخة 1 كانت تحفظ اسم النزيل داخل الغرفة. ننقله إلى جدولي العملاء والإيجارات حتى لا تضيع التعديلات القديمة.
function toVersion2(data) {
  data.customers = [];
  data.rentals = [];
  data.rooms.forEach(room => {
    const add = (old, status) => {
      const n = data.customers.length + 1;
      data.customers.push({ id: `c-v1-${n}`, name: old.name, idNumber: '', phone: '', email: '', idFile: null });
      data.rentals.push({ id: `n-v1-${n}`, customerId: `c-v1-${n}`, roomId: room.id, from: isoDate(new Date(old.from)), to: isoDate(new Date(old.to)), guests: 1, status, files: [] });
    };
    if (room.guest) add(room.guest, room.status === 'occupied' ? 'staying' : 'booked');
    if (room.next) add(room.next, 'booked');
    if (room.status === 'occupied' || room.status === 'reserved') room.status = 'vacant';
    delete room.guest;
    delete room.next;
  });
  data.version = 2;
}

// النسخة 2 لم يكن فيها حد أقصى للنزلاء. نضع رقمًا حسب نوع الغرفة، ولا يقل عن أكبر عدد نزل فيها من قبل.
function toVersion3(data) {
  const usual = { t1: 2, t2: 4, t3: 3, t4: 4, t5: 4 };
  data.rooms.forEach(room => {
    const guests = data.rentals.filter(r => r.roomId === room.id).map(r => r.guests);
    room.maxGuests = Math.max(usual[room.typeId] ?? 2, ...guests);
  });
  data.version = 3;
}

function upgrade(data) {
  if (data?.version === 1) toVersion2(data);
  if (data?.version === 2) toVersion3(data);
  return data;
}

function readStore() {
  try {
    const data = upgrade(JSON.parse(localStorage.getItem(STORE_KEY)));
    if (data?.version !== STORE_VERSION || !TABLES.every(table => Array.isArray(data[table]))) return null;
    return Object.fromEntries(TABLES.map(table => [table, data[table]]));
  } catch {
    return null; // التخزين مغلق أو البيانات تالفة: نرجع للبيانات التجريبية
  }
}

function loadStore() {
  const saved = readStore();
  hasSavedData = !!saved;
  Object.assign(db, saved || structuredClone(demoData));
}

// يرجع false إذا رفض المتصفح الحفظ (التخزين ممتلئ أو مغلق).
function writeStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ version: STORE_VERSION, ...db }));
    hasSavedData = true;
    return true;
  } catch {
    return false;
  }
}

function clearStore() {
  localStorage.removeItem(STORE_KEY);
  loadStore();
}

loadStore();
