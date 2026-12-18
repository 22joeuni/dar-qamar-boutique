// Shared pieces and the home page.
import { BRAND, categories, allSizes, egp, waLink, productEnquiry, escapeHtml, freeShippingFrom } from './data.js';
import { state, cartCount } from './store.js';

export const soldOut = (product) => Number(product.stock) <= 0;

const bagIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.3" d="M6 8h12l-1 12H7L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8"/></svg>`;

export const waIcon = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.42 1.27 4.86L2 22l5.31-1.32a9.9 9.9 0 0 0 4.73 1.2c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2Zm0 18.13c-1.5 0-2.9-.4-4.11-1.1l-.3-.18-3.05.76.8-2.97-.19-.31a8.15 8.15 0 0 1-1.25-4.37 8.17 8.17 0 1 1 8.1 8.17Zm4.48-6.12c-.24-.12-1.45-.71-1.67-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06a6.7 6.7 0 0 1-1.97-1.21 7.4 7.4 0 0 1-1.36-1.7c-.14-.24-.02-.37.1-.49.12-.12.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.33-.75-1.81-.2-.48-.4-.4-.55-.41h-.47c-.16 0-.42.06-.64.3-.22.24-.83.81-.83 1.98s.85 2.3.97 2.46c.12.16 1.67 2.55 4.05 3.57.57.24 1.01.39 1.35.5.57.18 1.09.15 1.5.09.46-.07 1.41-.58 1.61-1.13.2-.55.2-1.02.14-1.12-.06-.1-.22-.16-.46-.28Z"/></svg>`;

export const arrow = (back) => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"${back ? ' class="dq-flip"' : ''}><path fill="none" stroke="currentColor" stroke-width="1.4" d="M14 6l-6 6 6 6"/></svg>`;

export const waButton = (text, label = 'اطلبي على واتساب', solid = false) =>
    `<a class="dq-btn dq-btn-wa${solid ? ' dq-btn-wa-solid' : ''}" href="${waLink(text)}" target="_blank" rel="noreferrer">${waIcon}<span>${escapeHtml(label)}</span></a>`;

export function header(route) {
    const count = cartCount();
    const on = (path) => (route === path || route.startsWith(path + '/') ? ' is-on' : '');
    return `<header class="dq-head">
  <p class="dq-head-strip">${BRAND.strip}</p>
  <div class="dq-head-bar">
    <a href="#/shop" class="dq-head-link">المتجر</a>
    <a href="#/" class="dq-brand"><span class="dq-brand-ar">${BRAND.ar}</span><span class="dq-brand-en">${BRAND.en}</span></a>
    <a href="#/cart" class="dq-cart" aria-label="${count > 0 ? `السلة، ${count} قطعة` : 'السلة فاضية'}">${bagIcon}${count > 0 ? `<span class="dq-cart-count" aria-hidden="true">${count}</span>` : ''}</a>
  </div>
  <nav class="dq-nav" aria-label="أقسام المتجر">
    <a href="#/shop" class="dq-nav-link${on('/shop')}">المتجر</a>
    <a href="#/lookbook" class="dq-nav-link${on('/lookbook')}">لوك بوك</a>
    <a href="#/sizes" class="dq-nav-link${on('/sizes')}">دليل المقاسات</a>
    <a href="#/shipping" class="dq-nav-link${on('/shipping')}">الشحن والاسترجاع</a>
  </nav>
</header>`;
}

