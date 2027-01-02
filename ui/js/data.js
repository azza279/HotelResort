/* البيانات التجريبية التي يبدأ بها التطبيق. بعد أول تعديل تُحفظ البيانات على الجهاز (store.js). */

// اكتب رمز العملة هنا بعد تحديدها، وسيظهر بجانب كل الأسعار.
const CURRENCY = '';

const ID_NUMBER_MAX = 30;

// manual: الحالات التي يقدر الموظف يحول الغرفة إليها يدويًا.
// «محجوزة» و«مشغولة» لا تُحفظان في الغرفة، بل تُحسبان من جدول الإيجارات (statusOf في rentals.js).
const STATUSES = {
  vacant:      { label: 'فاضية',        manual: ['maintenance', 'out'] },
  reserved:    { label: 'محجوزة',       manual: [] },
  occupied:    { label: 'مشغولة',       manual: [] },
  cleaning:    { label: 'تنظيف',        manual: ['vacant', 'maintenance'] },
  maintenance: { label: 'صيانة',        manual: ['cleaning', 'out'] },
  out:         { label: 'خارج الخدمة',  manual: ['cleaning'] },
};

// booked: حجز لم يصل صاحبه. staying: نزول، والمستأجر في الغرفة. الباقي إيجارات منتهية.
const RENTAL_STATUSES = { booked: 'حجز', staying: 'نزول', left: 'غادر', cancelled: 'حجز ملغي' };

const GUESTS_LIMIT = 20; // أكبر رقم يُقبل كحد أقصى لنزلاء أي غرفة

const FLOOR_TYPES = {
  rooms:      { label: 'غرف',   icon: 'bed' },
  restaurant: { label: 'مطعم',  icon: 'utensils' },
  gym:        { label: 'جيم',   icon: 'dumbbell' },
  roof:       { label: 'سطح',   icon: 'sun' },
  other:      { label: 'أخرى',  icon: 'box' },
};

// التواريخ نصوص بصيغة 2026-12-30، مثل حقول التاريخ في المتصفح، وتصلح للمقارنة مباشرة.
const isoDate = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const today = () => isoDate(new Date());
// تاريخ يبعد عن اليوم بعدد أيام، حتى تظل البيانات منطقية في أي وقت.
const day = offset => { const d = new Date(); d.setDate(d.getDate() + offset); return isoDate(d); };

// مرفق تجريبي: له اسم فقط، وبدون ملف حقيقي (id فارغ).
const demoFile = name => ({ id: null, name });
const demoCustomer = (id, name, n, email = '') => ({ id, name, idNumber: `1000-2000-${n}`, phone: `+249 900000${n}`, phoneCountry: 'SD', email, idFile: demoFile(`هوية ${name}.jpg`) });
const demoRental = (id, customerId, roomId, from, to, guests, status) => ({
  id, customerId, roomId, from: day(from), to: day(to), guests, status,
  files: Array.from({ length: guests - 1 }, () => demoFile('هوية المرافق.jpg')),
});

