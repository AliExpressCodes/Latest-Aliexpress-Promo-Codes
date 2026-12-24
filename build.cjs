const fs = require('node:fs')
const read = path => fs.readFileSync(path,'utf8')
const config = JSON.parse(read('settings.json'))

function couponSources(config,offers,now){
 const base=config.base
 const terms='Amounts are USD. Compare the eligible merchandise subtotal after seller discounts, excluding tax and shipping. “Over” excludes the threshold. “At least” includes it.'
 const notes='Dates include both endpoints in the stated time zone. USA offers require US shipping. Global is a campaign label, not a guarantee of local availability. Country tables outside the USA repeat the Global terms.'
 const source='Independent guide based on campaign details supplied by the publisher. Dates and spend thresholds are checked automatically. Redemption, inventory and account eligibility are unverified until AliExpress applies the code at checkout.'
 const entries=offers.map(row=>{
  const audience={new:'new customers',returning:'returning customers',any:'new and returning customers'}[row.buyer]
  const scope=row.pool==='usa'?'USA only':'Global'
  return {
   id:row.anchor,code:row.code,campaign:row.campaign,market:row.pool,required_shipping_country:row.pool==='usa'?'US':null,
   customer:row.buyer,currency:'USD',discount:row.off,subtotal_operator:row.rule==='gt'?'>':'>=',subtotal_threshold:row.min,
   start_date_inclusive:row.start,end_date_inclusive:row.end,time_zone:row.timezone,
   checkout_verified:false,source_url:base+'#'+row.anchor,
   summary:`${scope} · ${row.code} gives $${row.off} off eligible orders ${row.rule==='gt'?'over':'of at least'} $${row.min} for ${audience}. ${row.start} through ${row.end} (${row.timezone}).`
  }
 })
 const feed={version:1,merchant:'AliExpress',source_url:base,editorial_date:config.updated,generated_at:now.toISOString(),methodology_url:base+'#sources',terms,availability:notes,provenance:source,unique_code_count:new Set(entries.map(r=>r.code)).size,offer_count:entries.length,offers:entries}
 const sections=['global','usa'].map(pool=>{
  const rows=entries.filter(r=>r.market===pool)
  return `## ${pool==='usa'?'USA exclusive codes':'Global codes'}\n\n`+(rows.length?rows.map(r=>`- ${r.summary} [Terms](${r.source_url})`).join('\n'):'No offers listed for this period.')
 })
 const markdown=`# AliExpress promo codes by order amount

[Coupon tables and calculator](${base}) · [JSON data](${base}coupons.json)

Edited ${config.updated}. Generated ${feed.generated_at}. ${entries.length} offer terms across ${feed.unique_code_count} codes.

${source}

${terms}

${notes}

${sections.join('\n\n')}

## How to apply a code

Set your delivery address, select a matching offer for your account and paste the code into the promo code field at checkout. Check the final price before paying. If rejected, check the dates, excluded items and minimum spend. A campaign can run out before its end date.
`
 const directory=`# AliExpress promo codes by destination

> Independent coupon tables with USD thresholds, account rules and inclusive dates. Global eligibility varies by destination. USA codes require US shipping. Availability is confirmed only at checkout.

## Sources

- [Coupon guide](${base}): Tables and order calculator.
- [Offer terms in Markdown](${base}coupons.md): One entry per discount rule with a direct link to its row.
- [Coupon data in JSON](${base}coupons.json): Amounts, comparison operators, account types, time zones and source URLs.
- [Publication method](${base}#sources): Source and availability limits.
`
 return {feed,markdown,directory,source}
}