export function footer() {
    return `<footer class="dq-foot">
  <div class="dq-foot-brand">
    <span class="dq-brand-ar">${BRAND.ar}</span>
    <p class="dq-foot-line">عبايات وأزياء تُخاط على مهل في أتيليه الزمالك، القاهرة. منذ 2019.</p>
  </div>
  <div class="dq-foot-cols">
    <div>
      <p class="dq-foot-title">المتجر</p>
      <a href="#/shop" class="dq-foot-link">كل القطع</a>
      <a href="#/lookbook" class="dq-foot-link">لوك بوك</a>
      <a href="#/sizes" class="dq-foot-link">دليل المقاسات</a>
    </div>
    <div>
      <p class="dq-foot-title">المساعدة</p>
      <a href="#/shipping" class="dq-foot-link">الشحن والاسترجاع</a>
      <a class="dq-foot-link" href="${waLink('أهلاً دار قمر، محتاجة مساعدة')}" target="_blank" rel="noreferrer">كلمينا على واتساب</a>
      <span class="dq-foot-link dq-foot-quiet">السبت إلى الخميس، 11 ص إلى 8 م</span>
    </div>
  </div>
  <p class="dq-foot-note">موقع تجريبي للعرض: الأسماء والأسعار والقطع خيالية، والصور مولّدة للعرض فقط.</p>
  <p class="dq-foot-note dq-foot-admin"><a href="#/admin" class="dq-foot-link">لوحة إدارة المتجر</a></p>
</footer>`;
}

export function card(product) {
    const out = soldOut(product);
    const colours = (product.colours || []).map((c) => `<li style="background:${escapeHtml(c.hex)}" title="${escapeHtml(c.name)}"><span class="dq-sr">${escapeHtml(c.name)}</span></li>`).join('');
    return `<a href="#/p/${encodeURIComponent(product.slug)}" class="dq-card">
  <div class="dq-card-media">
    <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt || product.name)}" loading="lazy" />
    ${out ? '<span class="dq-badge dq-badge-out">نفدت الكمية</span>' : product.is_new ? '<span class="dq-badge">جديد</span>' : ''}
  </div>
  <div class="dq-card-body">
    <p class="dq-card-cat">${escapeHtml(product.category)}</p>
    <h3 class="dq-card-name">${escapeHtml(product.name)}</h3>
    <p class="dq-card-price">${egp(product.price)}</p>
    <ul class="dq-dots" aria-label="الألوان المتاحة">${colours}</ul>
  </div>
</a>`;
}

export function strip(items, label) {
    return `<div class="dq-strip-wrap">
  <div class="dq-strip" data-strip role="region" aria-label="${escapeHtml(label)}">${items.map((p) => `<div class="dq-strip-item">${card(p)}</div>`).join('')}</div>
  <div class="dq-strip-arrows">
    <button type="button" class="dq-strip-arrow" data-act="strip" data-dir="1" aria-label="السابق">${arrow(false)}</button>
    <button type="button" class="dq-strip-arrow" data-act="strip" data-dir="-1" aria-label="التالي">${arrow(true)}</button>
  </div>
</div>`;
}

export const sectionHead = (title, link, linkLabel) =>
    `<div class="dq-section-head"><h2 class="dq-section-title">${escapeHtml(title)}</h2>${link ? `<a href="#${link}" class="dq-section-link">${escapeHtml(linkLabel)}</a>` : ''}</div>`;

