// Isolated read-only fixture for the contact page header. No hosted credentials.
const { categories, brands, products } = require('../../../src/lib/catalogue/generated/catalogue.json')
const product_shelf = products.filter(p => p.price > 0).map(p => ({
  id:p.id, sku:p.sku, slug:p.slug, category_id:p.categoryId, brand_id:p.brandId,
  family_id:p.familyId, display_name:p.family, price_tzs:p.price, offer_price_tzs:null,
  pack_size_label:p.packSize, in_stock:p.inStock, available:p.stockQty
}))
require('node:http').createServer((req,res)=>{
  const name = req.url.split('?')[0].split('/').pop()
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify(({categories,brands,product_shelf})[name] || []))
}).listen(32823,'127.0.0.1')
