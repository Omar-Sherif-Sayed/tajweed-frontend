// Written by tools/date-names.mjs from Unicode CLDR 48.0. Do not edit by hand.

/** The names a language's dates are written with. */
export interface DateNames {
  /** The calendar of its civil dates, as CLDR states it (Pashto: the solar Hijri one, like Persian). */
  readonly calendar: 'gregory' | 'persian';
  /** The months of that calendar. */
  readonly months: readonly string[];
  /** The months of that calendar, short. */
  readonly monthsShort: readonly string[];
  /** The Hijri months. */
  readonly hijriMonths: readonly string[];
  /** The days of the week, Sunday first. */
  readonly weekdays: readonly string[];
  /** The days of the week, short. */
  readonly weekdaysShort: readonly string[];
}

/** The names of the interface languages Chrome has none for: Hausa, Pashto and Uzbek. */
export const DATE_NAMES: Readonly<Record<string, DateNames>> = {
  ha: {
    calendar: 'gregory',
    months: ["Janairu", "Faburairu", "Maris", "Afirilu", "Mayu", "Yuni", "Yuli", "Agusta", "Satumba", "Oktoba", "Nuwamba", "Disamba"],
    monthsShort: ["Jan", "Fab", "Mar", "Afi", "May", "Yun", "Yul", "Agu", "Sat", "Okt", "Nuw", "Dis"],
    hijriMonths: ["Muharram", "Safar", "Rabiʻ I", "Rabiʻ II", "Jumada I", "Jumada II", "Rajab", "Shaʼaban", "Ramadan", "Shawwal", "Dhuʻl-Qiʻdah", "Dhuʻl-Hijjah"],
    weekdays: ["Lahadi", "Litinin", "Talata", "Laraba", "Alhamis", "Jummaʼa", "Asabar"],
    weekdaysShort: ["Lah", "Lit", "Tal", "Lar", "Alh", "Jum", "Asa"],
  },
  ps: {
    calendar: 'persian',
    months: ["وری", "غویی", "غبرگولی", "چنگاښ", "زمری", "وږی", "تله", "لړم", "لیندۍ", "مرغومی", "سلواغه", "کب"],
    monthsShort: ["وری", "غویی", "غبرگولی", "چنگاښ", "زمری", "وږی", "تله", "لړم", "لیندۍ", "مرغومی", "سلواغه", "کب"],
    hijriMonths: ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"],
    weekdays: ["يونۍ", "دونۍ", "درېنۍ", "څلرنۍ", "پينځنۍ", "جمعه", "اونۍ"],
    weekdaysShort: ["يونۍ", "دونۍ", "درېنۍ", "څلرنۍ", "پينځنۍ", "جمعه", "اونۍ"],
  },
  uz: {
    calendar: 'gregory',
    months: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
    monthsShort: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
    hijriMonths: ["Muharram", "Safar", "Rabiʼul avval", "Rabiʼus soniy", "Jumodul avval", "Jumodus soniy", "Rajab", "Sha’bon", "Ramazon", "Shavvol", "Zulqaʼda", "Zulhijja"],
    weekdays: ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"],
    weekdaysShort: ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"],
  },
};
