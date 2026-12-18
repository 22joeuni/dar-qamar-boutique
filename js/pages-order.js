// Cart, checkout and the information pages.
import { egp, escapeHtml, freeShippingFrom, governorates, payments, sizeChart, lookbook, waLink, orderMessage } from './data.js';
import { state, cartCount, cartSubtotal, setLineQty, removeLine, clearCart, createOrder } from './store.js';
import { waButton } from './views.js';

export const co = {
    name: '', phone: '', governorate: '', address: '', notes: '',
    payment: payments[0], errors: {}, order: null, saving: false, failed: '',
};

export function resetCheckout() {
    co.name = ''; co.phone = ''; co.governorate = ''; co.address = ''; co.notes = '';
    co.payment = payments[0]; co.errors = {}; co.order = null; co.saving = false; co.failed = '';
}

const feeFor = (name) => (governorates.find((g) => g.name === name) || {}).fee || 0;
export const shippingNow = () => (co.governorate ? (cartSubtotal() >= freeShippingFrom ? 0 : feeFor(co.governorate)) : null);
export const totalNow = () => cartSubtotal() + (shippingNow() || 0);

function summary(shipping) {
    const subtotal = cartSubtotal();
    const total = subtotal + (shipping || 0);
    return `<dl class="dq-summary">
    <div><dt>المجموع الفرعي</dt><dd>${egp(subtotal)}</dd></div>
    <div><dt>الشحن</dt><dd>${shipping === null ? 'يُحسب حسب المحافظة' : shipping === 0 ? 'مجاني' : egp(shipping)}</dd></div>
    <div class="dq-summary-total"><dt>${shipping === null ? 'الإجمالي قبل الشحن' : 'الإجمالي'}</dt><dd>${egp(total)}</dd></div>
    ${subtotal < freeShippingFrom
            ? `<p class="dq-summary-hint">باقي ${egp(freeShippingFrom - subtotal)} وتوصلك مجانًا.</p>`
            : '<p class="dq-summary-hint">الشحن مجاني على الطلب ده.</p>'}
  </dl>`;
}

