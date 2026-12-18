// Shop listing and the single product page.
import { categories, allSizes, egp, escapeHtml, productEnquiry, freeShippingFrom } from './data.js';
import { state, addToCart } from './store.js';
import { card, strip, sectionHead, waButton, soldOut } from './views.js';

const ALL = 'الكل';
const catSlugs = { abaya: 'عبايات', dresses: 'فساتين', kaftans: 'قفاطين', sets: 'أطقم', scarves: 'إيشاربات' };

export const shopFilters = { category: ALL, size: ALL, available: false };
export const pdp = { slug: '', colour: '', size: '', qty: 1, open: 'fabric', added: false };

export function resetFilters() {
    shopFilters.category = ALL;
    shopFilters.size = ALL;
    shopFilters.available = false;
}

export function setCategoryFromRoute(slug) {
    const mapped = catSlugs[slug];
    if (mapped) shopFilters.category = mapped;
}

export function shopView() {
    const products = state.products;
    const shown = products.filter((p) => {
        if (shopFilters.category !== ALL && p.category !== shopFilters.category) return false;
        if (shopFilters.size !== ALL && !(p.sizes || []).includes(shopFilters.size)) return false;
        if (shopFilters.available && soldOut(p)) return false;
        return true;
    });
    const filtered = shopFilters.category !== ALL || shopFilters.size !== ALL || shopFilters.available;
    const chip = (item, kind) => `<button type="button" class="dq-chip${kind === 'size' ? ' dq-chip-size' : ''}${(kind === 'size' ? shopFilters.size : shopFilters.category) === item ? ' is-on' : ''}" aria-pressed="${(kind === 'size' ? shopFilters.size : shopFilters.category) === item}" data-act="${kind === 'size' ? 'size' : 'cat'}" data-val="${escapeHtml(item)}">${escapeHtml(item)}</button>`;

    return `<div class="dq-page" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">المتجر</p>
    <h1 class="dq-page-title">كل القطع</h1>
    <p class="dq-body dq-page-intro">${products.length} قطعة في المجموعة الحالية، بألوان الأرض وخامات تتنفّس. اختاري القسم والمقاس، ونعرض اللي متاح.</p>
  </header>

  <div class="dq-filters">
    <div class="dq-filter-row" role="group" aria-label="القسم">${[ALL, ...categories].map((item) => chip(item, 'cat')).join('')}</div>
    <div class="dq-filter-row" role="group" aria-label="المقاس">${[ALL, ...allSizes].map((item) => chip(item, 'size')).join('')}</div>
    <div class="dq-filter-foot">
      <button type="button" class="dq-toggle${shopFilters.available ? ' is-on' : ''}" aria-pressed="${shopFilters.available}" data-act="avail"><span class="dq-toggle-dot" aria-hidden="true"></span> المتوفر فقط</button>
      <p class="dq-count" aria-live="polite">${shown.length === products.length ? `${products.length} قطعة` : `${shown.length} من ${products.length} قطعة`}</p>
      ${filtered ? '<button type="button" class="dq-clear" data-act="clear">مسح الفلاتر</button>' : ''}
    </div>
  </div>

  ${shown.length === 0
        ? `<div class="dq-empty">
      <p class="dq-empty-title">مفيش قطع بالمقاس ده في القسم اللي اخترتيه</p>
      <p class="dq-body">جرّبي مقاس تاني، أو امسحي الفلاتر وشوفي المجموعة كلها.</p>
      <button type="button" class="dq-btn dq-btn-solid" data-act="clear">امسحي الفلاتر</button>
    </div>`
        : `<div class="dq-grid">${shown.map(card).join('')}</div>`}

  <p class="dq-note-inline">القطع بتتخاط بكميات محدودة. لو القطعة نفدت، ابعتيلنا على واتساب ونبلّغك أول ما ترجع.</p>
</div>`;
}

export function openProduct(slug) {
    const product = state.products.find((p) => p.slug === slug);
    pdp.slug = slug;
    pdp.added = false;
    pdp.qty = 1;
    pdp.open = 'fabric';
    pdp.colour = product && (product.colours || [])[0] ? product.colours[0].name : '';
    pdp.size = product && (product.sizes || [])[0] ? product.sizes[0] : '';
    return product;
}

export function addCurrentToCart() {
    const product = state.products.find((p) => p.slug === pdp.slug);
    if (!product || soldOut(product)) return false;
    addToCart(product, pdp.size, pdp.colour, pdp.qty);
    pdp.added = true;
    return true;
}

const sections = [
    { title: 'الخامة والعناية', key: 'fabric' },
    { title: 'المقاس والقَصّة', key: 'fit' },
    { title: 'الشحن والاسترجاع', key: 'ship' },
];

