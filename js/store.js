// Supabase client, cart storage and the calls the storefront and the admin share.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export const state = {
    products: [],
    cart: readCart(),
    session: null,
    isAdmin: false,
    adminChecked: false,
};

const CART_KEY = 'dq-cart-v1';

function readCart() {
    try {
        const raw = localStorage.getItem(CART_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((line) => line && line.slug) : [];
    } catch {
        return [];
    }
}

function writeCart() {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
        /* private mode: the cart lives for this visit only */
    }
}

export const cartCount = () => state.cart.reduce((sum, line) => sum + line.qty, 0);
export const cartSubtotal = () => state.cart.reduce((sum, line) => sum + line.price * line.qty, 0);

export function addToCart(product, size, colour, qty = 1) {
    const at = state.cart.findIndex((line) => line.slug === product.slug && line.size === size && line.colour === colour);
    if (at === -1) {
        state.cart.push({
            slug: product.slug,
            name: product.name,
            price: product.price,
            image: product.image,
            size,
            colour,
            qty,
        });
    } else {
        state.cart[at].qty = Math.min(9, state.cart[at].qty + qty);
    }
    writeCart();
}

export function setLineQty(index, qty) {
    const line = state.cart[index];
    if (!line) return;
    line.qty = Math.max(1, Math.min(9, qty));
    writeCart();
}

export function removeLine(index) {
    state.cart.splice(index, 1);
    writeCart();
}

export function clearCart() {
    state.cart = [];
    writeCart();
}

export async function fetchProducts() {
    const { data, error } = await supabase
        .from('boutique_products')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
    if (error) throw error;
    state.products = data || [];
    return state.products;
}

export const findProduct = (slug) => state.products.find((product) => product.slug === slug);

export async function createOrder(order) {
    const { data, error } = await supabase
        .from('boutique_orders')
        .insert(order)
        .select('id, code, total')
        .single();
    if (error) throw error;
    return data;
}

export async function fetchOrders() {
    const { data, error } = await supabase
        .from('boutique_orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
    if (error) throw error;
    return data || [];
}

export async function updateOrderStatus(id, status) {
    const { error } = await supabase
        .from('boutique_orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
    if (error) throw error;
}

export async function saveProduct(product) {
    const payload = { ...product, updated_at: new Date().toISOString() };
    delete payload.created_at;
    if (payload.id) {
        const { error } = await supabase.from('boutique_products').update(payload).eq('id', payload.id);
        if (error) throw error;
    } else {
        delete payload.id;
        const { error } = await supabase.from('boutique_products').insert(payload);
        if (error) throw error;
    }
}

export async function loadSession() {
    const { data } = await supabase.auth.getSession();
    state.session = data.session || null;
    state.isAdmin = false;
    state.adminChecked = false;
    if (!state.session) return;
    const { data: rows, error } = await supabase.from('boutique_admins').select('email');
    state.adminChecked = true;
    state.isAdmin = !error && Array.isArray(rows) && rows.length > 0;
}

export async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await loadSession();
}

export async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    await loadSession();
    return data;
}

export async function signOut() {
    await supabase.auth.signOut();
    state.session = null;
    state.isAdmin = false;
    state.adminChecked = false;
}