export function cartView() {
    if (state.cart.length === 0) {
        return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">السلة</p>
    <h1 class="dq-page-title">السلة فاضية</h1>
    <p class="dq-body">لسه ما اخترتيش حاجة. شوفي المجموعة، والقطع المحدودة بتخلص بسرعة.</p>
  </header>
  <a href="#/shop" class="dq-btn dq-btn-solid">تسوّقي المجموعة</a>
</div>`;
    }
    const lines = state.cart.map((line, index) => `<li class="dq-line">
    <img class="dq-line-img" src="${escapeHtml(line.image)}" alt="${escapeHtml(line.name)}" loading="lazy" />
    <div class="dq-line-body">
      <a href="#/p/${encodeURIComponent(line.slug)}" class="dq-line-name">${escapeHtml(line.name)}</a>
      <p class="dq-line-meta">مقاس ${escapeHtml(line.size)} · ${escapeHtml(line.colour)}</p>
      <p class="dq-line-price">${egp(line.price * line.qty)}</p>
      <div class="dq-line-actions">
        <div class="dq-stepper">
          <button type="button" class="dq-stepper-btn" data-act="line-qty" data-i="${index}" data-dir="-1" ${line.qty <= 1 ? 'disabled' : ''} aria-label="أقل">−</button>
          <span class="dq-stepper-value">${line.qty}</span>
          <button type="button" class="dq-stepper-btn" data-act="line-qty" data-i="${index}" data-dir="1" ${line.qty >= 9 ? 'disabled' : ''} aria-label="أكثر">+</button>
        </div>
        <button type="button" class="dq-remove" data-act="line-remove" data-i="${index}">شيلها</button>
      </div>
    </div>
  </li>`).join('');

    return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">السلة</p>
    <h1 class="dq-page-title">${cartCount()} قطعة في السلة</h1>
  </header>
  <ul class="dq-lines">${lines}</ul>
  <div class="dq-cart-foot">
    ${summary(null)}
    <div class="dq-cart-actions">
      <a href="#/checkout" class="dq-btn dq-btn-solid dq-btn-wide">إتمام الطلب</a>
      <a href="#/shop" class="dq-btn dq-btn-quiet dq-btn-wide">كمّلي تسوّق</a>
    </div>
    <p class="dq-note-inline">الطلب بيتسجل في المتجر وبيتبعت على واتساب، وبنأكد المقاس والميعاد قبل الشحن.</p>
  </div>
</div>`;
}

export async function submitOrder() {
    const errors = {};
    if (co.name.trim().length < 3) errors.name = 'اكتبي الاسم بالكامل';
    if (!/^01[0-9]{9}$/.test(co.phone.trim())) errors.phone = 'رقم موبايل مصري من 11 رقم، يبدأ ب 01';
    if (!co.governorate) errors.governorate = 'اختاري المحافظة';
    if (co.address.trim().length < 10) errors.address = 'اكتبي العنوان بالتفصيل: الشارع، رقم العمارة، الدور';
    co.errors = errors;
    co.failed = '';
    if (Object.keys(errors).length > 0) return { ok: false };
    if (state.cart.length === 0) return { ok: false };

    const shipping = shippingNow() || 0;
    const total = totalNow();
    const items = state.cart.map((line) => ({
        slug: line.slug, name: line.name, size: line.size, colour: line.colour, qty: line.qty, price: line.price,
    }));
    co.saving = true;
    try {
        const row = await createOrder({
            customer_name: co.name.trim(),
            phone: co.phone.trim(),
            governorate: co.governorate,
            address: co.address.trim(),
            notes: co.notes.trim(),
            payment: co.payment,
            items,
            subtotal: cartSubtotal(),
            shipping,
            total,
        });
        co.order = {
            code: (row && row.code) || '',
            total,
            text: orderMessage({
                code: (row && row.code) || '',
                items, subtotal: cartSubtotal(), shipping, total,
                customer_name: co.name.trim(), phone: co.phone.trim(),
                governorate: co.governorate, address: co.address.trim(),
                payment: co.payment, notes: co.notes.trim(),
            }),
        };
        clearCart();
        co.saving = false;
        return { ok: true };
    } catch (error) {
        co.saving = false;
        co.failed = 'الطلب ما اتسجلش. اتأكدي من النت وجرّبي تاني، أو ابعتيه على واتساب.';
        return { ok: false, error };
    }
}

function confirmation() {
    const first = co.name.trim().split(' ')[0] || '';
    return `<div class="dq-page dq-done" id="dq-top">
  <p class="dq-kicker">تم تسجيل الطلب</p>
  <h1 class="dq-page-title">طلبك جاهز يا ${escapeHtml(first)}</h1>
  <p class="dq-body">رقم الطلب <bdi>${escapeHtml(co.order.code)}</bdi>، بإجمالي ${egp(co.order.total)}. الطلب اتسجل في المتجر، وآخر خطوة إنك تفتحي واتساب وتبعتيه زي ما هو.</p>
  <div class="dq-order-preview">
    <pre class="dq-order-text">${escapeHtml(co.order.text)}</pre>
    <div class="dq-order-tools">
      <div class="dq-copy">
        <button type="button" class="dq-btn dq-btn-quiet" data-act="copy">انسخي الطلب</button>
        <p class="dq-copy-note" role="status" data-copy-note></p>
      </div>
      <a class="dq-btn dq-btn-wa dq-btn-wa-solid" href="${waLink(co.order.text)}" target="_blank" rel="noreferrer">افتحي واتساب وأرسلي الطلب</a>
    </div>
  </div>
  <div class="dq-order-next">
    <p class="dq-body dq-quiet">لو واتساب مش مفتوح على جهازك، انسخي الطلب وابعتيه لأي رقم للمتجر. رقم الطلب بيساعدنا نلاقيه.</p>
    <button type="button" class="dq-btn dq-btn-quiet" data-act="new-order">اطلبي حاجة تانية</button>
  </div>
</div>`;
}

export function checkoutView() {
    if (co.order) return confirmation();
    if (state.cart.length === 0) {
        return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head"><h1 class="dq-page-title">السلة فاضية</h1><p class="dq-body">مفيش حاجة تتبعت. اختاري قطعة الأول.</p></header>
  <a href="#/shop" class="dq-btn dq-btn-solid">تسوّقي المجموعة</a>
</div>`;
    }
    const shipping = shippingNow();
    const mini = state.cart.map((line) => `<li><span>${escapeHtml(line.name)} · ${escapeHtml(line.size)} · ${escapeHtml(line.colour)} × ${line.qty}</span><span>${egp(line.price * line.qty)}</span></li>`).join('');
    const err = (key) => (co.errors[key] ? `<span class="dq-error">${co.errors[key]}</span>` : '');

    return `<div class="dq-page" id="dq-top">
  <a href="#/cart" class="dq-back">رجوع للسلة</a>
  <header class="dq-page-head">
    <p class="dq-kicker">الطلب</p>
    <h1 class="dq-page-title">بيانات التوصيل</h1>
    <p class="dq-body">الطلب بيتسجل في المتجر وبيتبعت على واتساب، ومنأكدش أي حاجة غير بعد ردنا عليك.</p>
  </header>

  <div class="dq-checkout">
    <div class="dq-form">
      <label class="dq-field">
        <span class="dq-field-label">الاسم</span>
        <input class="dq-input${co.errors.name ? ' is-error' : ''}" data-field="name" value="${escapeHtml(co.name)}" autocomplete="name" placeholder="مثال: منة عبد الرحمن" />
        ${err('name')}
      </label>
      <label class="dq-field">
        <span class="dq-field-label">رقم الموبايل</span>
        <input class="dq-input dq-input-ltr${co.errors.phone ? ' is-error' : ''}" data-field="phone" value="${escapeHtml(co.phone)}" inputmode="numeric" autocomplete="tel" placeholder="01xxxxxxxxx" dir="ltr" />
        ${err('phone')}
      </label>
      <label class="dq-field">
        <span class="dq-field-label">المحافظة</span>
        <select class="dq-input${co.errors.governorate ? ' is-error' : ''}" data-field="governorate">
          <option value="">اختاري المحافظة</option>
          ${governorates.map((g) => `<option value="${escapeHtml(g.name)}"${co.governorate === g.name ? ' selected' : ''}>${escapeHtml(g.name)} · ${g.fee} ج.م</option>`).join('')}
        </select>
        ${err('governorate')}
      </label>
      <label class="dq-field">
        <span class="dq-field-label">العنوان بالتفصيل</span>
        <textarea class="dq-input dq-textarea${co.errors.address ? ' is-error' : ''}" data-field="address" rows="3" placeholder="الشارع، رقم العمارة، الدور، علامة مميزة">${escapeHtml(co.address)}</textarea>
        ${err('address')}
      </label>
      <div class="dq-field">
        <span class="dq-field-label">طريقة الدفع</span>
        <div class="dq-filter-row" role="group" aria-label="طريقة الدفع">
          ${payments.map((item) => `<button type="button" class="dq-chip${co.payment === item ? ' is-on' : ''}" aria-pressed="${co.payment === item}" data-act="pay" data-val="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join('')}
        </div>
      </div>
      <label class="dq-field">
        <span class="dq-field-label">ملاحظات (اختياري)</span>
        <textarea class="dq-input dq-textarea" data-field="notes" rows="2" placeholder="مثال: محتاجة الطول 145 سم، أو الاتصال قبل التوصيل">${escapeHtml(co.notes)}</textarea>
      </label>
      ${co.failed ? `<p class="dq-error dq-error-block" role="alert">${co.failed}</p>` : ''}
    </div>

    <aside class="dq-checkout-aside">
      <ul class="dq-mini-lines">${mini}</ul>
      ${summary(shipping)}
      <button type="button" class="dq-btn dq-btn-solid dq-btn-wide" data-act="place"${co.saving ? ' disabled' : ''}>${co.saving ? 'بنسجل الطلب…' : 'أرسلي الطلب'}</button>
      <p class="dq-note-inline">الطلب بيتسجل عندنا، وبيتفتح واتساب برسالة فيها الطلب كامل. مش بيتم أي دفع على الموقع.</p>
    </aside>
  </div>
</div>`;
}

export function lookbookView() {
    const shots = [
        { src: 'photos/look-1.jpg', alt: 'إيدين ماسكة كم عباية سوداء عليه تطريز، في ضوء دافي', ...lookbook[0] },
        { src: 'photos/look-2.jpg', alt: 'ستات لابسين عبايات على بلكونة قديمة في القاهرة وقت الغروب', ...lookbook[1] },
        { src: 'photos/look-3.jpg', alt: 'قماش كريب بلون الرمل وشيفون أسود مطويين على سطح حجري', ...lookbook[2] },
        { src: 'photos/look-4.jpg', alt: 'موديل لابسة عباية سوداء ماشية في طرقة حجرية بأقواس', ...lookbook[3] },
    ];
    return `<div class="dq-page dq-look" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">لوك بوك · شتاء 2026</p>
    <h1 class="dq-page-title">حكاية المجموعة</h1>
    <p class="dq-body dq-page-intro">صوّرناها على سطح الأتيليه في الزمالك، في آخر النهار. أربع تفاصيل بتقول اللي بنعمله: التطريز، والضوء، والخامة، والمشية.</p>
  </header>
  ${shots.map((shot, index) => `<section class="dq-look-block${index % 2 === 1 ? ' is-flipped' : ''}">
    <div class="dq-look-media"><img src="${shot.src}" alt="${shot.alt}" loading="lazy" /></div>
    <div class="dq-look-copy">
      <p class="dq-look-index">0${index + 1}</p>
      <h2 class="dq-look-title">${shot.title}</h2>
      <p class="dq-body">${shot.text}</p>
    </div>
  </section>`).join('')}
  <section class="dq-section dq-wa-band">
    <div>
      <h2 class="dq-section-title">عايزة تشوفي القطع على الطبيعة؟</h2>
      <p class="dq-body">الأتيليه مفتوح للزيارة بالمعاد في الزمالك. ابعتيلنا على واتساب ونحدد معاد.</p>
    </div>
    <a href="#/shop" class="dq-btn dq-btn-solid">شوفي المجموعة</a>
  </section>
</div>`;
}

export function sizesView() {
    const rows = sizeChart.map((row) => `<tr><th scope="row">${row.size}</th><td>${row.bust}</td><td>${row.waist}</td><td>${row.hips}</td><td>${row.length}</td></tr>`).join('');
    return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">دليل المقاسات</p>
    <h1 class="dq-page-title">مقاسك في دقيقة</h1>
    <p class="dq-body dq-page-intro">كل المقاسات بالسنتيمتر ومقاسة على القطعة مفرودة، مش على الجسم. لو بينك وبين مقاسين، خدي الأكبر للقطع الواسعة والأصغر للضيقة.</p>
  </header>
  <section class="dq-section">
    <h2 class="dq-section-title">جدول المقاسات</h2>
    <div class="dq-table-scroll">
      <table class="dq-table dq-table-num">
        <thead><tr><th scope="col">المقاس</th><th scope="col">الصدر</th><th scope="col">الوسط</th><th scope="col">الأرداف</th><th scope="col">الطول</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="dq-note-inline">طول الكم من 58 إلى 61 سم حسب المقاس. القياسات تقريبية بفارق سنتيمتر واحد. القفطان «فاطمة» بيجي أطول 3 سم من الجدول.</p>
  </section>
  <section class="dq-section">
    <h2 class="dq-section-title">إزاي تاخدي مقاسك</h2>
    <ol class="dq-steps">
      <li><span class="dq-step-title">الصدر</span> لفي المتر على أوسع جزء من الصدر، من غير ما تشديه.</li>
      <li><span class="dq-step-title">الوسط</span> قيسي عند أضيق جزء، وانت واقفة مفرودة.</li>
      <li><span class="dq-step-title">الأرداف</span> قيسي عند أوسع جزء، والمتر موازي للأرض.</li>
    </ol>
  </section>
  <section class="dq-section">
    <h2 class="dq-section-title">تعديل الطول</h2>
    <p class="dq-body">لو الطول مش مظبوط، بنقصّر العباية أو الفستان في الأتيليه بـ 150 ج.م، والتعديل بياخد 3 أيام عمل. اكتبي الطول المطلوب في ملاحظات الطلب.</p>
    <a href="#/shop" class="dq-textlink">شوفي القطع المتاحة</a>
  </section>
  <section class="dq-section dq-wa-band">
    <div><h2 class="dq-section-title">مش متأكدة من المقاس؟</h2><p class="dq-body">ابعتيلنا طولك ومقاسك المعتاد على واتساب، ونساعدك تختاري.</p></div>
    ${waButton('أهلاً دار قمر، طولي ... ومقاسي المعتاد ... ممكن تساعدوني أختار؟', 'اسألي عن المقاس', true)}
  </section>
</div>`;
}

const zones = [
    { zone: 'القاهرة والجيزة', fee: '70 ج.م', time: '2 إلى 3 أيام عمل' },
    { zone: 'الإسكندرية والدلتا والقناة', fee: '90 ج.م', time: '3 إلى 4 أيام عمل' },
    { zone: 'الصعيد وسيناء والبحر الأحمر', fee: '110 ج.م', time: '4 إلى 6 أيام عمل' },
];

const returns = [
    'الاسترجاع خلال 14 يوم من يوم الاستلام، بشرط إن القطعة ما اتستخدمتش والغلاف الأصلي موجود.',
    'الاستبدال مجاني مرة واحدة للمقاس أو اللون، والشحن علينا.',
    'الإيشاربات والقطع اللي بتتخاط بمقاس مخصوص مش بترجع، إلا لو فيها عيب صناعة.',
    'التطريز اليدوي بيختلف شوية من قطعة لقطعة، وده مش عيب.',
    'لو القطعة وصلت فيها عيب، ابعتيلنا صورة على واتساب في أول 48 ساعة وبنستبدلها.',
];

const faqs = [
    { q: 'الطلب بيوصل إمتى؟', a: 'بنشحن في نفس اليوم للطلبات اللي بتتأكد قبل 3 العصر، والشحن بياخد من 2 إلى 6 أيام عمل حسب المحافظة.' },
    { q: 'أقدر أدفع عند الاستلام؟', a: 'أيوه، الدفع عند الاستلام متاح لكل المحافظات. ولو تحبي تحولي قبل الشحن، إنستاباي وفودافون كاش متاحين.' },
    { q: 'ينفع أعدّل الطول أو الكم؟', a: 'ينفع في أغلب القطع، والتعديل بياخد 3 أيام عمل وبيتكلف 150 ج.م. اكتبيها في الملاحظات أو على واتساب.' },
    { q: 'بتشحنوا بره مصر؟', a: 'لسه بنشحن داخل مصر بس. قريبًا الخليج.' },
];

export function shippingView() {
    return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">الشحن والاسترجاع</p>
    <h1 class="dq-page-title">كل حاجة قبل ما تطلبي</h1>
    <p class="dq-body dq-page-intro">بنشحن لكل محافظات مصر، والشحن مجاني للطلبات فوق ${egp(freeShippingFrom)}.</p>
  </header>
  <section class="dq-section">
    <h2 class="dq-section-title">مصاريف الشحن</h2>
    <table class="dq-table">
      <thead><tr><th scope="col">المنطقة</th><th scope="col">الشحن</th><th scope="col">المدة</th></tr></thead>
      <tbody>${zones.map((z) => `<tr><th scope="row">${z.zone}</th><td>${z.fee}</td><td>${z.time}</td></tr>`).join('')}</tbody>
    </table>
    <p class="dq-note-inline">الشحن مجاني للطلبات فوق ${egp(freeShippingFrom)}. الطلبات بتتغلّف في كيس قماش بيتبعت مع القطعة.</p>
  </section>
  <section class="dq-section">
    <h2 class="dq-section-title">الدفع</h2>
    <ul class="dq-list">
      <li>عند الاستلام، في كل المحافظات.</li>
      <li>إنستاباي أو فودافون كاش قبل الشحن، وبنبعتلك تأكيد التحويل على واتساب.</li>
      <li>مفيش دفع أونلاين على الموقع، الطلب كله بيتأكد على واتساب.</li>
    </ul>
  </section>
  <section class="dq-section">
    <h2 class="dq-section-title">الاسترجاع والاستبدال</h2>
    <ul class="dq-list">${returns.map((item) => `<li>${item}</li>`).join('')}</ul>
    <p class="dq-note-inline">مصاريف شحن الاسترجاع (غير الاستبدال) على العميل، ما عدا حالات العيب.</p>
  </section>
  <section class="dq-section">
    <h2 class="dq-section-title">أسئلة متكررة</h2>
    <div class="dq-accordion">${faqs.map((faq) => `<div class="dq-accordion-item"><p class="dq-faq-q">${faq.q}</p><p class="dq-body">${faq.a}</p></div>`).join('')}</div>
  </section>
  <section class="dq-section dq-wa-band">
    <div><h2 class="dq-section-title">سؤال تاني؟</h2><p class="dq-body">كلمينا على واتساب من 11 ص إلى 8 م، السبت للخميس.</p></div>
    ${waButton('أهلاً دار قمر، عندي سؤال عن الشحن أو الاسترجاع', 'اسألي على واتساب', true)}
  </section>
</div>`;
}
