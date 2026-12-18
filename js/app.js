// Router, boot and event wiring for the boutique.
import { state, fetchProducts, loadSession, setLineQty, removeLine, clearCart } from './store.js';
import { header, footer, home } from './views.js';
import { shopView, productView, setCategoryFromRoute, resetFilters, pdp, addCurrentToCart } from './pages-shop.js';
import { cartView, checkoutView, co, submitOrder, lookbookView, sizesView, shippingView, resetCheckout } from './pages-order.js';
import { adminView, admin, adminLoad, adminSignIn, adminSignOut, adminSetStatus, adminSaveProduct, adminReset } from './admin.js';

const app = document.getElementById('app');
const boot = document.getElementById('boot');

const parseRoute = () => {
    const raw = (location.hash || '#/').replace(/^#/, '');
    return raw.startsWith('/') ? raw : `/${raw}`;
};

function viewFor(route) {
    if (route === '/' || route === '') return { html: home(), name: 'home' };
    if (route === '/shop') return { html: shopView(), name: 'shop' };
    if (route.startsWith('/shop/')) {
        setCategoryFromRoute(route.slice(6));
        return { html: shopView(), name: 'shop' };
    }
    if (route.startsWith('/p/')) {
        const slug = decodeURIComponent(route.slice(3));
        return { html: productView(slug), name: 'product' };
    }
    if (route === '/cart') return { html: cartView(), name: 'cart' };
    if (route === '/checkout') return { html: checkoutView(), name: 'checkout' };
    if (route === '/lookbook') return { html: lookbookView(), name: 'lookbook' };
    if (route === '/sizes') return { html: sizesView(), name: 'sizes' };
    if (route === '/shipping') return { html: shippingView(), name: 'shipping' };
    if (route === '/admin') return { html: adminView(), name: 'admin' };
    return {
        name: 'missing',
        html: `<div class="dq-page" id="dq-top">
  <header class="dq-page-head"><p class="dq-kicker">الصفحة مش موجودة</p><h1 class="dq-page-title">الرابط ده مش في المتجر</h1>
  <p class="dq-body">يمكن اللينك قديم. من هنا ترجعي للمجموعة.</p></header>
  <a href="#/shop" class="dq-btn dq-btn-solid">رجوع للمتجر</a>
</div>`,
    };
}

let currentRoute = '';

function render() {
    const route = parseRoute();
    const { html, name } = viewFor(route);
    app.innerHTML = `${header(route)}${html}${footer()}`;
    const changed = name !== currentRoute;
    currentRoute = name;
    if (changed) {
        const top = document.getElementById('dq-top');
        if (top && typeof top.scrollIntoView === 'function') top.scrollIntoView({ block: 'start' });
        window.scrollTo({ top: 0, behavior: 'auto' });
    }
}

async function goAdmin() {
    if (state.session && !admin.loaded && !admin.busy) {
        await adminLoad();
        render();
    }
}

async function route() {
    render();
    if (parseRoute() === '/admin') await goAdmin();
}

window.addEventListener('hashchange', () => { route(); });

document.addEventListener('click', async (event) => {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    const val = el.getAttribute('data-val');
    const id = el.getAttribute('data-id');
    const i = Number(el.getAttribute('data-i'));

    if (act === 'strip') {
        const track = el.closest('.dq-strip-wrap')?.querySelector('[data-strip]');
        if (track) track.scrollBy({ left: Number(el.getAttribute('data-dir')) * Math.min(320, track.clientWidth * 0.8), behavior: 'smooth' });
        return;
    }
    if (act === 'cat') { shopFilters.category = val; render(); return; }
    if (act === 'size') { shopFilters.size = val; render(); return; }
    if (act === 'avail') { shopFilters.available = !shopFilters.available; render(); return; }
    if (act === 'clear') { resetFilters(); render(); return; }
    if (act === 'colour') { pdp.colour = val; render(); return; }
    if (act === 'size-pick') { pdp.size = val; render(); return; }
    if (act === 'qty') {
        pdp.qty = Math.max(1, Math.min(9, pdp.qty + Number(el.getAttribute('data-dir'))));
        render();
        return;
    }
    if (act === 'acc') { pdp.open = pdp.open === val ? null : val; render(); return; }
    if (act === 'add') { addCurrentToCart(); render(); return; }
    if (act === 'line-qty') { setLineQty(i, (state.cart[i]?.qty || 1) + Number(el.getAttribute('data-dir'))); render(); return; }
    if (act === 'line-remove') { removeLine(i); render(); return; }
    if (act === 'pay') { co.payment = val; render(); return; }
    if (act === 'place') {
        if (co.saving) return;
        el.setAttribute('disabled', 'disabled');
        const result = await submitOrder();
        render();
        if (result.ok) window.scrollTo({ top: 0, behavior: 'auto' });
        return;
    }
    if (act === 'copy') {
        const note = document.querySelector('[data-copy-note]');
        try {
            await navigator.clipboard.writeText(co.order ? co.order.text : '');
            if (note) note.textContent = 'الطلب بقى في الكليبورد، الصقيه في واتساب.';
        } catch (error) {
            if (note) note.textContent = 'النسخ اتوقف من المتصفح. اختاري نص الطلب بإيدك وانسخيه.';
        }
        return;
    }
    if (act === 'new-order') { clearCart(); resetCheckout(); location.hash = '#/shop'; return; }
    if (act === 'signout') { await adminSignOut(); render(); return; }
    if (act === 'tab') { admin.tab = val; admin.editing = null; admin.message = ''; render(); return; }
    if (act === 'status') {
        el.setAttribute('disabled', 'disabled');
        await adminSetStatus(id, val);
        render();
        return;
    }
    if (act === 'new') {
        admin.editing = { name: '', category: 'عبايات', price: 0, stock: 0, image: '', alt: '', line: '', fit: '', is_new: true, active: true, sort_order: 100, sizes: ['S', 'M', 'L'], colours: [{ name: 'أسود', hex: '#1b1a18' }], details: [], slug: '' };
        admin.message = '';
        render();
        return;
    }
    if (act === 'edit') {
        const product = admin.products.find((p) => p.id === id);
        admin.editing = product ? { ...product } : null;
        admin.message = '';
        render();
        return;
    }
    if (act === 'cancel-edit') { admin.editing = null; render(); return; }
});

document.addEventListener('input', (event) => {
    const field = event.target.getAttribute && event.target.getAttribute('data-field');
    if (field && field in co) co[field] = event.target.value;
});
document.addEventListener('change', (event) => {
    const field = event.target.getAttribute && event.target.getAttribute('data-field');
    if (field && field in co) {
        co[field] = event.target.value;
        if (field === 'governorate') render();
    }
});

document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (form.matches('[data-admin-signin]')) {
        event.preventDefault();
        const email = form.querySelector('[name="email"]').value.trim();
        const password = form.querySelector('[name="password"]').value;
        await adminSignIn(email, password);
        render();
        if (state.isAdmin) await goAdmin();
        return;
    }
    if (form.matches('[data-product-form]')) {
        event.preventDefault();
        const get = (name) => form.querySelector(`[name="${name}"]`);
        const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
        const sizes = get('sizes').value.split(',').map((s) => s.trim()).filter(Boolean);
        const colours = lines(get('colours').value).map((line) => {
            const [name, hex] = line.split('|').map((part) => (part || '').trim());
            return { name: name || 'لون', hex: hex || '#1b1a18' };
        });
        admin.busy = true;
        await adminSaveProduct({
            id: get('id').value || '',
            slug: get('slug').value.trim(),
            name: get('name').value.trim(),
            category: get('category').value,
            price: get('price').value,
            stock: get('stock').value,
            image: get('image').value.trim(),
            alt: get('alt').value.trim(),
            line: get('line').value.trim(),
            fit: get('fit').value.trim(),
            sizes,
            colours,
            details: lines(get('details').value),
            is_new: get('is_new').checked,
            active: get('active').checked,
            sort_order: get('sort_order').value,
        });
        admin.busy = false;
        render();
        window.scrollTo({ top: 0, behavior: 'auto' });
    }
});

async function boot_() {
    try {
        await loadSession();
        await fetchProducts();
        if (boot) boot.remove();
        app.hidden = false;
        render();
        if (parseRoute() === '/admin') await goAdmin();
    } catch (error) {
        if (boot) {
            boot.innerHTML = `<div class="dq-boot-inner"><p class="dq-boot-title">المتجر مش قادر يحمّل</p>
      <p class="dq-boot-note">اتأكدي من الاتصال وجرّبي تاني.</p>
      <button type="button" class="dq-btn dq-btn-solid" onclick="location.reload()">إعادة المحاولة</button></div>`;
        }
    }
}

boot_();