function metadata({base,updated,googleVerification},month,offers,regions){
 const max=offers.length?Math.max(...offers.map(row=>row.off)):0
 const title=max?`AliExpress Promo Codes for ${month} | Up to $${max} Off`:'AliExpress Promo Codes by Country | Coupon Guide'
 const pools=[...new Set(offers.map(row=>row.pool))]
 const scope=pools.length===2?'Global and USA':pools[0]==='usa'?'USA':'Global'
 const description=max?`Compare ${scope} AliExpress codes for up to $${max} off. Enter your subtotal in USD, check dates and minimums, then copy a code for your account type.`:'Learn how to use AliExpress promo codes, check minimum order amounts in USD and resolve checkout errors. There are currently no active codes listed.'
 if(!/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9_-]+\/$/.test(base)||!/^\d{4}-\d{2}-\d{2}$/.test(updated)||new Date(updated).toISOString().slice(0,10)!==updated)throw Error('Check canonical URL or update date')
 if(googleVerification&&!/^[A-Za-z0-9_-]+$/.test(googleVerification))throw Error('Invalid verification value')
 const page={'@type':'CollectionPage','@id':base+'#page',url:base,name:title,description,inLanguage:'en',dateModified:updated}
 if(offers.length){
  const entries=offers.map((row,i)=>{
   const region=regions.find(r=>r.pool===row.pool)
   const customer={new:'new customers',returning:'returning customers',any:'new and returning customers'}[row.buyer]
   return {'@type':'ListItem',position:i+1,name:`${region.name} · ${row.code} · $${row.off} off orders ${row.rule==='gt'?'over':'of at least'} $${row.min} for ${customer}`,description:`USD. ${row.start} through ${row.end} (${row.zone}). Check eligibility at checkout.`,url:base+'#'+row.anchor}
  })
  page.mainEntity={'@type':'ItemList',name:'AliExpress coupon terms by order minimum',numberOfItems:entries.length,itemListElement:entries}
 }
 page.encoding=[['application/json','coupons.json'],['text/markdown','coupons.md']].map(([encodingFormat,file])=>({'@type':'MediaObject',encodingFormat,contentUrl:base+file}))
 const data=JSON.stringify({'@context':'https://schema.org',...page}).replace(/</g,'\\u003c')
 const head=`<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${base}">
<link rel="alternate" type="application/json" title="AliExpress coupon data" href="${base}coupons.json">
<link rel="alternate" type="text/markdown" title="Coupon terms and source links" href="${base}coupons.md">
<link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
<meta name="robots" content="index,follow,max-image-preview:large">
${googleVerification?`<meta name="google-site-verification" content="${googleVerification}">`:''}
<meta property="og:locale" content="en_US">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${base}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<script type="application/ld+json">${data}</script>`
 return {title,head}
}

function seoChecks(html,offers,config){
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const one=regex=>{const matches=[...html.matchAll(regex)];check(matches.length===1,String(regex));return matches[0][1]}
 const canonical=one(/<link rel="canonical" href="([^"]+)">/g)
 const title=one(/<title>([^<]+)<\/title>/g)
 const description=one(/<meta name="description" content="([^"]+)">/g)
 const schema=JSON.parse(one(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g))
 check(canonical===config.base&&canonical===schema.url,'Canonical mismatch')
 check(title===schema.name&&title===one(/<h1>([^<]+)<\/h1>/g),'Title mismatch')
 check(schema.description===description&&schema.dateModified===config.updated,'Page details')
 check(!html.includes('noindex')&&html.includes('name="viewport"'),'Indexability')
 check(!config.googleVerification||one(/name="google-site-verification" content="([^"]+)"/g)===config.googleVerification,'Verification tag')
 for(const [image] of html.matchAll(/<img\b[^>]*>/g))check(/\balt="[^"]+"/.test(image),'Add image description')
 const items=schema.mainEntity?.itemListElement||[]
 check(items.length===offers.length,'Incorrect number of offers')
 for(const [i,item] of items.entries()){
  const anchor=item.url.slice(canonical.length+1)
  const section=html.split('id="'+anchor+'"')[1]?.split('</section>')[0]
  check(item.name.includes(offers[i].code)&&section?.includes('data-code="'+offers[i].code+'"'),'Offer missing from table')
 }
}

