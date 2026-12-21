const fs = require('node:fs')
const read = path => fs.readFileSync(path,'utf8')
const config = JSON.parse(read('settings.json'))

function make(config,campaignFile,couponFile,css,js,now){
 const parse=s=>s.trim().split(/\r?\n/).slice(1).filter(Boolean).map(line=>line.trim().split(','))
 const check=(ok,value)=>{if(!ok)throw Error('Invalid data: '+value)}
 const day=zone=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 const date=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
 const campaigns=Object.create(null)
 for(const [id,scope,start,end,zone,enabled] of parse(campaignFile)){
  check(/^[a-z0-9_-]+$/.test(id)&&!Object.hasOwn(campaigns,id)&&['global','en-US'].includes(scope)&&start<=end&&[start,end].every(d=>new Date(d).toISOString().slice(0,10)===d)&&['0','1'].includes(enabled),id)
  const d=day(zone)
  campaigns[id]={pool:scope==='global'?'global':'usa',active:enabled==='1'&&start<=d&&d<=end,start,end,zone:zone==='America/Los_Angeles'?'PT':zone}
 }
 const offers=[]
 for(const [id,code,off,min,rule,buyer,enabled] of parse(couponFile)){
   const camp=campaigns[id]
   check(camp&&/^[A-Z0-9_-]{2,32}$/.test(code)&&+off>0&&+min>=+off&&[min,off].every(n=>/^\d{1,7}(\.\d\d?)?$/.test(n))&&['gt','gte'].includes(rule)&&['new','returning','any'].includes(buyer)&&['0','1'].includes(enabled),code)
   if(camp.active&&enabled==='1')offers.push({...camp,code,off:+off,min:+min,rule,buyer})
 }
 offers.sort((a,b)=>a.min-b.min)
 const groups=[
 ['global','Global','USD','Global','World','Discount and order minimum','Coupon code','New customers','Returning customers','Check the shipping address and eligible items at checkout.'],
 ['usa','USA','USD','USA','US','Discount and order minimum','Coupon code','New customers','Returning customers','Use a US shipping address. These codes have their own dates and order minimums.'],
 ['canada','Canada','CAD','Canada','CA','Discount and order minimum','Coupon code','New customers','Returning customers','Use the US dollar subtotal, not the amount in Canadian dollars.'],
 ['uk','UK','GBP','United Kingdom','GB','Discount and order minimum','Coupon code','New customers','Returning customers','If the basket is in pounds, check the eligible USD subtotal before choosing a tier.'],
 ['ukraine','Ukraine','UAH','Україна','UA','Знижка та сума замовлення','Промокод','Нові покупці','Постійні покупці','Суми вказані в доларах США, а не в гривнях. Перевірте доступність знижки під час оплати.'],
 ['saudi-arabia','Saudi Arabia','SAR','السعودية','SA','الخصم وقيمة الطلب','كود الخصم','عميل جديد','عميل عائد','المبالغ بالدولار الأمريكي. تأكد من قبول الكود لعنوانك قبل الدفع.'],
 ['france','France','EUR','France','FR','Remise et montant minimum','Code promo','Nouveaux clients','Clients existants','Les seuils sont en dollars américains. Vérifiez la remise avant de payer.'],
 ['spain','Spain','EUR','España','ES','Descuento y pedido mínimo','Código','Clientes nuevos','Clientes habituales','Los importes están en dólares estadounidenses. Comprueba el descuento antes de pagar.'],
 ['germany','Germany','EUR','Deutschland','DE','Rabatt und Mindestbestellwert','Gutscheincode','Neukunden','Bestandskunden','Angaben in US-Dollar. Prüfe vor dem Bezahlen, ob der Rabatt gilt.'],
 ['italy','Italy','EUR','Italia','IT','Sconto e ordine minimo','Codice','Nuovi clienti','Clienti abituali','Gli importi sono in dollari statunitensi. Controlla lo sconto prima di pagare.'],
 ['poland','Poland','PLN','Polska','PL','Rabat i minimalna kwota','Kod rabatowy','Nowi klienci','Powracający klienci','Kwoty w dolarach amerykańskich. Sprawdź rabat przed płatnością.'],
 ['brazil','Brazil','BRL','Brasil','BR','Desconto e pedido mínimo','Cupom','Novos clientes','Clientes recorrentes','Valores em dólares americanos. Confira o desconto antes de pagar.'],
 ['mexico','Mexico','MXN','México','MX','Descuento y pedido mínimo','Código','Clientes nuevos','Clientes habituales','Los importes son en USD, no en pesos mexicanos. Verifica el descuento antes de pagar.']
 ]
 const regions=groups.map(([key,name,currency])=>({id:`aliexpress-${key}-coupon-codes`,name,currency,pool:key==='usa'?'usa':'global'}))
 const languages=['en','en-US','en-CA','en-GB','uk','ar','fr','es','de','it','pl','pt-BR','es-MX']
 const tier=r=>`<bdi dir="ltr">$${r.off} off ${r.rule==='gt'?'over ':''}$${r.min}${r.rule==='gte'?'+':''}</bdi>`
 const icon='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="7" y="7" width="11" height="11" rx="2"/><path d="M13 5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2"/></svg>'
 const period=r=>date(r.start)+' – '+date(r.end)+' ('+r.zone+')'
 const code=r=>`<button type="button" class="copy" data-code="${r.code}" aria-label="Copy ${r.code}" dir="ltr"><code>${r.code}</code>${icon}</button>`
 const list=pool=>offers.filter(r=>r.pool===pool)
 const summary=pool=>[...new Set(list(pool).map(period))].join(' · ')
 const table=(rows,i)=>{
  const [,,,,,first,second,n,r]=groups[i]
  const multipleDates=new Set(rows.map(period)).size>1
  return `<table lang="${languages[i]}" dir="${i===5?'rtl':'ltr'}" aria-label="${regions[i].name} USD"><thead><tr><th scope="col">${first}</th><th scope="col">${second}</th></tr></thead><tbody>`+rows.map(o=>`<tr><td><strong>${i<4?tier(o):`<bdi dir="ltr">−$${o.off} &nbsp;·&nbsp; ${o.rule==='gte'?'≥':'&gt;'} $${o.min}</bdi>`}</strong>${o.buyer==='any'?'':`<small>${o.buyer==='new'?`<span class="new">${n}</span>`:r}</small>`}${multipleDates?`<small>${period(o)}</small>`:''}</td><td>${code(o)}</td></tr>`).join('')+'</tbody></table>'
 }
 const link=(r,label=r.name)=>`<a href="#${r.id}">${label}</a>`
 const back='<p class="back"><a href="#countries">↑ Back to countries</a></p>'
 const section=(r,i)=>{
  const rows=list(r.pool),newRows=rows.filter(x=>x.buyer==='new'),rest=rows.filter(x=>x.buyer!=='new')
  const detail=i<2?'':`<p><strong>${groups[i][3]} · ${r.currency}</strong> &nbsp; Global offers in USD · Eligibility unconfirmed<br><span lang="${languages[i]}" dir="auto">${groups[i][9]}</span></p>`
  const data=!rows.length?'<p>No active codes listed for this region.</p>':`<p><strong>Coupon dates:</strong> ${summary(r.pool)}</p>`+(i===0?((newRows.length?'<h3 id="new-customers">New customer codes</h3>'+table(newRows,i):'')+(rest.length?'<h3>Global discounts by order value</h3>'+table(rest,i):'')):table(rows,i))
  return `<section><h2 id="${r.id}">AliExpress ${i===1?"USA Exclusive":r.name} Coupon Codes</h2>${detail||`<p><strong>Currency:</strong> USD · ${groups[i][9]}</p>`}${data}${back}</section>`
 }
 const peak=pool=>list(pool).sort((a,b)=>b.off-a.off)[0]
 const max=offers.length?Math.max(...offers.map(o=>o.off)):0
 const month=now.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
 const title=`AliExpress Promo Codes &amp; Coupons ${month}${max?' – Up to $'+max+' Off':''}`
 const nav=regions.map((r,i)=>link(r,`<img width="20" height="15" alt="" src="https://aliexpresscodes.github.io/aliexpress-promo-code/flags/${i?groups[i][4].toLowerCase():'global'}.svg"> ${r.name}`)).join(' · ')
 const lead=regions.slice(0,2).filter(r=>peak(r.pool)).map(r=>`<strong>${r.name}:</strong> ${tier(peak(r.pool))}`).join(' &nbsp;·&nbsp; ')
 function eligible(offers,pool,total,buyer){
  return offers.filter(r=>r.pool===pool&&(r.buyer==='any'||r.buyer===buyer)&&(r.rule==='gt'?total>r.min:total>=r.min)).sort((a,b)=>b.off-a.off)
 }
 const shop=config.shop.replaceAll('&','&amp;')
 check(/^https:\/\/a\.aliexpress\.com\/[\w-]+$/.test(shop),'shop URL')
 const calendar=month==='December 2026'?`<h2 id="calendar">AliExpress sale calendar · December 2026</h2>
 <p>Event dates may vary by shipping destination. Each coupon has a separate validity period.</p>
 <a href="https://www.aliexpress.com/ssr/300000486/PeaGx4ETiS?disableNav=YES&amp;pha_manifest=ssr&amp;_immersiveMode=true"><img class="calendar" loading="lazy" src="https://ae-pic-a1.aliexpress-media.com/kf/S7ce52690d1174709acf7093ce6b47f9b6.jpg_.webp" alt="View the December 2026 sale calendar on AliExpress"></a>`:''
 const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="Compare AliExpress Global and USA promo codes by order amount. Browse 12 destinations, check coupon dates and copy individual codes.">
<meta property="og:title" content="${title}">
<meta property="og:url" content="${config.base}">
<meta property="og:type" content="website">
<meta property="og:description" content="Find a code by shipping destination, account type and order subtotal. Check the minimum spend and coupon dates.">
<link rel="canonical" href="${config.base}"><style>${css}</style></head>
<body><main id="top">
<strong><a href="#top">AliExpress Promo Codes</a></strong>
<h1>${title}</h1>
<p><strong>Last updated:</strong> ${date(config.updated)}</p>
<p>${lead||'There are no active offers in this guide today.'}</p>
<p>Compare the eligible subtotal in <strong>US dollars</strong>. Select a code to copy it. <strong><a rel="sponsored" href="${shop}">Visit AliExpress ↗</a></strong> to check your discount before paying.</p>
${regions.slice(0,2).filter(r=>list(r.pool).length).map(r=>`<strong>${r.name} dates:</strong> ${summary(r.pool)}`).join('<br>')}
<p style="margin-top:14px">The USA has separate codes. Other destinations show the same Global offers with local guidance. A country listing does not confirm that a coupon will work there.</p>
<nav aria-label="Page sections"><a href="#finder">Find a coupon</a> · <a href="#discounts">Biggest discounts</a> · ${calendar?'<a href="#calendar">Sale calendar</a> · ':''}<a href="#how">How to use a code</a> · <a href="#faq">FAQ</a></nav>
<nav id="countries" aria-label="Countries"><strong>Your country:</strong> ${nav}</nav>
<h2 id="finder">Find the Best AliExpress Code for Your Order</h2>
<form hidden><div class="fields"><label>Shipping destination<select id="country">${regions.map(r=>`<option value="${r.id}">${r.name} · ${r.pool==='usa'?'USA only':'Global'} (USD)</option>`).join('')}</select></label>
<label>Eligible subtotal (USD)<input id="subtotal" type="number" inputmode="decimal" required min="0" step="0.01" placeholder="150.00"></label></div>
<label class="check"><input type="checkbox" id="first"> This is my first AliExpress order</label>
<button class="go">Find my code</button> <a id="table-link" href="#${regions[0].id}">View coupon table</a>
<output id="result" aria-live="polite"></output></form><noscript>Compare the amounts in the tables below. Select the code text to copy it manually.</noscript>
<h2>AliExpress Coupon Codes by Country</h2>
<p><strong>≥</strong> includes the amount shown. <strong>&gt;</strong> requires more than that amount. For example, $59.00 does not qualify for a tier marked “over $59”.</p>
${regions.map(section).join('\n')}
<h2 id="discounts">Biggest discounts by offer group</h2>
<table><thead><tr><th>Offer group</th><th>Top discount</th></tr></thead><tbody>${regions.slice(0,2).map(r=>`<tr><td>${link(r)}</td><td>${peak(r.pool)?tier(peak(r.pool)):'No current offer'}</td></tr>`).join('')}</tbody></table>
${calendar}
<h2 id="how">How to use an AliExpress promo code</h2>
<ol><li>Sign in and set your shipping address on <a rel="sponsored" href="${shop}">AliExpress</a>.</li><li>Check the eligible subtotal after seller discounts, excluding shipping and tax.</li><li>Tap one code in the table, paste it in the promo code field and apply it.</li><li>Review the updated total before placing the order.</li></ol>
<h2 id="faq">AliExpress coupon FAQ</h2>
<h3>Why was my code declined?</h3><p>Check the destination, account type, eligible items and dates. A campaign can reach its redemption limit early. Try a lower tier if the subtotal changed.</p>
<h3>Can I use the local currency amount in the calculator?</h3><p>No. All limits on this page are in USD. Check your cart in USD before comparing offers. Changing currency does not change the shipping destination.</p>
<h3>Can I use two promo codes together?</h3><p>Try one at a time. Check whether applying it changes a store discount or a coin offer.</p>
<h3>Are these codes guaranteed?</h3><p>No. The guide checks the published date ranges automatically. Only checkout confirms eligibility for your order.</p>
${back}<footer>Independent coupon guide · <a href="#top">Back to top</a></footer></main>
<span id="feedback" role="status"></span>
<script>
const regions=${JSON.stringify(regions)},offers=${JSON.stringify(offers)};
${eligible.toString()}
${js}
form.hidden=false;
</script></body></html>`
 return {html,offers,regions,eligible}
}

function validate(result){
 const {html,offers,regions,eligible}=result
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
 assert(ids.length===new Set(ids).size,'Duplicate ids')
 for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(anchor),'Missing '+anchor)
 assert(regions[0].pool==='global','Default group')
 for(const region of regions){
  const part=html.split('id="'+region.id+'"')[1].split('</section>')[0]
  const rows=offers.filter(o=>o.pool===region.pool)
  assert(rows.length===(part.match(/data-code=/g)||[]).length,region.name)
  for(const {code} of rows)assert(part.includes('data-code="'+code+'"'),code)
 }
 for(const row of offers){
  const buyer=row.buyer==='any'?'returning':row.buyer
  const at=n=>eligible(offers,row.pool,n,buyer).includes(row)
  assert(!at(row.min-.01)&&at(row.min)===(row.rule==='gte')&&at(row.min+.01),'Minimum '+row.code)
 }
 new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1])
}

const result = make(config,read('campaigns.csv'),read('coupons.csv'),read('style.css'),read('app.js'),new Date())
validate(result)
fs.mkdirSync('public',{recursive:true})
fs.writeFileSync('public/index.html',result.html)
fs.writeFileSync('public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${config.base}</loc></url></urlset>
`)
console.log('Checked links, code tables, script syntax and thresholds for',result.regions.length,'regions and',result.offers.length,'offers.')