export function productView(slug) {
    const product = state.products.find((p) => p.slug === slug);
    if (!product) {
        return `<div class="dq-page" id="dq-top">
  <h1 class="dq-page-title">القطعة مش موجودة</h1>
  <p class="dq-body">يمكن الرابط قديم. ارجعي للمتجر وشوفي المجموعة.</p>
  <a href="#/shop" class="dq-btn dq-btn-solid">رجوع للمتجر</a>
</div>`;
    }
    if (pdp.slug !== slug) openProduct(slug);
    const out = soldOut(product);
    const related = state.products.filter((p) => p.slug !== product.slug && p.category === product.category).slice(0, 4);
    const also = related.length ? related : state.products.filter((p) => p.slug !== product.slug).slice(0, 4);
    const colours = (product.colours || []).map((c) => `<button type="button" class="dq-swatch${pdp.colour === c.name ? ' is-on' : ''}" style="background:${escapeHtml(c.hex)}" aria-pressed="${pdp.colour === c.name}" aria-label="${escapeHtml(c.name)}" data-act="colour" data-val="${escapeHtml(c.name)}"><span class="dq-sr">${escapeHtml(c.name)}</span></button>`).join('');
    const sizes = (product.sizes || []).map((s) => `<button type="button" class="dq-size${pdp.size === s ? ' is-on' : ''}" aria-pressed="${pdp.size === s}" data-act="size-pick" data-val="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('');
    const acc = sections.map((section) => `<div class="dq-accordion-item">
      <button type="button" class="dq-accordion-btn" aria-expanded="${pdp.open === section.key}" data-act="acc" data-val="${section.key}">
        <span>${section.title}</span><span class="dq-accordion-sign" aria-hidden="true">${pdp.open === section.key ? '−' : '+'}</span>
      </button>
      ${pdp.open === section.key ? `<div class="dq-accordion-panel">
        ${section.key === 'fabric' ? `<ul class="dq-list">${(product.details || []).map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>` : ''}
        ${section.key === 'fit' ? `<p class="dq-body">${escapeHtml(product.fit || '')}</p>` : ''}
        ${section.key === 'ship' ? `<div class="dq-body"><p>الشحن 70 ج.م للقاهرة والجيزة، و110 ج.م للمحافظات. مجاني فوق ${egp(freeShippingFrom)}.</p><p>الاستبدال مجاني مرة واحدة خلال 14 يوم من الاستلام، بشرط إن القطعة ما اتستخدمتش والغلاف الأصلي موجود.</p></div>` : ''}
      </div>` : ''}
    </div>`).join('');

    return `<div class="dq-page dq-product" id="dq-top">
  <a href="#/shop" class="dq-back">رجوع للمتجر</a>
  <div class="dq-product-top">
    <div class="dq-product-media">
      <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.alt || product.name)}" />
      ${out ? '<span class="dq-badge dq-badge-out">نفدت الكمية</span>' : ''}
    </div>
    <div class="dq-product-info">
      <p class="dq-kicker">${escapeHtml(product.category)}</p>
      <h1 class="dq-product-name">${escapeHtml(product.name)}</h1>
      <p class="dq-product-price">${egp(product.price)}</p>
      <p class="dq-product-line">${escapeHtml(product.line || '')}</p>

      <div class="dq-option">
        <p class="dq-option-label">اللون: <span>${escapeHtml(pdp.colour)}</span></p>
        <div class="dq-swatches">${colours}</div>
      </div>

      <div class="dq-option">
        <p class="dq-option-label">المقاس: <span>${escapeHtml(pdp.size)}</span> <a href="#/sizes" class="dq-option-link">دليل المقاسات</a></p>
        <div class="dq-sizes">${sizes}</div>
      </div>

      ${out
            ? '<p class="dq-soldout-note">القطعة دي نفدت من المجموعة الحالية. سيبيلنا رسالة على واتساب ونبلّغك أول ما ترجع، أو نجهّزها لك بالطلب.</p>'
            : `<div class="dq-option">
        <p class="dq-option-label">الكمية</p>
        <div class="dq-stepper">
          <button type="button" class="dq-stepper-btn" data-act="qty" data-dir="-1" ${pdp.qty <= 1 ? 'disabled' : ''} aria-label="أقل">−</button>
          <span class="dq-stepper-value" aria-live="polite">${pdp.qty}</span>
          <button type="button" class="dq-stepper-btn" data-act="qty" data-dir="1" ${pdp.qty >= 9 ? 'disabled' : ''} aria-label="أكثر">+</button>
        </div>
      </div>`}

      <div class="dq-product-actions">
        <button type="button" class="dq-btn dq-btn-solid dq-btn-wide" data-act="add" ${out ? 'disabled' : ''}>${out ? 'نفدت الكمية' : 'أضيفي للسلة'}</button>
        ${waButton(productEnquiry(product, pdp.size, pdp.colour), out ? 'اسألي عن التوفر' : 'اطلبي على واتساب')}
      </div>

      ${pdp.added ? `<p class="dq-added" role="status">اتضافت للسلة: ${escapeHtml(product.name)}، مقاس ${escapeHtml(pdp.size)}، ${escapeHtml(pdp.colour)}. <a href="#/cart" class="dq-textlink">روحي للسلة</a></p>` : ''}

      <div class="dq-accordion">${acc}</div>
    </div>
  </div>

  <section class="dq-section">
    ${sectionHead('قد يعجبك كمان', '/shop', 'كل القطع')}
    ${strip(also, 'قد يعجبك كمان')}
  </section>
</div>`;
}
