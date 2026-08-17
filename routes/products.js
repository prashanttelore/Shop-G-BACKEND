const express = require('express');
const Product = require('../models/Product');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// ─── GET /api/products ────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (category) filter.category = category;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const pageConfig = parseInt(page);
    const limitConfig = parseInt(limit);
    const skip = (pageConfig - 1) * limitConfig;

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitConfig);

    const total = await Product.countDocuments(filter);

    let substitutes = [];
    if (search && products.length > 0) {
      // Check if ALL returned products are out of stock
      const allOutOfStock = products.every((p) => p.stock === 0 || p.stock == null);
      if (allOutOfStock) {
        // Find substitutes: split search query into distinct words to find related products
        const searchWords = search.split(/\s+/).filter((w) => w.length > 2);
        if (searchWords.length > 0) {
          const regexStr = searchWords.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
          const subFilter = {
            name: { $regex: regexStr, $options: 'i' },
            stock: { $gt: 0 },
            _id: { $nin: products.map((p) => p._id) }
          };
          if (category) subFilter.category = category;

          substitutes = await Product.find(subFilter).limit(8);
        }
      }
    }

    res.json({
      success: true,
      count: products.length,
      total,
      page: pageConfig,
      pages: Math.ceil(total / limitConfig),
      products,
      substitutes,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/products/trending ───────────────────────────────────────────────
router.get('/trending', async (req, res) => {
  try {
    const products = await Product.aggregate([{ $sample: { size: 12 } }]);
    res.json({ success: true, products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/products/:id ────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/products ───────────────────────────────────────────────────────
router.post('/', protect, admin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, message: 'Product created', product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PUT /api/products/:id ────────────────────────────────────────────────────
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, message: 'Product updated', product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── DELETE /api/products/:id ─────────────────────────────────────────────────
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ─── POST /api/products/bulk ──────────────────────────────────────────────────
router.post('/bulk', protect, admin, async (req, res) => {
  try {
    const products = req.body;
    if (!Array.isArray(products)) {
      return res.status(400).json({ success: false, message: 'Invalid data format. Expected an array.' });
    }
    const seedData = await Product.insertMany(products);
    res.status(201).json({ success: true, message: `Successfully added ${seedData.length} products`, products: seedData });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// ─── POST /api/products/seed ──────────────────────────────────────────────────
// Run once to populate DB with all original ShopG products
router.post('/seed', async (req, res) => {
  try {
    await Product.deleteMany({});

    // Helper: generate a consistent product image using DiceBear API
    // Each product gets a unique, attractive placeholder based on its name
    const img = (name) => `https://api.dicebear.com/9.x/icons/svg?seed=${encodeURIComponent(name)}&backgroundColor=f0f0f0&radius=12`;

    const products = [
      // ── Grocery ──────────────────────────────────────────────────────────────
      { name: 'Parle-G', price: 10, category: 'grocery', image: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Amul Bread', price: 25, category: 'grocery', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Britannia Toast', price: 25, category: 'grocery', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Fortune Oil', price: 180, category: 'grocery', image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Madhur Sugar', price: 40, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Besan', price: 55, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Moong Dal', price: 48, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Unpolished Moong Dal', price: 58, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Red Label Tea Powder', price: 176, category: 'grocery', image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Camel Sago', price: 99, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Fresh Maida', price: 29, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Masoor Dal', price: 47, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Dhoop', price: 14, category: 'grocery', image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Amul Shudh Ghee', price: 199, category: 'grocery', image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Poha', price: 98, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Papad', price: 12, category: 'grocery', image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Peanut', price: 59, category: 'grocery', image: 'https://images.unsplash.com/photo-1528751014936-863e6e7a319c?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Chana Dal', price: 75, category: 'grocery', image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80', stock: 50 },

      // ── Spices ───────────────────────────────────────────────────────────────
      { name: 'Sambar Masala', price: 47, category: 'spices', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Jeera Powder', price: 33, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Jeera', price: 27, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Coriander Powder', price: 47, category: 'spices', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Mutton Gravy Mix', price: 25, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Chicken Masala', price: 44, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Rambandhu Papad Masala', price: 60, category: 'spices', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Mirchi Powder', price: 57, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Turmeric Powder', price: 49, category: 'spices', image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Ambari Chatpat Masala', price: 65, category: 'spices', image: 'https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Rambandhu Achar Masala', price: 79, category: 'spices', image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=500&auto=format&fit=crop&q=80', stock: 50 },

      // ── Personal Care ─────────────────────────────────────────────────────────
      { name: 'Cinthol Soap', price: 10, category: 'personalcare', image: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Pears Soap', price: 25, category: 'personalcare', image: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Dove Soap', price: 25, category: 'personalcare', image: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Red Harpic', price: 180, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Garnier Face Wash', price: 40, category: 'personalcare', image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Himalaya Face Wash', price: 55, category: 'personalcare', image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Lizol', price: 179, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Vaseline Body Lotion', price: 58, category: 'personalcare', image: 'https://images.unsplash.com/photo-1608248597349-2e11899147e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Moisturising Cream', price: 176, category: 'personalcare', image: 'https://images.unsplash.com/photo-1608248597349-2e11899147e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Cetaphil Moisturising', price: 99, category: 'personalcare', image: 'https://images.unsplash.com/photo-1608248597349-2e11899147e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Parachute Hair Oil', price: 139, category: 'personalcare', image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Navratna Hair Oil', price: 69, category: 'personalcare', image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Bathroom Cleaner', price: 70, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Hamam Soap', price: 28, category: 'personalcare', image: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Glass Cleaner', price: 98, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Ariel Powder', price: 88, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Wild Stone Perfume', price: 249, category: 'personalcare', image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Surf Liquid', price: 130, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Lux Soap', price: 25, category: 'personalcare', image: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Dish Wash Liquid', price: 98, category: 'personalcare', image: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=500&auto=format&fit=crop&q=80', stock: 50 },

      // ── Baby Care ─────────────────────────────────────────────────────────────
      { name: 'Himalaya Baby Soap', price: 49, category: 'babycare', image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Baby Oil', price: 75, category: 'babycare', image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Baby Powder', price: 122, category: 'babycare', image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Baby Lotion', price: 180, category: 'babycare', image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=80', stock: 50 },

      // ── Beauty ────────────────────────────────────────────────────────────────
      { name: 'Foundation', price: 149, category: 'beauty', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Kenra Shampoo', price: 250, category: 'beauty', image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Beauty Blender', price: 99, category: 'beauty', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Makeup Enhancer', price: 180, category: 'beauty', image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=500&auto=format&fit=crop&q=80', stock: 50 },
      { name: 'Face Scrub for Men', price: 190, category: 'beauty', image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=500&auto=format&fit=crop&q=80', stock: 50 },
    ];

    await Product.insertMany(products);
    res.json({ success: true, message: `Seeded ${products.length} products` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
