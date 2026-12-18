// Admin dashboard: orders and products.
import { egp, escapeHtml, statusLabel, statusOrder, categories, allSizes } from './data.js';
import { state, fetchOrders, updateOrderStatus, saveProduct, signIn, signOut, fetchProducts } from './store.js';

export const admin = {
    tab: 'orders',
    orders: [],
    products: [],
    editing: null,
    message: '',
    error: '',
    busy: false,
    loaded: false,
};

export function adminReset() {
    admin.orders = [];
    admin.products = [];
    admin.editing = null;
    admin.message = '';
    admin.error = '';
    admin.busy = false;
    admin.loaded = false;
}

export async function adminLoad() {
    admin.busy = true;
    admin.error = '';
    try {
        const [orders, products] = await Promise.all([fetchOrders(), fetchProducts()]);
        admin.orders = orders;
        admin.products = products;
        admin.loaded = true;
    } catch (error) {
        console.error('boutique adminLoad failed', error);
        admin.error = 'مش قادر أجيب البيانات. اتأكد من الصلاحيات أو من الاتصال.';
    }
    admin.busy = false;
}

export async function adminSignIn(email, password) {
    admin.error = '';
    admin.busy = true;
    try {
        await signIn(email, password);
        admin.busy = false;
        if (!state.isAdmin) {
            admin.error = 'الحساب ده مش من إداريي المتجر.';
            await signOut();
            return false;
        }
        await adminLoad();
        return true;
    } catch (error) {
        admin.busy = false;
        admin.error = 'الإيميل أو كلمة السر مش مظبوطين.';
        return false;
    }
}

export async function adminSignOut() {
    await signOut();
    adminReset();
}

export async function adminSetStatus(id, status) {
    admin.error = '';
    admin.message = '';
    try {
        await updateOrderStatus(id, status);
        const row = admin.orders.find((order) => order.id === id);
        if (row) row.status = status;
        admin.message = 'اتحدّثت حالة الطلب.';
        return true;
    } catch (error) {
        admin.error = 'الحالة ما اتغيرتش. جرّبي تاني.';
        return false;
    }
}

const slugify = (text) => String(text || '').trim().toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `p-${Date.now().toString(36)}`;

export async function adminSaveProduct(fields) {
    admin.error = '';
    admin.message = '';
    const payload = {
        id: fields.id || undefined,
        slug: fields.slug || slugify(fields.name),
        name: fields.name,
        category: fields.category,
        price: Number(fields.price) || 0,
        stock: Number(fields.stock) || 0,
        image: fields.image,
        alt: fields.alt || fields.name,
        line: fields.line || '',
        fit: fields.fit || '',
        is_new: Boolean(fields.is_new),
        active: Boolean(fields.active),
        sort_order: Number(fields.sort_order) || 100,
        sizes: fields.sizes,
        colours: fields.colours,
        details: fields.details,
    };
    try {
        await saveProduct(payload);
        await adminLoad();
        admin.editing = null;
        admin.message = 'المنتج اتحفظ.';
        return true;
    } catch (error) {
        console.error('boutique saveProduct failed', error);
        admin.error = 'المنتج ما اتحفظش. اتأكدي إن الـ slug مش مستخدم وإن الصلاحيات مظبوطة.';
        return false;
    }
}

function signInView() {
    return `<div class="dq-page dq-admin" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">لوحة الإدارة</p>
    <h1 class="dq-page-title">دخول المتجر</h1>
    <p class="dq-body">الطلبات والمنتجات بتظهر هنا ل إداريي المتجر بس.</p>
  </header>
  <form class="dq-form dq-admin-form" data-admin-signin>
    <label class="dq-field">
      <span class="dq-field-label">الإيميل</span>
      <input class="dq-input dq-input-ltr" name="email" type="email" autocomplete="username" dir="ltr" required />
    </label>
    <label class="dq-field">
      <span class="dq-field-label">كلمة السر</span>
      <input class="dq-input dq-input-ltr" name="password" type="password" autocomplete="current-password" dir="ltr" required />
    </label>
    ${admin.error ? `<p class="dq-error dq-error-block" role="alert">${escapeHtml(admin.error)}</p>` : ''}
    <button type="submit" class="dq-btn dq-btn-solid"${admin.busy ? ' disabled' : ''}>${admin.busy ? 'بندخل…' : 'دخول'}</button>
    <p class="dq-note-inline">الحساب بيتعمل من لوحة Supabase. الإيميلات المسجّلة إداريين بتلاقيها في جدول boutique_admins.</p>
  </form>
</div>`;
}