export function home() {
    const products = state.products;
    const arrivals = products.filter((p) => p.is_new).slice(0, 8);
    const pick = (category, fallback) => products.find((p) => p.category === category) || products[fallback] || products[0];
    const collections = [
        { label: 'عبايات', path: '/shop/abaya', product: pick('عبايات', 1) },
        { label: 'فساتين', path: '/shop/dresses', product: pick('فساتين', 5) },
        { label: 'قفاطين', path: '/shop/kaftans', product: pick('قفاطين', 9) },
    ].filter((c) => c.product);
    return `<div class="dq-page dq-home" id="dq-top">
  <section class="dq-hero">
    <img class="dq-hero-img" src="photos/hero.jpg" alt="موديل بتمشي جانب حيطة رملية في ضوء العصر، لابسة عباية كتان بلون الرمل" />
    <div class="dq-hero-copy">
      <p class="dq-kicker">مجموعة الشتاء 2026</p>
      <h1 class="dq-hero-title">عبايات تُشبه الهدوء</h1>
      <p class="dq-hero-sub">كريب وكتان وشيفون، تُخاط على مهل في أتيليهنا بالزمالك. قطع محدودة بألوان الأرض.</p>
      <div class="dq-hero-actions">
        <a href="#/shop" class="dq-btn dq-btn-solid">تسوّقي المجموعة</a>
        <a href="#/lookbook" class="dq-btn dq-btn-quiet">شوفي اللوك بوك</a>
      </div>
    </div>
  </section>

  <section class="dq-section">
    ${sectionHead('وصل حديثًا', '/shop', 'كل القطع')}
    ${strip(arrivals.length ? arrivals : products.slice(0, 6), 'وصل حديثًا')}
  </section>

  <section class="dq-section">
    ${sectionHead('المجموعات')}
    <div class="dq-collections">
      ${collections.map((c) => `<a href="#${c.path}" class="dq-collection"><img src="${escapeHtml(c.product.image)}" alt="${escapeHtml(c.product.alt || c.product.name)}" loading="lazy" /><span class="dq-collection-label">${c.label}</span></a>`).join('')}
    </div>
  </section>

  <section class="dq-section dq-atelier">
    <div class="dq-atelier-media"><img src="photos/atelier.jpg" alt="إيدين بتطرّز خيط ذهبي على قماش أسود مشدود على إطار خشب" loading="lazy" /></div>
    <div class="dq-atelier-copy">
      <p class="dq-kicker">من الأتيليه</p>
      <h2 class="dq-section-title">قطعة واحدة، إيدين ست واحدة</h2>
      <p class="dq-body">بنعمل 30 قطعة من كل تصميم في الشهر، عشان الغرزة تاخد وقتها والقماش ما يتزحمش على الماكينة. التطريز بيتعمل قبل التجميع، والقص والملابس بتتراجع على الموديل قبل ما تتغلف.</p>
      <p class="dq-body dq-quiet">لو عايزة طول أو كم مختلف، التعديل بياخد 3 أيام عمل.</p>
      <a href="#/lookbook" class="dq-textlink">اقرئي حكاية المجموعة</a>
    </div>
  </section>

  <section class="dq-section dq-services">
    <div class="dq-service"><p class="dq-service-title">شحن لكل المحافظات</p><p class="dq-service-line">القاهرة والجيزة من 70 ج.م، ويوصلك في 2 إلى 3 أيام عمل.</p></div>
    <div class="dq-service"><p class="dq-service-title">استبدال مجاني مرة</p><p class="dq-service-line">لو المقاس مش مظبوط، نستبدله خلال 14 يوم من الاستلام.</p></div>
    <div class="dq-service"><p class="dq-service-title">دفع عند الاستلام</p><p class="dq-service-line">أو تحويل إنستاباي وفودافون كاش قبل الشحن.</p></div>
  </section>

  <section class="dq-section dq-wa-band">
    <div>
      <h2 class="dq-section-title">محتارة في المقاس؟</h2>
      <p class="dq-body">ابعتيلنا طولك ومقاسك المعتاد على واتساب، ونساعدك تختاري القطعة الصح قبل ما تطلبي.</p>
    </div>
    ${waButton('أهلاً دار قمر، محتاجة مساعدة في اختيار المقاس', 'اسألي عن المقاس', true)}
  </section>

  <section class="dq-section dq-quote">
    <p class="dq-quote-text">«القطعة الحلوة مش اللي بتلفت، القطعة الحلوة هي اللي بتريّح.»</p>
    <p class="dq-quote-by">هدى، مؤسسة دار قمر</p>
  </section>

  <p class="dq-note-inline">الأسعار شاملة الضريبة. الشحن مجاني للطلبات فوق ${egp(freeShippingFrom)}.</p>
</div>`;
}

export { categories, allSizes, productEnquiry, escapeHtml };
