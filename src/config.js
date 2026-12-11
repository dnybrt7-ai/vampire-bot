// ⚙️ تنظیمات ربات — بیشتر تغییرات ساده را فقط از همین فایل انجام بده

// آیدی عددی کارمندها (بدون کوتیشن، با کاما جدا کن)
export const STAFF_IDS = [
  8104311231
];

export const FAMILIES = ['Evans', 'Stalker', 'Scott'];

// گزینه‌های ترم برای کارمند (کد دکمه => مقدار ذخیره‌شده)  — '' یعنی خالی
export const TERM_CODES = { '1': '1', '2': '2', '3': '3', '4': '4', f: 'فارغ', c: '' };

export const TAG_BATCH_SIZE = 5;          // تعداد تگ در هر پیام
export const NAME_REGEX = /^[A-Za-z]{2,20}$/; // قانون اسم (فقط انگلیسی، ۲ تا ۲۰ حرف)
export const OATH_MIN_LENGTH = 15;
export const OATH_MAX_LENGTH = 900;
export const FIELD_MAX_LENGTH = 150;      // حداکثر طول لقب/فعالیت

// اگر true باشد، T1..T4 فقط کسانی را تگ می‌کند که الان عضو همان گروه‌اند (کمی کندتر)
export const CHECK_MEMBERSHIP = false;

// اسم‌های ویژه (حروف کوچک). متن خوشامدشان در texts.js است.
// reservedFor: اگر آیدی عددی بگذاری فقط همان شخص می‌تواند این اسم را بگیرد (null = هر کسی که زودتر ثبت کند)
export const SPECIAL_NAMES = {
  themis: { reservedFor: null },
  chia:   { reservedFor: null },
  lilith: { reservedFor: null },
  melis:  { reservedFor: null },
  carol:  { reservedFor: null },
};

// دستورهای گروه (متن ساده یا با اسلش، حروف کوچک) => دستور اصلی
export const GROUP_COMMANDS = {
  t1: 't1', t2: 't2', t3: 't3', t4: 't4',
  profile: 'profile', 'پروفایل': 'profile',
  swear: 'swear', 'سوگند': 'swear',
  blood: 'blood', 'پیشگویی': 'blood',
};

export const isStaff = (id) => STAFF_IDS.includes(Number(id));
