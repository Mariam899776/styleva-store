// STYLEVA catalogue: products, variants and imagery used to seed the store.
const px = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`

const EDITORIAL = {
  women: [15032791, 18173595, 26448305, 37233404, 31042862, 33676561, 19052689, 33847264, 15221799, 31753672],
  men: [27496864, 32601595, 4115035, 30257616, 5524436],
  accessories: [36933384, 27849638, 19133986, 19419164]
}

export const CATEGORIES = [
  { slug: 'women', name: 'Women', parent: null, position: 1 },
  { slug: 'women-tops', name: 'Tops', parent: 'women', position: 1 },
  { slug: 'women-shirts', name: 'Shirts', parent: 'women', position: 2 },
  { slug: 'women-dresses', name: 'Dresses', parent: 'women', position: 3 },
  { slug: 'women-jeans', name: 'Jeans', parent: 'women', position: 4 },
  { slug: 'women-trousers', name: 'Trousers', parent: 'women', position: 5 },
  { slug: 'women-jackets', name: 'Jackets', parent: 'women', position: 6 },
  { slug: 'women-skirts', name: 'Skirts', parent: 'women', position: 7 },
  { slug: 'men', name: 'Men', parent: null, position: 2 },
  { slug: 'men-t-shirts', name: 'T-Shirts', parent: 'men', position: 1 },
  { slug: 'men-shirts', name: 'Shirts', parent: 'men', position: 2 },
  { slug: 'men-jeans', name: 'Jeans', parent: 'men', position: 3 },
  { slug: 'men-trousers', name: 'Trousers', parent: 'men', position: 4 },
  { slug: 'men-jackets', name: 'Jackets', parent: 'men', position: 5 },
  { slug: 'men-hoodies', name: 'Hoodies', parent: 'men', position: 6 },
  { slug: 'accessories', name: 'Accessories', parent: null, position: 3 },
  { slug: 'accessories-bags', name: 'Bags', parent: 'accessories', position: 1 },
  { slug: 'accessories-shoes', name: 'Shoes', parent: 'accessories', position: 2 },
  { slug: 'accessories-belts', name: 'Belts', parent: 'accessories', position: 3 },
  { slug: 'accessories-hats', name: 'Hats', parent: 'accessories', position: 4 }
]

const BLACK = { name: 'Black', hex: '#0B0B0B' }
const CREAM = { name: 'Cream', hex: '#F1E9DC' }
const BEIGE = { name: 'Beige', hex: '#D9C7B2' }
const WHITE = { name: 'White', hex: '#FFFFFF' }
const GREY = { name: 'Grey', hex: '#9A9A9A' }
const NAVY = { name: 'Navy', hex: '#1E2A44' }
const OLIVE = { name: 'Olive', hex: '#6B6B45' }
const BROWN = { name: 'Brown', hex: '#6B4A33' }
const PINK = { name: 'Pink', hex: '#E9A8BA' }
const BURGUNDY = { name: 'Burgundy', hex: '#5C1F2B' }
const TAN = { name: 'Tan', hex: '#B08A63' }
const RED = { name: 'Red', hex: '#B02A2A' }
const GOLD = { name: 'Gold', hex: '#C9A227' }
const INDIGO = { name: 'Indigo', hex: '#3B4C6B' }
const LIGHTWASH = { name: 'Light Wash', hex: '#8FA7C4' }
const MIDWASH = { name: 'Mid Wash', hex: '#6B82A0' }
const LIGHTBLUE = { name: 'Light Blue', hex: '#A8C0D8' }
const BLUE = { name: 'Blue', hex: '#4A6FA5' }
const REDCHECK = { name: 'Red Check', hex: '#B23A3A' }
const GREENCHECK = { name: 'Green Check', hex: '#3F5D4A' }

const APPAREL = ['XS', 'S', 'M', 'L', 'XL']
const SHOES = ['39', '40', '41', '42', '43', '44', '45']
const ONE = ['One size']
const BELTSIZES = ['S', 'M', 'L', 'XL']

export const PRODUCTS = [
  { slug: 'ribbed-knit-tank', name: 'Ribbed Knit Tank', cat: 'women-tops', price: 38, compare: null, img: 17640130, colors: [PINK, BLACK, CREAM], sizes: APPAREL, featured: false, fresh: false, sold: 320,
    desc: 'A second-skin tank in a fine rib knit, cut with a high neckline and a straight hem that tucks cleanly.',
    details: ['95% organic cotton, 5% elastane', 'Fine 2x2 rib, machine wash cold', 'Model is 178 cm and wears a size S'] },
  { slug: 'satin-camisole', name: 'Satin Camisole', cat: 'women-tops', price: 64, compare: 82, img: 18467220, colors: [BLACK, BURGUNDY], sizes: APPAREL, featured: true, fresh: true, sold: 410,
    desc: 'Fluid satin with adjustable straps and a bias cut that skims rather than clings. Layer it or wear it alone.',
    details: ['100% recycled satin polyester', 'Bias cut, adjustable straps', 'Hand wash cold, line dry'] },
  { slug: 'linen-blend-blouse', name: 'Linen-Blend Blouse', cat: 'women-tops', price: 79, compare: null, img: 17305436, colors: [WHITE, BEIGE], sizes: APPAREL, featured: false, fresh: true, sold: 180,
    desc: 'Airy linen blend with a soft collar and dropped shoulder. The one you reach for from May to September.',
    details: ['55% linen, 45% cotton', 'Mother-of-pearl buttons', 'Machine wash cold, warm iron'] },
  { slug: 'oversized-poplin-shirt', name: 'Oversized Poplin Shirt', cat: 'women-shirts', price: 85, compare: null, img: 20624778, colors: [WHITE, BLACK], sizes: APPAREL, featured: false, fresh: false, sold: 520,
    desc: 'Our best-selling shirt: a generous cut, a crisp collar and a hem long enough to wear open over anything.',
    details: ['100% cotton poplin, 120 gsm', 'Boxy fit, dropped shoulder', 'Machine wash cold'] },
  { slug: 'silk-touch-shirt', name: 'Silk-Touch Shirt', cat: 'women-shirts', price: 98, compare: 120, img: 30809030, colors: [CREAM, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 210,
    desc: 'A fluid shirt with a soft drape and covered placket, made to move between the office and the evening.',
    details: ['Silk-touch viscose blend', 'Covered placket, French seams', 'Dry clean or hand wash cold'] },
  { slug: 'cropped-cotton-shirt', name: 'Cropped Cotton Shirt', cat: 'women-shirts', price: 72, compare: null, img: 19468313, colors: [BLACK, WHITE], sizes: APPAREL, featured: false, fresh: true, sold: 140,
    desc: 'A cropped take on the classic shirt with a clean placket and a straight, boxy body.',
    details: ['100% cotton', 'Cropped hem, boxy body', 'Machine wash cold'] },
  { slug: 'silk-slip-dress', name: 'Silk Slip Dress', cat: 'women-dresses', price: 158, compare: 198, img: 29850173, colors: [BLACK, BURGUNDY], sizes: APPAREL, featured: true, fresh: true, sold: 190,
    desc: 'The dress we build the evening around: bias-cut silk with a fine strap and a low, elegant back.',
    details: ['100% mulberry silk, 19 momme', 'Bias cut, adjustable straps', 'Dry clean only'] },
  { slug: 'black-midi-dress', name: 'Black Midi Dress', cat: 'women-dresses', price: 145, compare: null, img: 18586865, colors: [BLACK], sizes: APPAREL, featured: false, fresh: false, sold: 340,
    desc: 'A clean midi with a defined waist and a skirt that falls just below the knee. Quiet, and always right.',
    details: ['Viscose blend crepe', 'Concealed side zip', 'Machine wash cold, gentle'] },
  { slug: 'pink-strapless-dress', name: 'Pink Strapless Dress', cat: 'women-dresses', price: 132, compare: 175, img: 20261631, colors: [PINK], sizes: APPAREL, featured: false, fresh: true, sold: 120,
    desc: 'Strapless, softly boned and cut to hold its shape, in a blush that flatters every skin tone.',
    details: ['Structured crepe with stretch lining', 'Internal boning and silicone grip', 'Dry clean only'] },
  { slug: 'red-wrap-dress', name: 'Red Wrap Dress', cat: 'women-dresses', price: 118, compare: null, img: 20577874, colors: [RED], sizes: APPAREL, featured: false, fresh: false, sold: 230,
    desc: 'A true wrap with a deep V and a tie waist that adjusts to you. Flattering on every shape.',
    details: ['Linen-viscose blend', 'Self-tie waist', 'Machine wash cold'] },
  { slug: 'sequin-party-dress', name: 'Sequin Party Dress', cat: 'women-dresses', price: 189, compare: 240, img: 18904271, colors: [BLACK, GOLD], sizes: APPAREL, featured: true, fresh: false, sold: 96,
    desc: 'Hand-applied sequins on a stretch base, cut short with long sleeves for balance.',
    details: ['Sequin embroidery on stretch mesh', 'Fully lined', 'Dry clean only'] },
  { slug: 'floral-day-dress', name: 'Floral Day Dress', cat: 'women-dresses', price: 96, compare: null, img: 36679410, colors: [CREAM], sizes: APPAREL, featured: false, fresh: true, sold: 150,
    desc: 'A light, easy dress with a vintage print and a hem that moves. Made for long, slow days.',
    details: ['100% cotton voile', 'Printed in small batches', 'Machine wash cold'] },
  { slug: 'poplin-shirt-dress', name: 'Poplin Shirt Dress', cat: 'women-dresses', price: 129, compare: 165, img: 29017408, colors: [WHITE, NAVY], sizes: APPAREL, featured: true, fresh: false, sold: 265,
    desc: 'Crisp cotton poplin cut like a shirt and finished like a dress, with a removable belt and side pockets.',
    details: ['100% cotton poplin', 'Removable self belt', 'Side seam pockets'] },
  { slug: 'high-rise-straight-jeans', name: 'High-Rise Straight Jeans', cat: 'women-jeans', price: 98, compare: null, img: 17630811, colors: [INDIGO, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 610,
    desc: 'Rigid denim with a high waist and a straight leg that falls clean over the shoe.',
    details: ['100% cotton denim, 12 oz', 'High rise, straight leg', 'Machine wash cold, inside out'] },
  { slug: 'ripped-slim-jeans', name: 'Ripped Slim Jeans', cat: 'women-jeans', price: 89, compare: 110, img: 30710023, colors: [LIGHTWASH], sizes: APPAREL, featured: false, fresh: false, sold: 240,
    desc: 'A slim leg with a light wash and hand-finished rips. Stretch denim that keeps its shape.',
    details: ['98% cotton, 2% elastane', 'Hand-finished distressing', 'Machine wash cold'] },
  { slug: 'wide-leg-jeans', name: 'Wide-Leg Jeans', cat: 'women-jeans', price: 105, compare: null, img: 17286059, colors: [MIDWASH], sizes: APPAREL, featured: false, fresh: true, sold: 300,
    desc: 'A wide leg with a long inseam, cut from a soft, drapey denim that breaks beautifully.',
    details: ['100% cotton denim', 'Wide leg, high rise', 'Machine wash cold'] },
  { slug: 'pleated-wide-trousers', name: 'Pleated Wide Trousers', cat: 'women-trousers', price: 112, compare: null, img: 37330070, colors: [BEIGE, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 355,
    desc: 'Double-pleated and pressed to a sharp crease, with a full leg that moves like a skirt.',
    details: ['Wool-blend suiting', 'Double pleat, side pockets', 'Dry clean recommended'] },
  { slug: 'tailored-trousers', name: 'Tailored Trousers', cat: 'women-trousers', price: 118, compare: 140, img: 16998405, colors: [BLACK, NAVY], sizes: APPAREL, featured: false, fresh: false, sold: 275,
    desc: 'A clean, straight trouser with a hidden closure and a waistband that sits exactly where it should.',
    details: ['Wool-blend suiting', 'Hidden hook and bar closure', 'Dry clean recommended'] },
  { slug: 'cropped-cigarette-trousers', name: 'Cropped Cigarette Trousers', cat: 'women-trousers', price: 92, compare: null, img: 41426456, colors: [BEIGE, OLIVE], sizes: APPAREL, featured: false, fresh: true, sold: 160,
    desc: 'Cropped at the ankle with a slim, tapered leg. Made to show off a good shoe.',
    details: ['Cotton-stretch twill', 'Cropped, tapered leg', 'Machine wash cold'] },
  { slug: 'wool-blazer', name: 'Wool Blazer', cat: 'women-jackets', price: 210, compare: 265, img: 19531049, colors: [NAVY, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 220,
    desc: 'A single-breasted blazer in Italian wool with a soft shoulder and a long, lean line.',
    details: ['80% wool, 20% polyamide', 'Half-lined, two-button front', 'Dry clean only'] },
  { slug: 'cropped-leather-jacket', name: 'Cropped Leather Jacket', cat: 'women-jackets', price: 285, compare: null, img: 19583672, colors: [BLACK, BROWN], sizes: APPAREL, featured: true, fresh: true, sold: 130,
    desc: 'Supple lamb leather, cropped at the waist, with an asymmetric zip and clean, minimal hardware.',
    details: ['100% lamb leather', 'Asymmetric zip, quilted lining', 'Specialist leather clean'] },
  { slug: 'structured-blazer', name: 'Structured Blazer', cat: 'women-jackets', price: 195, compare: null, img: 18951525, colors: [BEIGE, BLACK], sizes: APPAREL, featured: false, fresh: false, sold: 175,
    desc: 'A sharper shoulder and a defined waist, for days that need a little more armour.',
    details: ['Wool-blend suiting', 'Padded shoulder, nipped waist', 'Dry clean only'] },
  { slug: 'polka-dot-midi-skirt', name: 'Polka Dot Midi Skirt', cat: 'women-skirts', price: 88, compare: null, img: 17805851, colors: [BLACK], sizes: APPAREL, featured: false, fresh: true, sold: 145,
    desc: 'A fluid midi with a fine polka dot print and a hem that catches the air as you walk.',
    details: ['Viscose crepe', 'Elasticated back waist', 'Machine wash cold, gentle'] },
  { slug: 'black-midi-skirt', name: 'Black Midi Skirt', cat: 'women-skirts', price: 76, compare: 95, img: 18809803, colors: [BLACK], sizes: APPAREL, featured: false, fresh: false, sold: 310,
    desc: 'The simplest skirt in the wardrobe: a straight midi with a back vent and a hidden zip.',
    details: ['Cotton-blend twill', 'Back vent, hidden zip', 'Machine wash cold'] },
  { slug: 'satin-slip-skirt', name: 'Satin Slip Skirt', cat: 'women-skirts', price: 82, compare: null, img: 20563866, colors: [BEIGE, BLACK], sizes: APPAREL, featured: false, fresh: true, sold: 190,
    desc: 'A bias-cut satin skirt that falls in one clean line. Wear it with a knit now and a tank later.',
    details: ['Recycled satin polyester', 'Bias cut, elasticated waist', 'Hand wash cold'] },
  { slug: 'essential-cotton-tee', name: 'Essential Cotton Tee', cat: 'men-t-shirts', price: 34, compare: null, img: 30710033, colors: [WHITE, BLACK, GREY], sizes: APPAREL, featured: true, fresh: false, sold: 880,
    desc: 'A heavyweight cotton tee with a clean neckline that holds its shape wash after wash.',
    details: ['100% organic cotton, 220 gsm', 'Ribbed collar, twin-needle hem', 'Machine wash cold'] },
  { slug: 'heavyweight-pocket-tee', name: 'Heavyweight Pocket Tee', cat: 'men-t-shirts', price: 42, compare: 52, img: 37704849, colors: [WHITE, OLIVE], sizes: APPAREL, featured: false, fresh: false, sold: 420,
    desc: 'A denser jersey with a chest pocket and a boxier body. Made to be worn on its own.',
    details: ['100% cotton, 260 gsm', 'Chest pocket, boxy fit', 'Machine wash cold'] },
  { slug: 'relaxed-crew-tee', name: 'Relaxed Crew Tee', cat: 'men-t-shirts', price: 38, compare: null, img: 4115035, colors: [BLACK, CREAM], sizes: APPAREL, featured: false, fresh: true, sold: 260,
    desc: 'A relaxed fit with a wider sleeve and a slightly longer body. The everyday tee.',
    details: ['100% combed cotton', 'Relaxed fit, longer body', 'Machine wash cold'] },
  { slug: 'oxford-shirt', name: 'Oxford Shirt', cat: 'men-shirts', price: 78, compare: null, img: 28710322, colors: [WHITE, LIGHTBLUE], sizes: APPAREL, featured: true, fresh: false, sold: 490,
    desc: 'The Oxford, done properly: a soft roll collar, a box pleat and buttons you can actually fasten.',
    details: ['100% cotton Oxford cloth', 'Button-down collar, box pleat', 'Machine wash cold'] },
  { slug: 'checked-flannel-shirt', name: 'Checked Flannel Shirt', cat: 'men-shirts', price: 84, compare: 105, img: 29094072, colors: [REDCHECK, GREENCHECK], sizes: APPAREL, featured: false, fresh: false, sold: 310,
    desc: 'Brushed flannel in a classic check, cut generously enough to wear over a tee.',
    details: ['100% brushed cotton flannel', 'Two chest pockets', 'Machine wash cold'] },
  { slug: 'linen-camp-shirt', name: 'Linen Camp Shirt', cat: 'men-shirts', price: 88, compare: null, img: 17251247, colors: [CREAM, NAVY], sizes: APPAREL, featured: false, fresh: true, sold: 200,
    desc: 'A camp collar in washed linen, cut short so it sits well over trousers without tucking.',
    details: ['100% washed linen', 'Camp collar, straight hem', 'Machine wash cold'] },
  { slug: 'slim-tapered-jeans', name: 'Slim Tapered Jeans', cat: 'men-jeans', price: 105, compare: null, img: 16390574, colors: [INDIGO, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 540,
    desc: 'A slim leg that tapers from the knee, in a mid-weight denim with just enough give.',
    details: ['99% cotton, 1% elastane', 'Slim fit, tapered leg', 'Machine wash cold'] },
  { slug: 'loose-fit-jeans', name: 'Loose Fit Jeans', cat: 'men-jeans', price: 98, compare: 118, img: 17720471, colors: [MIDWASH], sizes: APPAREL, featured: false, fresh: false, sold: 330,
    desc: 'A loose, straight leg with a longer rise, cut from rigid denim that softens with wear.',
    details: ['100% cotton denim, 13 oz', 'Loose fit, straight leg', 'Machine wash cold, inside out'] },
  { slug: 'chino-trousers', name: 'Chino Trousers', cat: 'men-trousers', price: 82, compare: null, img: 32601595, colors: [BEIGE, OLIVE, NAVY], sizes: APPAREL, featured: false, fresh: false, sold: 470,
    desc: 'A clean chino with a flat front and a straight leg. Works with a shirt or a tee.',
    details: ['98% cotton, 2% elastane twill', 'Flat front, slash pockets', 'Machine wash cold'] },
  { slug: 'pleated-suit-trousers', name: 'Pleated Suit Trousers', cat: 'men-trousers', price: 125, compare: 150, img: 34996600, colors: [BLACK, GREY], sizes: APPAREL, featured: true, fresh: false, sold: 180,
    desc: 'Single-pleated suit trousers with a wide leg and a pressed crease, cut from Italian wool.',
    details: ['Wool-blend suiting', 'Single pleat, side adjusters', 'Dry clean recommended'] },
  { slug: 'suit-blazer', name: 'Suit Blazer', cat: 'men-jackets', price: 235, compare: null, img: 27496864, colors: [NAVY, BLACK], sizes: APPAREL, featured: true, fresh: false, sold: 140,
    desc: 'A two-button blazer with a natural shoulder, half-lined for weight and finished with patch pockets.',
    details: ['Italian wool-blend', 'Half-lined, patch pockets', 'Dry clean only'] },
  { slug: 'blue-cotton-blazer', name: 'Blue Cotton Blazer', cat: 'men-jackets', price: 148, compare: 178, img: 17961841, colors: [BLUE], sizes: APPAREL, featured: false, fresh: true, sold: 120,
    desc: 'A relaxed, unstructured blazer in brushed cotton twill, cut boxy with patch pockets and a soft shoulder.',
    details: ['100% brushed cotton twill', 'Unstructured, patch pockets', 'Machine wash cold, warm iron'] },
  { slug: 'heavyweight-hoodie', name: 'Heavyweight Hoodie', cat: 'men-hoodies', price: 96, compare: null, img: 30910910, colors: [NAVY, GREY, BLACK], sizes: APPAREL, featured: true, fresh: true, sold: 380,
    desc: 'A dense loopback hoodie with a double-layer hood and a body that holds its shape.',
    details: ['100% cotton loopback, 420 gsm', 'Double-layer hood, kangaroo pocket', 'Machine wash cold'] },
  { slug: 'zip-through-hoodie', name: 'Zip-Through Hoodie', cat: 'men-hoodies', price: 104, compare: 128, img: 30257619, colors: [BLACK, OLIVE], sizes: APPAREL, featured: false, fresh: false, sold: 210,
    desc: 'A full-zip hoodie in brushed fleece with a tall collar and clean, tonal hardware.',
    details: ['Cotton-poly fleece, 380 gsm', 'Full zip, side pockets', 'Machine wash cold'] },
  { slug: 'relaxed-hoodie', name: 'Relaxed Hoodie', cat: 'men-hoodies', price: 88, compare: null, img: 15564085, colors: [CREAM, GREY], sizes: APPAREL, featured: false, fresh: true, sold: 165,
    desc: 'An oversized, dropped-shoulder hoodie in soft fleece. The one you steal back.',
    details: ['Cotton-rich fleece', 'Dropped shoulder, oversized fit', 'Machine wash cold'] },
  { slug: 'leather-tote', name: 'Leather Tote', cat: 'accessories-bags', price: 195, compare: null, img: 36367484, colors: [BLACK, TAN], sizes: ONE, featured: true, fresh: false, sold: 240,
    desc: 'A structured tote in vegetable-tanned leather with a suede lining and a magnetic close.',
    details: ['Vegetable-tanned leather', 'Suede lining, magnetic close', 'Fits a 14-inch laptop'] },
  { slug: 'mini-shoulder-bag', name: 'Mini Shoulder Bag', cat: 'accessories-bags', price: 145, compare: 180, img: 22432991, colors: [BLACK, CREAM], sizes: ONE, featured: false, fresh: true, sold: 190,
    desc: 'A small shoulder bag with a single strap and just enough room for the essentials.',
    details: ['Grained leather', 'Adjustable strap, zip close', 'Cotton twill lining'] },
  { slug: 'structured-handbag', name: 'Structured Handbag', cat: 'accessories-bags', price: 230, compare: null, img: 35666033, colors: [TAN, BLACK], sizes: ONE, featured: false, fresh: false, sold: 110,
    desc: 'A top-handle bag with a clean silhouette, gold-tone hardware and a detachable strap.',
    details: ['Full-grain leather', 'Detachable shoulder strap', 'Protective dust bag included'] },
  { slug: 'leather-sneakers', name: 'Leather Sneakers', cat: 'accessories-shoes', price: 165, compare: null, img: 28953577, colors: [BLACK, WHITE], sizes: SHOES, featured: true, fresh: false, sold: 330,
    desc: 'A minimal low-top in soft leather with a cup sole and a cushioned insole.',
    details: ['Full-grain leather upper', 'Rubber cup sole', 'Made in Portugal'] },
  { slug: 'court-trainers', name: 'Court Trainers', cat: 'accessories-shoes', price: 138, compare: 168, img: 15229823, colors: [WHITE, GREY], sizes: SHOES, featured: false, fresh: false, sold: 260,
    desc: 'A clean court trainer with a leather upper and a slim, low profile.',
    details: ['Leather and textile upper', 'Vulcanised rubber sole', 'Removable insole'] },
  { slug: 'runner-sneakers', name: 'Runner Sneakers', cat: 'accessories-shoes', price: 152, compare: null, img: 29548615, colors: [WHITE, BLACK], sizes: SHOES, featured: false, fresh: true, sold: 200,
    desc: 'A lightweight runner with a knit upper and a foam midsole built for long days on your feet.',
    details: ['Recycled knit upper', 'Foam midsole, rubber outsole', 'Machine washable (cold)'] },
  { slug: 'leather-belt', name: 'Leather Belt', cat: 'accessories-belts', price: 78, compare: null, img: 35322147, colors: [BROWN, BLACK], sizes: BELTSIZES, featured: false, fresh: false, sold: 350,
    desc: 'A full-grain leather belt with a solid brass buckle and a hand-burnished edge.',
    details: ['Full-grain leather, 3.5 cm', 'Solid brass buckle', 'Made in Italy'] },
  { slug: 'slim-black-belt', name: 'Slim Black Belt', cat: 'accessories-belts', price: 64, compare: 80, img: 38053192, colors: [BLACK], sizes: BELTSIZES, featured: false, fresh: false, sold: 280,
    desc: 'A narrow belt with a brushed buckle, made to sit quietly under tailoring.',
    details: ['Smooth calf leather, 2.5 cm', 'Brushed nickel buckle', 'Five holes for adjustability'] },
  { slug: 'wool-fedora', name: 'Wool Fedora', cat: 'accessories-hats', price: 92, compare: null, img: 34200743, colors: [BLACK, BEIGE], sizes: ONE, featured: false, fresh: false, sold: 150,
    desc: 'A classic fedora in wool felt with a grosgrain band and a structured brim.',
    details: ['100% wool felt', 'Grosgrain band, structured brim', 'Spot clean only'] },
  { slug: 'straw-bucket-hat', name: 'Straw Bucket Hat', cat: 'accessories-hats', price: 58, compare: 72, img: 38339998, colors: [BEIGE, CREAM], sizes: ONE, featured: false, fresh: true, sold: 210,
    desc: 'A soft straw bucket hat with a wide brim, made for sun and long afternoons outside.',
    details: ['Natural straw', 'Wide brim, inner band', 'Do not wash'] }
]

export function imagesFor(product, index) {
  const pool = product.cat.startsWith('men') ? EDITORIAL.men : product.cat.startsWith('accessories') ? EDITORIAL.accessories : EDITORIAL.women
  const secondary = pool[index % pool.length]
  return [px(product.img), px(secondary)]
}