function orderRow(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    const summary = items.map((item) => `${item.name} · ${item.size} · ${item.colour} × ${item.qty}`).join(' / ');
    const when = order.created_at ? new Date(order.created_at).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : '';
    return `<li class="dq-admin-order">
  <div class="dq-admin-order-top">
    <div>
      <p class="dq-admin-code"><bdi>${escapeHtml(order.code)}</bdi> <span class="dq-admin-when">${escapeHtml(when)}</span></p>
      <p class="dq-admin-name">${escapeHtml(order.customer_name)} · <bdi dir="ltr">${escapeHtml(order.phone)}</bdi></p>
      <p class="dq-admin-addr">${escapeHtml(order.governorate)} — ${escapeHtml(order.address)}</p>
      <p class="dq-admin-items">${escapeHtml(summary)}</p>
      ${order.notes ? `<p class="dq-admin-notes">ملاحظات: ${escapeHtml(order.notes)}</p>` : ''}
    </div>
    <div class="dq-admin-order-side">
      <p class="dq-admin-total">${egp(order.total)}</p>
      <p class="dq-admin-pay">${escapeHtml(order.payment)}</p>
      <span class="dq-status dq-status-${escapeHtml(order.status)}">${escapeHtml(statusLabel[order.status] || order.status)}</span>
    </div>
  </div>
  <div class="dq-admin-status">
    <span class="dq-field-label">تغيير الحالة</span>
    <div class="dq-filter-row">
      ${statusOrder.map((status) => `<button type="button" class="dq-chip dq-chip-status${order.status === status ? ' is-on' : ''}" data-act="status" data-id="${escapeHtml(order.id)}" data-val="${status}" aria-pressed="${order.status === status}">${statusLabel[status]}</button>`).join('')}
    </div>
  </div>
</li>`;
}

function ordersTab() {
    if (!admin.loaded) return `<p class="dq-body">بنجيب الطلبات…</p>`;
    if (admin.orders.length === 0) {
        return `<div class="dq-empty"><p class="dq-empty-title">مفيش طلبات لسه</p><p class="dq-body">أول ما حد يطلب من الموقع، الطلب هيظهر هنا.</p></div>`;
    }
    return `<p class="dq-admin-count">${admin.orders.length} طلب</p><ul class="dq-admin-orders">${admin.orders.map(orderRow).join('')}</ul>`;
}

function productRow(product) {
    const out = Number(product.stock) <= 0;
    return `<li class="dq-admin-product">
  <img class="dq-admin-thumb" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
  <div class="dq-admin-product-body">
    <p class="dq-admin-name">${escapeHtml(product.name)}${product.active ? '' : ' <span class="dq-admin-quiet">(مخفي)</span>'}</p>
    <p class="dq-admin-addr">${escapeHtml(product.category)} · ${egp(product.price)} · ${out ? 'نفدت الكمية' : `المخزون ${Number(product.stock)}`}</p>
  </div>
  <button type="button" class="dq-btn dq-btn-quiet dq-admin-edit" data-act="edit" data-id="${escapeHtml(product.id)}">تعديل</button>
</li>`;
}

