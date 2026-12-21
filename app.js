const form=document.querySelector('form');
const region=document.querySelector('#country');
const result=document.querySelector('#result');
const jump=document.querySelector('#table-link');
const feedback=document.querySelector('#feedback');
const current=()=>regions.find(x=>x.id===region.value);
function resetResult(){
  jump.href='#'+current().id;
  result.replaceChildren();
}
form.addEventListener('input',resetResult);
region.addEventListener('change',resetResult);
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{
  const key=a.hash.slice(1);
  if(regions.some(x=>x.id===key)){region.value=key;resetResult()}
}));
function alignRegion(){
  const fragment=location.hash.slice(1);
  const key=document.getElementById(fragment)?.closest('section')?.querySelector('h3[id]')?.id||fragment;
  if(regions.some(x=>x.id===key)){region.value=key;resetResult()}
}
alignRegion();
window.addEventListener('hashchange',alignRegion);
form.addEventListener('submit',event=>{
  event.preventDefault();
  resetResult();
  const total=document.querySelector('#subtotal').valueAsNumber;
  const buyer=document.querySelector('#first').checked?'new':'returning';
  const dest=current();
  const list=eligible(offers,dest.pool,total,buyer);
  if(!list.length){result.textContent='No matching code for this subtotal and account type.';return}
  const best=list[0];
  const button=document.getElementById(dest.id).parentElement.querySelector('[data-code="'+best.code+'"]');
  result.append(dest.name+' · ',button.cloneNode(true),' Save $'+best.off+' — estimated subtotal $'+(total-best.off).toFixed(2)+' before tax and shipping.');
});
let timer;
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-code]');
  if(!button)return;
  const value=button.dataset.code;
  try{
    await navigator.clipboard.writeText(value);
    feedback.textContent='Copied '+value+' ✓';
    clearTimeout(timer);
    timer=setTimeout(()=>feedback.textContent='',1800);
  }catch{window.prompt('Copy this coupon code',value)}
});
