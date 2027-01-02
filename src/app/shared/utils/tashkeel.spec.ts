import { displayHtml, displayText, plainText, stripMarks, isMarked } from './tashkeel';

describe('stripMarks', () => {
  it('removes the harakat, tanween, sukun, shadda and the small alef, and keeps the hamza on its seat', () => {
    expect(stripMarks('إِنَّ عِظَمَ الْجَزَاءِ')).toBe('إن عظم الجزاء');
    expect(stripMarks('سُئِلَ رَجُلٌ ذَٰلِكَ')).toBe('سئل رجل ذلك');
  });
});

describe('displayText', () => {
  it('returns the text unchanged while the tashkeel is shown', () => {
    expect(displayText('قَالَ', true)).toBe('قَالَ');
  });

  it('keeps every bracketed passage — where the sources put the Quran — with its tashkeel', () => {
    const hadeethEnc = 'قَالَ تَعَالَى: (وَالْخَيْلَ وَالْبِغَالَ) فَذَكَرَ';
    expect(displayText(hadeethEnc, false)).toBe('قال تعالى: (وَالْخَيْلَ وَالْبِغَالَ) فذكر');
    expect(displayText('فَقَرَأَ ﴿قُلْ هُوَ ٱللَّهُ أَحَدٌ﴾ ثُمَّ', false)).toBe('فقرأ ﴿قُلْ هُوَ ٱللَّهُ أَحَدٌ﴾ ثم');
    expect(displayText('أَخْبَرَ { لَا إِلَٰهَ إِلَّا هُوَ } أَيْ', false)).toBe('أخبر { لَا إِلَٰهَ إِلَّا هُوَ } أي');
  });

  it('handles nested brackets and a stray closing one', () => {
    expect(displayText('ا) بِـ (أَ (بَ) جَ) دَ', false)).toBe('ا) بـ (أَ (بَ) جَ) د');
  });
});

describe('displayHtml', () => {
  it('never touches the Quran Foundation’s Quran spans, nor any tag', () => {
    const html = '<p class="x">قَالَ <span class="arabic qpc-hafs">ٱللَّهُ <b>لَآ</b> إِلَٰهَ</span> هُنَا</p>';
    expect(displayHtml(html, false)).toBe('<p class="x">قال <span class="arabic qpc-hafs">ٱللَّهُ <b>لَآ</b> إِلَٰهَ</span> هنا</p>');
  });

  it('keeps a bracketed passage that a tag splits', () => {
    expect(displayHtml('فَقَالَ {اقْرَأْ<br>بِاسْمِ} ثُمَّ', false)).toBe('فقال {اقْرَأْ<br>بِاسْمِ} ثم');
  });

  it('takes sunnah.com’s [quran] tag away, shown or not, and keeps the ayah after it', () => {
    const body = 'فَقَالَ [quran sura="96" aya_start="1" aya_end="3"]{اقْرَأْ بِاسْمِ رَبِّكَ}';
    expect(displayHtml(body, true)).toBe('فَقَالَ {اقْرَأْ بِاسْمِ رَبِّكَ}');
    expect(displayHtml(body, false)).toBe('فقال {اقْرَأْ بِاسْمِ رَبِّكَ}');
  });
});

describe('plainText', () => {
  it('gives the words without markup, with their tashkeel', () => {
    expect(plainText('<p>قَالَ &quot;نَعَمْ&quot;</p><p>[quran sura="1"]{الْحَمْدُ}</p>')).toBe('قَالَ "نَعَمْ"\n{الْحَمْدُ}');
  });
});

describe('isMarked', () => {
  it('tells a title written with its tashkeel from one with a single mark', () => {
    expect(isMarked('أَوْقَاتٌ وَأَحْوَالٌ')).toBe(true);
    expect(isMarked('فصل: في الأمر بالإخلاص وحسن النيّات')).toBe(false);
    expect(isMarked('الباب السادس في ذكر طبقاتها')).toBe(false);
    expect(isMarked('')).toBe(false);
  });
});
