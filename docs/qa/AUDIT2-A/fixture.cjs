// GET-only local fixture. Snapshot names, prices and images. Description rows are test data.
const { categories, brands, products } = require('../../../src/lib/catalogue/generated/catalogue.json')
const shelf = products.filter(p => p.publishable)
const product_shelf = shelf.map(p => ({
  id:p.id, sku:p.sku, slug:p.slug, category_id:p.categoryId, brand_id:p.brandId,
  family_id:p.familyId, display_name:p.family, price_tzs:p.price, offer_price_tzs:p.offerPrice,
  pack_size_label:p.packSize, in_stock:p.inStock, available:p.stockQty, variant_label:p.variant,
  image_path:p.image?.src.slice(1), image_width:p.image?.width, image_height:p.image?.height,
  best_seller:p.bestSeller, featured:p.featured,
}))
const product_id = shelf.find(p => p.family.includes('Handwash')).id
const product_content = [
  {product_id, locale:'sw', description:'Sabuni ya maji yenye harufu ya kipekee'},
  {product_id, locale:'en', description:'Distinctive fragrance'},
]
const images = new Map(shelf.filter(p=>p.image).map(p=>[p.image.src,'public'+p.image.src]))
require('node:http').createServer((req,res)=>{
  if (req.method !== 'GET') { res.writeHead(405).end(); return }
  const path = req.url.split('?')[0]
  const image = images.get(path.replace('/storage/v1/object/public/product-media',''))
  if (image) {
    res.setHeader('Content-Type','image/webp')
    require('node:fs').createReadStream(image).on('error',()=>res.writeHead(404).end()).pipe(res)
    return
  }
  const name = path.split('/').pop()
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify(({categories,brands,product_shelf,product_content})[name] || []))
}).listen(32823,'127.0.0.1')