const db = {
  roomTypes: [
    { id: 't1', name: 'استوديو',   price: 200 },
    { id: 't2', name: 'عائلية',    price: 320 },
    { id: 't3', name: 'VIP',       price: 500 },
    { id: 't4', name: 'سويت',      price: 650 },
    { id: 't5', name: 'دبلوماسية', price: 900 },
  ],

  floors: [
    { id: 'f5', number: 5, type: 'roof',       customType: '', elevator: false, exit: false },
    { id: 'f4', number: 4, type: 'gym',        customType: '', elevator: true,  exit: true },
    { id: 'f3', number: 3, type: 'rooms',      customType: '', elevator: true,  exit: true },
    { id: 'f2', number: 2, type: 'rooms',      customType: '', elevator: true,  exit: true },
    { id: 'f1', number: 1, type: 'rooms',      customType: '', elevator: true,  exit: true },
    { id: 'f0', number: 0, type: 'restaurant', customType: '', elevator: true,  exit: true },
  ],

  // price: null تعني أن الغرفة تأخذ السعر الأساسي لنوعها. maxGuests: أقصى عدد نزلاء في الغرفة.
  rooms: [
    { id: 'r101', name: '101', floorId: 'f1', typeId: 't1', price: null, maxGuests: 2, feature: 'قريبة من المصعد', status: 'vacant' },
    { id: 'r102', name: '102', floorId: 'f1', typeId: 't1', price: null, maxGuests: 2, feature: '', status: 'vacant' },
    { id: 'r103', name: '103', floorId: 'f1', typeId: 't1', price: null, maxGuests: 2, feature: 'سرير مزدوج ومكتب', status: 'cleaning' },
    { id: 'r104', name: '104', floorId: 'f1', typeId: 't1', price: null, maxGuests: 2, feature: '', status: 'vacant' },
    { id: 'r105', name: '105', floorId: 'f1', typeId: 't2', price: null, maxGuests: 4, feature: 'غرفتا نوم ومطبخ صغير', status: 'vacant' },
    { id: 'r106', name: '106', floorId: 'f1', typeId: 't2', price: null, maxGuests: 4, feature: 'غرفتا نوم', status: 'vacant' },
    { id: 'r107', name: '107', floorId: 'f1', typeId: 't2', price: null, maxGuests: 4, feature: 'غرفتا نوم', status: 'maintenance', reason: 'تسريب مياه من المكيف' },
    { id: 'r108', name: '108', floorId: 'f1', typeId: 't1', price: 180, maxGuests: 1, feature: 'نافذة داخلية', status: 'vacant' },

    { id: 'r201', name: '201', floorId: 'f2', typeId: 't3', price: null, maxGuests: 3, feature: 'شرفة وجلسة خارجية', status: 'vacant' },
    { id: 'r202', name: '202', floorId: 'f2', typeId: 't3', price: 560, maxGuests: 3, feature: 'إطلالة على البحر وشرفة', status: 'vacant' },
    { id: 'r203', name: '203', floorId: 'f2', typeId: 't2', price: null, maxGuests: 4, feature: '', status: 'vacant' },
    { id: 'r204', name: '204', floorId: 'f2', typeId: 't2', price: null, maxGuests: 4, feature: 'ثلاثة أسرّة', status: 'vacant' },
    { id: 'r205', name: '205', floorId: 'f2', typeId: 't3', price: null, maxGuests: 3, feature: 'شرفة', status: 'cleaning' },
    { id: 'r206', name: '206', floorId: 'f2', typeId: 't2', price: null, maxGuests: 4, feature: '', status: 'vacant' },

    { id: 'r301', name: '301', floorId: 'f3', typeId: 't4', price: null, maxGuests: 4, feature: 'صالة استقبال مستقلة', status: 'vacant' },
    { id: 'r302', name: '302', floorId: 'f3', typeId: 't4', price: null, maxGuests: 4, feature: 'صالة وإطلالة على الحديقة', status: 'vacant' },
    { id: 'r303', name: '303', floorId: 'f3', typeId: 't5', price: null, maxGuests: 4, feature: 'مدخل خاص وقاعة اجتماعات', status: 'vacant' },
    { id: 'r304', name: '304', floorId: 'f3', typeId: 't5', price: null, maxGuests: 4, feature: 'مدخل خاص', status: 'out', reason: 'تجديد الأثاث بالكامل' },
  ],

  // جدول العملاء. idFile: ملف إثبات الهوية.
  customers: [
    demoCustomer('c1',  'سامي عبد الرحيم', '101', 'sami@example.com'),
    demoCustomer('c2',  'هالة منصور',      '102'),
    demoCustomer('c3',  'طارق إدريس',      '103', 'tarig@example.com'),
    demoCustomer('c4',  'نادر الطيب',      '104'),
    demoCustomer('c5',  'ريم الفاتح',      '105', 'reem@example.com'),
    demoCustomer('c6',  'أمين الخير',      '106'),
    demoCustomer('c7',  'مازن خليل',       '107'),
    demoCustomer('c8',  'ليلى عثمان',      '108', 'laila@example.com'),
    demoCustomer('c9',  'خالد البشير',     '109'),
    demoCustomer('c10', 'منى الزين',       '110', 'mona@example.com'),
  ],

  // جدول الإيجارات. files: هوية كل مرافق بالترتيب، وnull تعني أنها غير مرفقة (إيجار سُجّل قبل أن تصبح إجبارية).
  rentals: [
    demoRental('n1',  'c1',  'r101', -2, 1, 1, 'staying'),
    demoRental('n2',  'c2',  'r104', 0,  3, 2, 'booked'),
    demoRental('n3',  'c3',  'r105', -1, 4, 4, 'staying'),
    demoRental('n4',  'c4',  'r106', 3,  6, 2, 'booked'),
    demoRental('n5',  'c5',  'r201', -4, 2, 2, 'staying'),
    demoRental('n6',  'c6',  'r203', -5, 0, 3, 'staying'),
    demoRental('n7',  'c7',  'r204', 0,  2, 1, 'booked'),
    demoRental('n8',  'c8',  'r301', -3, 7, 2, 'staying'),
    demoRental('n9',  'c10', 'r302', 5,  9, 3, 'booked'),
    demoRental('n10', 'c9',  'r303', 0,  4, 2, 'booked'),
    demoRental('n11', 'c4',  'r201', 4,  7, 1, 'booked'),

    demoRental('n12', 'c7',  'r101', -9,  -6,  1, 'left'),
    demoRental('n13', 'c10', 'r101', -20, -15, 2, 'left'),
    demoRental('n14', 'c5',  'r101', -31, -28, 1, 'left'),
    demoRental('n15', 'c2',  'r102', -12, -10, 1, 'left'),
    demoRental('n16', 'c4',  'r103', -3,  0,   1, 'left'),
    demoRental('n17', 'c8',  'r201', -16, -11, 2, 'left'),
    demoRental('n18', 'c9',  'r201', -26, -24, 1, 'cancelled'),
    demoRental('n19', 'c1',  'r205', -6,  0,   2, 'left'),
    demoRental('n20', 'c3',  'r301', -40, -33, 4, 'left'),
  ],
};
