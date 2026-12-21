// The IndexNow key is a public ownership proof, also served at the host root.
const key = '76f65e935d57ad4ff7a65425ef907fd2'
const url = 'https://aliexpresscodes.github.io/Latest-Aliexpress-Promo-Codes/'
const host = new URL(url).hostname
const keyLocation = new URL('/' + key + '.txt', url).href

async function notify(previous, current, request = fetch, pause = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  if (!current.includes('<link rel="canonical" href="' + url + '">')) throw Error('Unexpected canonical URL')
  if (previous === current) return 'HTML unchanged. No IndexNow submission.'
  const proof = await request(keyLocation, {redirect:'error', signal:AbortSignal.timeout(15000)})
  if (!proof.ok || (await proof.text()).trim() !== key) throw Error('IndexNow key file unavailable or invalid')
  const body = JSON.stringify({host, key, keyLocation, urlList:[url]})
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await request('https://api.indexnow.org/indexnow', {
      method:'POST', redirect:'error', headers:{'Content-Type':'application/json; charset=utf-8'},
      body, signal:AbortSignal.timeout(20000)
    })
    if (response.status === 200) return 'IndexNow accepted the page (200).'
    if (response.status === 202) return 'IndexNow accepted the page pending key validation (202).'
    if (attempt === 2 || response.status < 500) throw Error('IndexNow HTTP ' + response.status)
    await pause(5000 * (attempt + 1))
  }
}

module.exports = {notify, url, keyLocation}
if (require.main === module) {
  const fs = require('node:fs')
  const current = fs.readFileSync('page.html','utf8')
  const previous = fs.readFileSync('previous.html','utf8')
  notify(previous,current).then(message => {
    console.log(message)
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, message+'\n')
  }).catch(error => { console.error(error.message); process.exitCode = 1 })
}
