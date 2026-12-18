const $ = id => document.getElementById(id);
let cart = JSON.parse(localStorage.getItem('essenza-cart') || '[]');
let currentUser = null;
const fmt = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function toast(msg) { const el=$('toast'); if(!el)return; el.textContent=msg; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2400); }
async function track(action, details={}) {
  try { await fetch('/api/events', { method:'POST', headers:{'Content-Type':'application/json'}, credentials:'same-origin', body:JSON.stringify({action,...details}) }); } catch {}
}
function injectAccountLink() {
  const tools=document.querySelector('.head-actions');
  if(!tools || $('accountLink')) return;
  const link=document.createElement('a'); link.id='accountLink'; link.className='account-link'; link.href='login.html'; link.textContent='ENTRAR';
  tools.insertBefore(link, tools.firstChild);
}
async function loadCurrentUser() {
  injectAccountLink();
  try {
    const response=await fetch('/api/auth/me',{credentials:'same-origin'});
    const data=await response.json(); currentUser=data.user || null;
  } catch { currentUser=null; }
  const link=$('accountLink');
  if(link && currentUser) {
    link.textContent=currentUser.username.toUpperCase();
    link.title=currentUser.role==='admin'?'Abrir painel administrativo':'Minha conta';
    link.href=currentUser.role==='admin'?'admin.html':'login.html';
    if(currentUser.role==='admin') link.classList.add('is-admin');
    const logout=document.createElement('button'); logout.className='logout-link'; logout.textContent='SAIR'; logout.type='button'; logout.onclick=async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});location.href='index.html'};
    link.after(logout);
  }
}
function saveCart() { localStorage.setItem('essenza-cart', JSON.stringify(cart)); renderCart(); }
function renderCart() {
  if($('bagCount')) $('bagCount').textContent=cart.reduce((a,x)=>a+x.qty,0);
  if($('cartItems')) $('cartItems').innerHTML=cart.length?cart.map(x=>{
    const p=ESSENZA_PRODUCTS.find(y=>y.id===x.id); if(!p)return '';
    return `<div class="cart-row"><div><b>${p.name}</b><small>${x.qty} × ${p.priceText||'Consultar'}</small><button data-remove="${p.id}">REMOVER</button></div><strong>${p.price==null?'Consultar':fmt(p.price*x.qty)}</strong></div>`;
  }).join(''):'<p>Sua sacola está vazia.</p>';
  if($('cartTotal')) $('cartTotal').textContent=fmt(cart.reduce((a,x)=>a+(Number(ESSENZA_PRODUCTS.find(y=>y.id===x.id)?.price)||0)*x.qty,0));
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{const item=cart.find(x=>x.id===b.dataset.remove);cart=cart.filter(x=>x.id!==b.dataset.remove);saveCart();track('cart_remove',{productId:b.dataset.remove,quantity:item?.qty||1});});
}
function addProduct(id) {
  const product=ESSENZA_PRODUCTS.find(p=>p.id===id); if(!product){toast('Produto não encontrado.');return;}
  const item=cart.find(p=>p.id===id); if(item)item.qty++;else cart.push({id,qty:1});
  saveCart(); track('cart_add',{productId:id,quantity:1}); toast('Perfume adicionado à sacola.');
}
window.ESSENZA_ADD_TO_CART=addProduct;
function openCart(){ $('cartDrawer')?.classList.add('open'); $('shade')?.classList.add('open'); }
function closeCart(){ $('cartDrawer')?.classList.remove('open'); $('shade')?.classList.remove('open'); }
$('bagToggle')?.addEventListener('click',openCart); $('closeCart')?.addEventListener('click',closeCart); $('shade')?.addEventListener('click',closeCart);
$('checkout')?.addEventListener('click',()=>{if(!cart.length){toast('Sua sacola está vazia.');return;}if(!currentUser){location.href='login.html?next=checkout';return;}location.href='checkout.html';});
$('mobileToggle')?.addEventListener('click',()=>$('nav')?.classList.toggle('open'));
$('searchToggle')?.addEventListener('click',()=>$('searchPanel')?.classList.toggle('open'));
$('closeSearch')?.addEventListener('click',()=>$('searchPanel')?.classList.remove('open'));
$('searchInput')?.addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase('pt-BR');const found=ESSENZA_PRODUCTS.filter(p=>(p.name+' '+p.brand+' '+p.line+' '+p.family).toLocaleLowerCase('pt-BR').includes(q)).slice(0,9);if($('searchResults'))$('searchResults').innerHTML=found.map(p=>`<a href="produto-${p.id}.html" target="_blank">${p.name} — ${p.brand||p.line}</a>`).join('')});
let sy=0; $('header')?.addEventListener('touchstart',e=>sy=e.touches[0].clientY,{passive:true}); $('header')?.addEventListener('touchend',e=>{if(sy<90&&e.changedTouches[0].clientY-sy>25)$('searchPanel')?.classList.add('open')},{passive:true});
const productPageMatch=location.pathname.match(/produto-([a-z0-9-]+)\.html$/); if(productPageMatch) track('product_view',{productId:productPageMatch[1]});
renderCart(); loadCurrentUser();
