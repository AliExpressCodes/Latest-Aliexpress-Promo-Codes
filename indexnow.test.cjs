const assert = require('node:assert/strict')
const {notify,url,keyLocation} = require('./indexnow.cjs')
const html = '<link rel="canonical" href="' + url + '">'
const key = keyLocation.split('/').pop().slice(0,-4)
async function test(){
  const offline = async () => { throw Error('Unexpected network request') }
  assert.match(await notify(html,html,offline),/unchanged/)
  await assert.rejects(notify(html,'bad page',offline),/canonical/)
  await assert.rejects(notify(html,html+'updated',async()=>({ok:true,text:async()=>'wrong'})),/invalid/)
  for (const status of [200,202,403,429,503]) {
    let posts = 0
    const request = async (endpoint,options) => {
      if (endpoint === keyLocation) return {ok:true,text:async()=>key+'\n'}
      assert.equal(endpoint,'https://api.indexnow.org/indexnow')
      assert.equal(options.method,'POST')
      const payload = JSON.parse(options.body)
      assert.deepEqual(payload,{key,keyLocation,host:'aliexpresscodes.github.io',urlList:[url]})
      posts++
      return {status}
    }
    const result = notify(html+'old coupon',html,request,async()=>{})
    if(status>=400) await assert.rejects(result,new RegExp(String(status)))
    else assert.match(await result,new RegExp(String(status)))
    assert.equal(posts,status===503?3:1)
  }
  console.log('IndexNow tests passed without sending any requests.')
}
test().catch(error=>{console.error(error);process.exitCode=1})
