// ثوابت المحتوى والمساعدات النصية للمتجر.

export const BRAND = {
    ar: 'دار قمر',
    en: 'DAR QAMAR',
    strip: 'شحن مجاني للطلبات فوق 3,500 ج.م داخل مصر',
};

export const categories = ['عبايات', 'فساتين', 'قفاطين', 'أطقم', 'إيشاربات'];
export const allSizes = ['S', 'M', 'L', 'XL', 'مقاس موحّد'];

export const governorates = [
    { name: 'القاهرة', fee: 70 }, { name: 'الجيزة', fee: 70 }, { name: 'القليوبية', fee: 90 },
    { name: 'الإسكندرية', fee: 90 }, { name: 'الدقهلية', fee: 90 }, { name: 'الشرقية', fee: 90 },
    { name: 'الغربية', fee: 90 }, { name: 'المنوفية', fee: 90 }, { name: 'البحيرة', fee: 90 },
    { name: 'كفر الشيخ', fee: 90 }, { name: 'دمياط', fee: 90 }, { name: 'بورسعيد', fee: 90 },
    { name: 'الإسماعيلية', fee: 90 }, { name: 'السويس', fee: 90 }, { name: 'الفيوم', fee: 110 },
    { name: 'بني سويف', fee: 110 }, { name: 'المنيا', fee: 110 }, { name: 'أسيوط', fee: 110 },
    { name: 'سوهاج', fee: 110 }, { name: 'قنا', fee: 110 }, { name: 'الأقصر', fee: 110 },
    { name: 'أسوان', fee: 110 }, { name: 'البحر الأحمر', fee: 110 }, { name: 'جنوب سيناء', fee: 110 },
    { name: 'شمال سيناء', fee: 110 }, { name: 'مطروح', fee: 110 }, { name: 'الوادي الجديد', fee: 110 },
];

export const freeShippingFrom = 3500;

export const payments = ['عند الاستلام', 'إنستاباي', 'فودافون كاش'];

export const sizeChart = [
    { size: 'S', bust: '88 - 92', waist: '68 - 72', hips: '94 - 98', length: '138' },
    { size: 'M', bust: '94 - 98', waist: '74 - 78', hips: '100 - 104', length: '140' },
    { size: 'L', bust: '100 - 106', waist: '80 - 86', hips: '106 - 112', length: '142' },
    { size: 'XL', bust: '108 - 114', waist: '88 - 94', hips: '114 - 120', length: '144' },
];

export const lookbook = [
    { img: 'photos/look-1.jpg', title: 'تفصيلة الكم', text: 'التطريز بيتعمل على قطعة منفصلة قبل ما تتجمّع العباية، عشان الغرزة تقف مظبوطة على القماش.', alt: 'إيدين ماسكة كم عباية سوداء عليه تطريز، في ضوء دافي' },
    { img: 'photos/look-2.jpg', title: 'يوم في الزمالك', text: 'صوّرنا المجموعة على سطح الأتيليه في آخر النهار، لما الضوء يبقى دافي وميل.', alt: 'ستات لابسين عبايات على بلكونة قديمة في القاهرة وقت الغروب' },
    { img: 'photos/look-3.jpg', title: 'خامة تتنفّس', text: 'الكريب والكتان بنجيبهم من وكيل واحد في القاهرة، وبنغسلهم قبل القص عشان ما ينكموش بعد أول غسلة.', alt: 'قماش كريب بلون الرمل وشيفون أسود مطويين على سطح حجري' },
    { img: 'photos/look-4.jpg', title: 'مشية هادية', text: 'الطول بيبقى محسوب عشان العباية ما تعلّقش في الأرض وهي ماشية.', alt: 'موديل لابسة عباية سوداء ماشية في طرقة حجرية بأقواس' },
];

export const egp = (value) => `${Number(value || 0).toLocaleString('en-US')} ج.م`;

export const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

// WhatsApp: leave empty to open WhatsApp with the message written and let the
// sender pick the chat. Fill the boutique number (digits only, e.g. 201234567890)
// and every order button goes straight to them.
export const WHATSAPP_NUMBER = '';

export const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export const newOrderCode = () => `DQ-${Math.floor(1000 + Math.random() * 9000)}`;

export const productEnquiry = (product, size, colour) => [
    'أهلاً دار قمر',
    `عايزة أستفسر عن ${product.name}`,
    `المقاس: ${size} · اللون: ${colour}`,
    `السعر: ${egp(product.price)}`,
    '',
    'ممكن تفاصيل التوفر والشحن؟',
].join('\n');

export const orderMessage = (order) => {
    const lines = order.items.map((item, index) => [
        `${index + 1}) ${item.name}`,
        `المقاس: ${item.size} · اللون: ${item.colour} · الكمية: ${item.qty}`,
        egp(item.price * item.qty),
    ].join('\n'));
    return [
        'طلب جديد من دار قمر',
        `رقم الطلب: ${order.code}`,
        '',
        lines.join('\n\n'),
        '',
        `المجموع الفرعي: ${egp(order.subtotal)}`,
        `الشحن: ${order.shipping === 0 ? 'مجاني' : egp(order.shipping)}`,
        `الإجمالي: ${egp(order.total)}`,
        '',
        `الاسم: ${order.customer_name}`,
        `الموبايل: ${order.phone}`,
        `المحافظة: ${order.governorate}`,
        `العنوان: ${order.address}`,
        `الدفع: ${order.payment}`,
        order.notes ? `ملاحظات: ${order.notes}` : '',
        '',
        'محتاجة تأكيد الميعاد قبل الشحن، شكرًا.',
    ].filter((line) => line !== '').join('\n');
};

export const statusLabel = {
    new: 'جديد',
    confirmed: 'مؤكد',
    shipped: 'تم الشحن',
    cancelled: 'ملغي',
};

export const statusOrder = ['new', 'confirmed', 'shipped', 'cancelled'];
