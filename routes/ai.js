const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

// We will use a direct fetch to bypass SDK 404 issues
const apiKey = (process.env.GEMINI_API_KEY || '').replace(/["']/g, '').trim();

router.post('/recipe-ingredients', async (req, res) => {
  try {
    const { foodName } = req.body;

    if (!foodName) {
      return res.status(400).json({ success: false, message: 'Please provide a dish name.' });
    }

    if (!apiKey) {
       return res.status(500).json({ success: false, message: 'API Key missing.' });
    }

    const prompt = `You are a shopping assistant for a grocery store. The user wants to make "${foodName}". 
    List the essential raw grocery ingredients (spices, flour, oil, vegetables, dairy, etc.) needed to make this. 
    Provide only the names of ingredients as a JSON array of strings. Do not include units or quantities. 
    Example Output: ["maida", "yeast", "tomato sauce", "cheese", "capsicum", "olive oil"]`;

    // Using the specific model version available for this API key
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
        console.error('Gemini API Error:', data);
        throw new Error(data.error?.message || 'API request failed');
    }

    const text = data.candidates[0].content.parts[0].text;
    console.log('AI Raw Output:', text);
    
    // Extract JSON array from text
    const jsonMatch = text.match(/\[.*\]/s);
    if (!jsonMatch) {
      throw new Error('Failed to parse AI response');
    }

    const ingredients = JSON.parse(jsonMatch[0]);

    // Search for these ingredients in the database
    const matchedProducts = [];
    for (const ingredient of ingredients) {
      const escapedIngredient = ingredient.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const product = await Product.findOne({
        $or: [
          { name: { $regex: escapedIngredient, $options: 'i' } },
          { description: { $regex: escapedIngredient, $options: 'i' } }
        ]
      });
      if (product) matchedProducts.push(product);
    }

    const uniqueProducts = Array.from(new Map(matchedProducts.map(p => [p._id.toString(), p])).values());

    res.json({
      success: true,
      originalDish: foodName,
      ingredientsSuggested: ingredients,
      matchedProducts: uniqueProducts
    });

  } catch (error) {
    console.error('AI Route Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