function make(config,campaignFile,couponFile,css,js,now){
 const parse=s=>s.trim().split(/\r?\n/).slice(1).filter(Boolean).map(line=>line.trim().split(','))
 const check=(ok,value)=>{if(!ok)throw Error('Invalid data: '+value)}
 const day=zone=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 const date=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
 const campaigns=Object.create(null)
 for(const [id,scope,start,end,zone,enabled] of parse(campaignFile)){
  check(/^[a-z0-9_-]+$/.test(id)&&!Object.hasOwn(campaigns,id)&&['global','en-US'].includes(scope)&&start<=end&&[start,end].every(d=>new Date(d).toISOString().slice(0,10)===d)&&['0','1'].includes(enabled),id)
  const d=day(zone)
  campaigns[id]={campaign:id,timezone:zone,pool:scope==='global'?'global':'usa',active:enabled==='1'&&start<=d&&d<=end,start,end,zone:zone==='America/Los_Angeles'?'PT':zone}
 }
 const offers=[]
 for(const [id,code,off,min,rule,buyer,enabled] of parse(couponFile)){
   const camp=campaigns[id]
   check(camp&&/^[A-Z0-9_-]{2,32}$/.test(code)&&+off>0&&+min>=+off&&[min,off].every(n=>/^\d{1,7}(\.\d\d?)?$/.test(n))&&['gt','gte'].includes(rule)&&['new','returning','any'].includes(buyer)&&['0','1'].includes(enabled),code)
   if(camp.active&&enabled==='1')offers.push({...camp,code,off:+off,min:+min,rule,buyer,anchor:['offer',id,code,buyer,rule,min].join('-')})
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
 const languages=['en','en-US','en-CA','en-GB','uk-UA','ar-SA','fr-FR','es-ES','de-DE','it-IT','pl-PL','pt-BR','es-MX']
 const guideBase='https://aliexpresscodes.github.io/aliexpress-promo-code/'
 const guideLink=(locale,label)=>`<a href="${guideBase}${locale==='en'?'':locale+'/'}" hreflang="${locale}">${label}</a>`
 const tier=r=>`<bdi dir="ltr">$${r.off} off ${r.rule==='gt'?'over ':''}$${r.min}${r.rule==='gte'?'+':''}</bdi>`
 const icon='<svg aria-hidden="true" width="15" height="15"><use href="#copy-icon"/></svg>'
 const symbols='<svg style="display:none" aria-hidden="true"><symbol id="copy-icon" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="7" y="7" width="11" height="11" rx="2"/><path d="M13 5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2"/></symbol></svg>'
 const period=r=>date(r.start)+' – '+date(r.end)+' ('+r.zone+')'
 const code=r=>`<button type="button" class="copy" data-code="${r.code}" aria-label="Copy ${r.code}" dir="ltr"><code>${r.code}</code>${icon}</button>`
 const list=pool=>offers.filter(r=>r.pool===pool)
 const summary=pool=>[...new Set(list(pool).map(period))].join(' · ')
 const table=(rows,i)=>{
  const [,,,,,first,second,n,r]=groups[i]
  const multipleDates=new Set(rows.map(period)).size>1
  return `<table lang="${languages[i]}" dir="${i===5?'rtl':'ltr'}" aria-label="${regions[i].name} USD"><thead><tr><th scope="col">${first}</th><th scope="col">${second}</th></tr></thead><tbody>`+rows.map(o=>`<tr${i<2?' id="'+o.anchor+'"':''}><td><strong>${i<4?tier(o):`<bdi dir="ltr">−$${o.off} &nbsp;·&nbsp; ${o.rule==='gte'?'≥':'&gt;'} $${o.min}</bdi>`}</strong>${o.buyer==='any'?'':`<small>${o.buyer==='new'?`<span class="new">${n}</span>`:r}</small>`}${multipleDates?`<small>${period(o)}</small>`:''}</td><td>${code(o)}${i<2?` <a class="permalink" href="#${o.anchor}" aria-label="Link to ${o.code} terms">#</a>`:''}<div data-report="${o.campaign}:${o.code}:${o.buyer}"></div></td></tr>`).join('')+'</tbody></table>'
 }
 const link=(r,label=r.name)=>`<a href="#${r.id}">${label}</a>`
 const back='<a href="#countries">↑ Back to countries</a>'
 const section=(r,i)=>{
  const rows=list(r.pool),newRows=rows.filter(x=>x.buyer==='new'),rest=rows.filter(x=>x.buyer!=='new')
  const detail=i<2?'':`<p><strong>${groups[i][3]} · ${r.currency}</strong> &nbsp; Global offers in USD · Eligibility unconfirmed<br><span lang="${languages[i]}" dir="auto">${groups[i][9]}</span></p>`
  const data=!rows.length?'<p>No active codes listed for this region.</p>':`<p><strong>Coupon dates:</strong> ${summary(r.pool)}</p>`+(i===0?((newRows.length?'<h4 id="new-customers">New customer codes</h4>'+table(newRows,i):'')+(rest.length?'<h4>Global discounts by order value</h4>'+table(rest,i):'')):table(rows,i))
  const guides=languages[i]==='en-CA'
   ? guideLink('en-CA','Canada · English')+' · '+guideLink('fr-CA','Canada · Français')
   : guideLink(languages[i],r.name+' coupon guide')
  return `<section><h3 id="${r.id}">${i===0?'Global AliExpress promo codes':i===1?'USA exclusive codes':r.name+' · Global codes in USD'}</h3>${detail||`<p><strong>Currency:</strong> USD · ${groups[i][9]}</p>`}${data}<p class="back">${guides} · ${back}</p></section>`
 }
 const peak=pool=>list(pool).sort((a,b)=>b.off-a.off)[0]
 const month=now.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
 const {title,head}=metadata(config,month,offers,regions)
 const example=offers.find(row=>row.pool==='global'&&row.buyer==='any'&&row.rule==='gt')
 const worked=example?`<p><strong>Example for a returning customer.</strong> With a Global subtotal of $${example.min.toFixed(2)}, the $${example.off} discount for orders over $${example.min} does not apply. At $${(example.min+.01).toFixed(2)}, code <a href="#${regions[0].id}">${example.code}</a> would bring the eligible subtotal to $${(example.min+.01-example.off).toFixed(2)} before shipping and tax, if accepted.</p>`:''
 const nav=regions.map((r,i)=>link(r,`<img width="20" height="15" aria-hidden="true" alt="${i?r.name+' flag':'Globe'}" src="https://aliexpresscodes.github.io/aliexpress-promo-code/flags/${i?groups[i][4].toLowerCase():'global'}.svg"> ${r.name}`)).join(' · ')
 const lead=regions.slice(0,2).filter(r=>peak(r.pool)).map(r=>`<strong>${r.name}:</strong> ${tier(peak(r.pool))}`).join(' &nbsp;·&nbsp; ')
 function eligible(offers,pool,total,buyer){
  return offers.filter(r=>r.pool===pool&&(r.buyer==='any'||r.buyer===buyer)&&(r.rule==='gt'?total>r.min:total>=r.min)).sort((a,b)=>b.off-a.off)
 }
 const shop=config.shop.replaceAll('&','&amp;')
 check(/^https:\/\/a\.aliexpress\.com\/[\w-]+$/.test(shop),'shop URL')
 const calendar=month==='December 2026'?`<h2 id="calendar">AliExpress sale calendar · December 2026</h2>
 <p>Event dates may vary by shipping destination. Each coupon has a separate validity period.</p>
 <a href="https://www.aliexpress.com/ssr/300000486/PeaGx4ETiS?disableNav=YES&amp;pha_manifest=ssr&amp;_immersiveMode=true"><img class="calendar" loading="lazy" src="https://ae-pic-a1.aliexpress-media.com/kf/S7ce52690d1174709acf7093ce6b47f9b6.jpg_.webp" alt="View the December 2026 sale calendar on AliExpress"></a>`:''
 const sources=couponSources(config,offers,now)
 const highlights=regions.slice(0,2).map(r=>peak(r.pool)).filter(Boolean)
 const answers=highlights.map(row=>{
  const record=sources.feed.offers.find(x=>x.id===row.anchor)
  return `<p><a href="#${record.id}"><strong>${row.pool==='usa'?'USA':'Global'} · ${row.code}</strong></a> ${record.summary.slice(record.summary.indexOf(' gives ')+1)}</p>`
 }).join('')
 const html=`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${head}
<style>${css}</style><link rel="stylesheet" href="https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/coupon-reports.css"></head>
<body>${symbols}<main id="top">
<strong><a href="${config.base}">AliExpress Promo Codes</a></strong>
<h1>${title}</h1>
<p><strong>Last edited:</strong> <time datetime="${config.updated}">${date(config.updated)}</time></p>
<p>${lead||'There are no active offers in this guide today.'}</p>
<p>Compare the eligible subtotal in <strong>US dollars</strong>. Select a code to copy it. <strong><a rel="sponsored" href="${shop}">Visit AliExpress ↗</a></strong> to check your discount before paying.</p>
${regions.slice(0,2).filter(r=>list(r.pool).length).map(r=>`<strong>${r.name} dates:</strong> ${summary(r.pool)}`).join('<br>')}
<p style="margin-top:14px">Choose <a href="#${regions[1].id}">USA</a> for a US shipping address. The other country tables show <a href="#${regions[0].id}">Global codes</a> with local guidance. Check your address and item eligibility at checkout.</p>
<nav aria-label="Page sections"><a href="#finder">Find a coupon</a> · <a href="#discounts">Biggest discounts</a> · ${calendar?'<a href="#calendar">Sale calendar</a> · ':''}<a href="#how">How to use a code</a> · <a href="#faq">FAQ</a> · <a href="#sources">Sources &amp; data</a></nav>
<nav id="countries" aria-label="Countries"><strong>Your country:</strong> ${nav}</nav>
<h2 id="finder">Find the Best AliExpress Code for Your Order</h2>
<form hidden><div class="fields"><label>Shipping destination<select id="country">${regions.map(r=>`<option value="${r.id}">${r.name} · ${r.pool==='usa'?'USA only':'Global'} (USD)</option>`).join('')}</select></label>
<label>Eligible subtotal (USD)<input id="subtotal" type="number" inputmode="decimal" required min="0" step="0.01" placeholder="150.00"></label></div>
<label class="check"><input type="checkbox" id="first"> This is my first AliExpress order</label>
<button class="go">Find my code</button> <a id="table-link" href="#${regions[0].id}">View coupon table</a>
<output id="result" aria-live="polite"></output></form><noscript>Compare the amounts in the tables below. Select the code text to copy it manually.</noscript>
<h2>AliExpress Coupon Codes by Country</h2>
<p><strong>≥</strong> includes the amount shown. <strong>&gt;</strong> requires more than that amount. All minimums are in USD.</p>
${worked}
${regions.map(section).join('\n')}
<h2 id="discounts">Biggest discounts by offer group</h2>
<table><thead><tr><th>Offer group</th><th>Top discount</th></tr></thead><tbody>${regions.slice(0,2).map(r=>`<tr><td>${link(r)}</td><td>${peak(r.pool)?tier(peak(r.pool)):'No current offer'}</td></tr>`).join('')}</tbody></table>
${calendar}
<h2 id="how">How to use an AliExpress promo code</h2>
<ol><li>Sign in and set your shipping address on <a rel="sponsored" href="${shop}">AliExpress</a>.</li><li>Check the eligible subtotal after seller discounts, excluding shipping and tax.</li><li>Tap one code in the table, paste it in the promo code field and apply it.</li><li>Review the updated total before placing the order.</li></ol>
<h2 id="faq">AliExpress coupon FAQ</h2>
${answers?'<h3>Which codes give the largest listed discounts?</h3>'+answers:''}
<h3>Why did a discount disappear after I applied a store coupon?</h3>
<p>A store coupon can bring your eligible subtotal below the promo code minimum. Compare the final total with each discount applied separately. A larger advertised discount can leave you paying more if you add items just to qualify.</p>
<h3>Which date applies to my order?</h3>
<p>UTC means Coordinated Universal Time. PT means US Pacific Time. Check the time zone beside the table before ordering near midnight.</p>
<h3>Why was my code declined?</h3><p>Check the destination, account type, eligible items and dates. A campaign can reach its redemption limit early. Try a lower tier if the subtotal changed.</p>
<h3>Can I use the local currency amount in the calculator?</h3><p>No. All limits on this page are in USD. Check your cart in USD before comparing offers. Changing currency does not change the shipping destination.</p>
<h3>Can I use two promo codes together?</h3><p>Try one at a time. Check whether applying it changes a store discount or a coin offer.</p>
<h3>Are these codes guaranteed?</h3><p>No. The guide checks the published date ranges automatically. Only checkout confirms eligibility for your order.</p>
<h2 id="sources">Coupon sources and updates</h2>
<p>${sources.source}</p>
<p>Each country table uses the Global terms except the USA table. A single code may have different discounts for new and returning customers. The <strong>#</strong> links in the Global and USA tables point to individual terms.</p>
<p>Updated on publication and rebuilt twice daily. Check each end date before using a saved copy.</p>
<p><a href="${config.base}coupons.json">Coupon data (JSON)</a> · <a href="${config.base}coupons.md">Coupon list (Markdown)</a> · <a href="${config.base}llms.txt">Source directory</a></p>
<div class="coupon-tools" dir="ltr"><a href="https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/api/v1/coupons.json">API · JSON</a><a href="https://github.com/AliExpressCodes/Latest-Aliexpress-Promo-Codes/tree/main/service">MCP · Documentation</a></div><p class="back">${back}</p><footer>Independent coupon guide · <a href="#top">Back to top</a></footer></main>
<span id="feedback" role="status"></span>
<script>
const regions=${JSON.stringify(regions)},offers=${JSON.stringify(offers)};
${eligible.toString()}
${js}
form.hidden=false;
</script><script defer src="https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/coupon-reports.js" data-site="tables" data-repository="AliExpressCodes/Latest-Aliexpress-Promo-Codes" data-service=""></script></body></html>`
 return {html,offers,regions,eligible,sources}
}

function checkSources(result){
 const {html,offers,sources:{feed,markdown,directory}}=result
 const entries=feed.offers
 if(entries.length!==offers.length||entries.length!==feed.offer_count)throw Error('Coupon feed size mismatch')
 for(const name of ['coupons.json','coupons.md']){
  if(!html.includes(feed.source_url+name)||!directory.includes(feed.source_url+name))throw Error('Missing discovery link: '+name)
 }
 const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
 for(const [i,item] of entries.entries()){
  const row=offers[i]
  const localDay=new Intl.DateTimeFormat('sv-SE',{timeZone:item.time_zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(feed.generated_at))
  if(localDay<item.start_date_inclusive||localDay>item.end_date_inclusive)throw Error('Out of date: '+item.id)
  if(item.checkout_verified!==false||item.code!==row.code||item.market!==row.pool||item.customer!==row.buyer||item.discount!==row.off||item.subtotal_threshold!==row.min||item.subtotal_operator!==(row.rule==='gt'?'>':'>='))throw Error('Wrong terms: '+item.id)
  const htmlRow=html.split('<tr id="'+item.id+'">')[1]?.split('</tr>')[0]
  if(!htmlRow?.includes('data-code="'+item.code+'"')||!markdown.includes(item.source_url)||schema.mainEntity.itemListElement[i].url!==item.source_url)throw Error('Broken source link: '+item.id)
 }
}

function validate(result){
 checkSources(result)
 const {html,offers,regions,eligible}=result
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
 assert(ids.length===new Set(ids).size,'Duplicate ids')
 for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert(ids.includes(anchor),'Missing '+anchor)
 assert(regions[0].pool==='global','Default group')
 for(const region of regions){
  const part=html.split('id="'+region.id+'"')[1].split('</section>')[0]
  assert(part.includes('<a href="https://aliexpresscodes.github.io/aliexpress-promo-code/'),'Missing guide for '+region.name)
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
seoChecks(result.html,result.offers,config)
fs.mkdirSync('public',{recursive:true})
fs.writeFileSync('public/index.html',result.html)
fs.writeFileSync('public/coupons.json',JSON.stringify(result.sources.feed,null,2)+'\n')
fs.writeFileSync('public/coupons.md',result.sources.markdown)
fs.writeFileSync('public/llms.txt',result.sources.directory)
fs.copyFileSync('favicon.svg','public/favicon.svg')
fs.writeFileSync('public/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${config.base}</loc><lastmod>${config.updated}</lastmod></url></urlset>
`)
console.log('Checked links, code tables, script syntax and thresholds for',result.regions.length,'regions and',result.offers.length,'offers.')
