-- Dar Qamar boutique. Safe to run more than once.
-- Run in the Supabase SQL editor of the project the boutique uses.

create extension if not exists pgcrypto;

create table if not exists public.boutique_products (
    id uuid primary key default gen_random_uuid(),
    slug text unique not null,
    name text not null,
    category text not null default 'عبايات',
    price integer not null default 0,
    image text not null default '',
    stock integer not null default 0,
    colours jsonb not null default '[]'::jsonb,
    sizes jsonb not null default '[]'::jsonb,
    line text not null default '',
    details jsonb not null default '[]'::jsonb,
    fit text not null default '',
    is_new boolean not null default false,
    active boolean not null default true,
    sort_order integer not null default 100,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.boutique_orders (
    id uuid primary key default gen_random_uuid(),
    code text not null default ('DQ-' || lpad(((floor(random() * 9000) + 1000))::int::text, 4, '0')),
    customer_name text not null,
    phone text not null,
    governorate text not null,
    address text not null,
    notes text not null default '',
    payment text not null default 'عند الاستلام',
    items jsonb not null default '[]'::jsonb,
    subtotal integer not null default 0,
    shipping integer not null default 0,
    total integer not null default 0,
    status text not null default 'new' check (status in ('new', 'confirmed', 'shipped', 'cancelled')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.boutique_admins (
    email text primary key,
    created_at timestamptz not null default now()
);

create index if not exists boutique_orders_created_idx on public.boutique_orders (created_at desc);
create index if not exists boutique_products_sort_idx on public.boutique_products (sort_order);

-- Is the caller one of the boutique admins?
create or replace function public.boutique_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.boutique_admins a
        where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

alter table public.boutique_products enable row level security;
alter table public.boutique_orders enable row level security;
alter table public.boutique_admins enable row level security;

drop policy if exists boutique_products_read on public.boutique_products;
create policy boutique_products_read on public.boutique_products
    for select using (active or public.boutique_is_admin());

drop policy if exists boutique_products_write on public.boutique_products;
create policy boutique_products_write on public.boutique_products
    for all to authenticated
    using (public.boutique_is_admin())
    with check (public.boutique_is_admin());

drop policy if exists boutique_orders_insert on public.boutique_orders;
create policy boutique_orders_insert on public.boutique_orders
    for insert to anon, authenticated
    with check (
        length(customer_name) > 1
        and length(phone) >= 8
        and jsonb_typeof(items) = 'array'
        and jsonb_array_length(items) > 0
    );

drop policy if exists boutique_orders_admin on public.boutique_orders;
create policy boutique_orders_admin on public.boutique_orders
    for all to authenticated
    using (public.boutique_is_admin())
    with check (public.boutique_is_admin());

drop policy if exists boutique_admins_read on public.boutique_admins;
create policy boutique_admins_read on public.boutique_admins
    for select to authenticated
    using (public.boutique_is_admin());

-- Explicit table grants, so the API works even when new tables are not auto-exposed.
grant usage on schema public to anon, authenticated;
grant select on public.boutique_products to anon, authenticated;
grant insert, update, delete on public.boutique_products to authenticated;
grant insert on public.boutique_orders to anon, authenticated;
grant select, update on public.boutique_orders to authenticated;
grant select on public.boutique_admins to authenticated;

insert into public.boutique_admins (email) values
    ('22joework@gmail.com'),
    ('youssef@joe.com'),
    ('joe@youssef.com')
on conflict (email) do nothing;

-- Seed the catalogue once. Re-running changes nothing.
insert into public.boutique_products
    (slug, name, category, price, image, stock, colours, sizes, line, fit, is_new, sort_order, details)
select * from (values
('salma', 'عباية «سلمى»', 'عبايات', 2450, 'photos/salma.jpg', 0, '[{"name": "أسود", "hex": "#171717"}, {"name": "كحلي", "hex": "#232a3d"}]'::jsonb, '["S", "M", "L", "XL"]'::jsonb, 'كريب ثقيل يقف مفرود، وتطريز تُركّب عند الكم', 'قَصّة واسعة. لو بتحبي القَصّة الضيقة خدي مقاس أقل.', false, 10, '["كريب ياباني 100%", "تطريز يدوي عند الأكمام", "جيب واسع بلا بطانة", "يُغسل يدويًا بماء بارد"]'::jsonb),
('nour', 'عباية «نور»', 'عبايات', 3200, 'photos/nour.jpg', 6, '[{"name": "بيج رملي", "hex": "#cbb79c"}, {"name": "زيتي", "hex": "#5d6350"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'ساتان مطفي بحزام يربط عند الوسط', 'القَصّة مستقيمة والحزام بيظبط الوسط. خدي مقاسك المعتاد.', true, 20, '["ساتان مطفي (لا يلمع)", "حزام قماش منفصل", "جيوب داخلية", "يُكوى على حرارة منخفضة"]'::jsonb),
('huda', 'عباية «هدى»', 'عبايات', 1890, 'photos/huda.jpg', 8, '[{"name": "رمادي فحمي", "hex": "#4a4a4c"}, {"name": "أبيض مكسور", "hex": "#efe8db"}]'::jsonb, '["M", "L", "XL"]'::jsonb, 'كتان واسع وأزرار صدف على الأمام', 'واسعة من غير زيادة. مناسبة للاستخدام اليومي.', false, 30, '["كتان 55% وفسكوز 45%", "أزرار صدف طبيعي", "تفصيلة واسعة تتحرك", "يُغسل على 30 درجة"]'::jsonb),
('layla', 'عباية «ليلى»', 'عبايات', 4100, 'photos/layla.jpg', 4, '[{"name": "أسود", "hex": "#171717"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'شيفون بطبقتين وتطريز ذهبي عند الحافة', 'خفيفة وسايبة. خدي مقاسك المعتاد.', true, 40, '["شيفون حريري بطبقتين", "تطريز بخيط ذهبي", "طبقة داخلية سادة", "تنظيف جاف فقط"]'::jsonb),
('amal', 'عباية «أمل»', 'عبايات', 2750, 'photos/amal.jpg', 7, '[{"name": "عنابي", "hex": "#5f2530"}, {"name": "كحلي", "hex": "#232a3d"}]'::jsonb, '["S", "M", "L", "XL"]'::jsonb, 'كريب بخصر مربوط وأكمام واسعة', 'الخصر مربوط، لو بينك وبين المقاسين خدي الأكبر.', false, 50, '["كريب مطفي", "خصر مربوط من نفس القماش", "أكمام واسعة", "يُغسل يدويًا بماء بارد"]'::jsonb),
('yasmin', 'فستان «ياسمين»', 'فساتين', 3450, 'photos/yasmin.jpg', 5, '[{"name": "أخضر مريمي", "hex": "#7b8c73"}, {"name": "بيج رملي", "hex": "#cbb79c"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'كتان طويل وشرائط تتربط عند الكتف', 'الطول 140 سم للمقاس M. ممكن نعدّل الطول في الأتيليه.', true, 60, '["كتان 100%", "شرائط كتف قابلة للتعديل", "جيب واسع بطبقة واحدة", "يُغسل على 30 درجة"]'::jsonb),
('ruqayya', 'فستان «رقية»', 'فساتين', 2980, 'photos/ruqayya.jpg', 6, '[{"name": "أسود", "hex": "#171717"}, {"name": "عنابي", "hex": "#5f2530"}]'::jsonb, '["S", "M", "L", "XL"]'::jsonb, 'ميدي بدانتيل مطرّز عند الرقبة', 'قَصّة مستقيمة تنزل لتحت الركبة. خدي مقاسك المعتاد.', false, 70, '["كريستال كريب مع دانتيل", "بطانة كاملة", "سحاب خلفي مخفي", "تنظيف جاف"]'::jsonb),
('sara', 'فستان «سارة»', 'فساتين', 2300, 'photos/sara.jpg', 9, '[{"name": "أبيض مكسور", "hex": "#efe8db"}, {"name": "بيج رملي", "hex": "#cbb79c"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'كتان بخصر عالٍ وأكمام طويلة', 'خصر عالٍ يوسّع الجزء السفلي. خدي مقاسك المعتاد.', false, 80, '["كتان 100%", "خصر عالٍ بكسرات", "أكمام طويلة بأساور", "يُغسل على 30 درجة"]'::jsonb),
('fatma', 'قفطان «فاطمة»', 'قفاطين', 3900, 'photos/fatma.jpg', 3, '[{"name": "ذهبي رملي", "hex": "#c3a173"}, {"name": "أخضر زيتي", "hex": "#5d6350"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'ساتان بتطريز حريري على الصدر', 'واسع وطويل. مناسب للمناسبات.', false, 90, '["ساتان حريري مخلوط", "تطريز يدوي بخيط حرير", "أكمام واسعة", "تنظيف جاف فقط"]'::jsonb),
('mariam', 'قفطان «مريم»', 'قفاطين', 2650, 'photos/mariam.jpg', 6, '[{"name": "أزرق ليلي", "hex": "#2b3a55"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'شيفون بطبعة نباتية صغيرة', 'سايب وخفيف. خدي مقاسك المعتاد.', false, 100, '["شيفون بطبعة مطبوعة", "طبقة داخلية سادة", "فتحة رقبة هادئة", "يُغسل يدويًا بماء بارد"]'::jsonb),
('doa', 'طقم «دعاء»', 'أطقم', 2850, 'photos/doa.jpg', 4, '[{"name": "بيج رملي", "hex": "#cbb79c"}, {"name": "أسود", "hex": "#171717"}]'::jsonb, '["S", "M", "L"]'::jsonb, 'تونيك وبنطلون واسع من الكتان', 'البنطلون واسع بخصر مطاط. خدي مقاسك المعتاد.', true, 110, '["كتان 100%", "قطعتين: تونيك وبنطلون", "حزام قماش", "يُغسل على 30 درجة"]'::jsonb),
('scarf', 'إيشارب «قمر»', 'إيشاربات', 950, 'photos/scarf.jpg', 12, '[{"name": "عاجي", "hex": "#efe6d6"}, {"name": "زيتي", "hex": "#5d6350"}, {"name": "عنابي", "hex": "#5f2530"}]'::jsonb, '["مقاس موحّد"]'::jsonb, 'حرير طبيعي بحواف مخيطة يدويًا', 'مقاس واحد ينفع على أكثر من طريقة للف.', false, 120, '["حرير طبيعي 100%", "180 × 70 سم", "حواف مخيطة يدويًا", "تنظيف جاف"]'::jsonb)
) as v (slug, name, category, price, image, stock, colours, sizes, line, fit, is_new, sort_order, details)
where not exists (select 1 from public.boutique_products);