function productForm() {
    const p = admin.editing || { name: '', category: categories[0], price: 0, stock: 0, image: '', alt: '', line: '', fit: '', is_new: true, active: true, sort_order: 100, sizes: ['S', 'M', 'L'], colours: [], details: [], slug: '' };
    const sizes = (p.sizes || []).join(', ');
    const colours = (p.colours || []).map((c) => `${c.name}|${c.hex}`).join('\n');
    const details = (p.details || []).join('\n');
    return `<form class="dq-form dq-admin-form" data-product-form>
  <input type="hidden" name="id" value="${escapeHtml(p.id || '')}" />
  <input type="hidden" name="slug" value="${escapeHtml(p.slug || '')}" />
  <div class="dq-admin-grid2">
    <label class="dq-field"><span class="dq-field-label">اسم القطعة</span><input class="dq-input" name="name" value="${escapeHtml(p.name)}" required /></label>
    <label class="dq-field"><span class="dq-field-label">السعر (ج.م)</span><input class="dq-input dq-input-ltr" name="price" type="number" min="0" step="1" value="${Number(p.price) || 0}" required dir="ltr" /></label>
    <label class="dq-field"><span class="dq-field-label">القسم</span><select class="dq-input" name="category">${categories.map((c) => `<option${p.category === c ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('')}</select></label>
    <label class="dq-field"><span class="dq-field-label">المخزون</span><input class="dq-input dq-input-ltr" name="stock" type="number" min="0" step="1" value="${Number(p.stock) || 0}" dir="ltr" /></label>
  </div>
  <label class="dq-field"><span class="dq-field-label">رابط الصورة</span><input class="dq-input dq-input-ltr" name="image" value="${escapeHtml(p.image)}" placeholder="photos/name.jpg أو رابط كامل" dir="ltr" required /></label>
  <label class="dq-field"><span class="dq-field-label">وصف الصورة (alt)</span><input class="dq-input" name="alt" value="${escapeHtml(p.alt || '')}" /></label>
  <label class="dq-field"><span class="dq-field-label">سطر الوصف</span><input class="dq-input" name="line" value="${escapeHtml(p.line || '')}" /></label>
  <label class="dq-field"><span class="dq-field-label">المقاس والقَصّة</span><textarea class="dq-input dq-textarea" name="fit" rows="2">${escapeHtml(p.fit || '')}</textarea></label>
  <label class="dq-field"><span class="dq-field-label">المقاسات (بفاصلة)</span><input class="dq-input" name="sizes" value="${escapeHtml(sizes)}" placeholder="S, M, L" /></label>
  <label class="dq-field"><span class="dq-field-label">الألوان (كل سطر: الاسم|#hex)</span><textarea class="dq-input dq-textarea dq-input-ltr" name="colours" rows="2" dir="ltr">${escapeHtml(colours)}</textarea></label>
  <label class="dq-field"><span class="dq-field-label">تفاصيل الخامة (كل سطر)</span><textarea class="dq-input dq-textarea" name="details" rows="3">${escapeHtml(details)}</textarea></label>
  <div class="dq-admin-checks">
    <label class="dq-check"><input type="checkbox" name="is_new"${p.is_new ? ' checked' : ''} /> <span>جديد</span></label>
    <label class="dq-check"><input type="checkbox" name="active"${p.active ? ' checked' : ''} /> <span>ظاهر في المتجر</span></label>
    <label class="dq-field dq-field-inline"><span class="dq-field-label">الترتيب</span><input class="dq-input dq-input-ltr" name="sort_order" type="number" value="${Number(p.sort_order) || 100}" dir="ltr" /></label>
  </div>
  <div class="dq-admin-form-actions">
    <button type="submit" class="dq-btn dq-btn-solid"${admin.busy ? ' disabled' : ''}>حفظ</button>
    <button type="button" class="dq-btn dq-btn-quiet" data-act="cancel-edit">إلغاء</button>
  </div>
</form>`;
}

function productsTab() {
    if (!admin.loaded) return `<p class="dq-body">بنجيب المنتجات…</p>`;
    return `<div class="dq-admin-products-head">
    <p class="dq-admin-count">${admin.products.length} منتج</p>
    <button type="button" class="dq-btn dq-btn-solid" data-act="new">أضيفي منتج</button>
  </div>
  <ul class="dq-admin-products">${admin.products.map(productRow).join('')}</ul>`;
}

export function adminView() {
    if (!state.session) return signInView();
    if (!state.isAdmin) {
        return `<div class="dq-page dq-admin" id="dq-top">
  <header class="dq-page-head"><p class="dq-kicker">لوحة الإدارة</p><h1 class="dq-page-title">الحساب مش إداري</h1>
  <p class="dq-body">${escapeHtml((state.session.user && state.session.user.email) || '')} داخل، بس مش من إداريي المتجر.</p></header>
  <button type="button" class="dq-btn dq-btn-quiet" data-act="signout">خروج</button>
</div>`;
    }
    return `<div class="dq-page dq-admin" id="dq-top">
  <header class="dq-page-head">
    <p class="dq-kicker">لوحة الإدارة</p>
    <h1 class="dq-page-title">طلبات ومنتجات دار قمر</h1>
    <p class="dq-body dq-admin-who"><bdi dir="ltr">${escapeHtml((state.session.user && state.session.user.email) || '')}</bdi> · <button type="button" class="dq-textlink" data-act="signout">خروج</button></p>
  </header>
  <div class="dq-admin-tabs" role="tablist">
    <button type="button" class="dq-chip${admin.tab === 'orders' ? ' is-on' : ''}" data-act="tab" data-val="orders" role="tab" aria-selected="${admin.tab === 'orders'}">الطلبات</button>
    <button type="button" class="dq-chip${admin.tab === 'products' ? ' is-on' : ''}" data-act="tab" data-val="products" role="tab" aria-selected="${admin.tab === 'products'}">المنتجات</button>
  </div>
  ${admin.message ? `<p class="dq-admin-toast" role="status">${escapeHtml(admin.message)}</p>` : ''}
  ${admin.error ? `<p class="dq-error dq-error-block" role="alert">${escapeHtml(admin.error)}</p>` : ''}
  ${admin.editing ? productForm() : (admin.tab === 'orders' ? ordersTab() : productsTab())}
</div>`;
}
