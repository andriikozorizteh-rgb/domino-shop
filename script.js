const pics={blue:'images/small_blue_front.webp',pink:'images/small_pink_front.webp',green:'images/small_green_front.webp'};
const names={blue:'Синій квітковий',pink:'Рожевий квітковий',green:'Зелений квітковий'};
let color='blue',cart=[];
const $=id=>document.getElementById(id);
function updateColor(){ $('smallPhoto').src=pics[color];$('colorText').textContent=names[color];document.querySelectorAll('[data-color]').forEach(b=>b.classList.toggle('active',b.dataset.color===color));}
document.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{color=b.dataset.color;updateColor();}));
function renderCart(){
  $('count').textContent=cart.reduce((s,x)=>s+x.qty,0);
  $('items').innerHTML=cart.length?cart.map((x,i)=>`<div class="cart-line"><div><b>${x.name}</b><br><span>${x.color}</span><div class="qty-controls"><button type="button" data-minus="${i}">−</button><span>${x.qty} шт.</span><button type="button" data-plus="${i}">+</button></div></div><div><b>${x.price*x.qty} грн</b><br><button type="button" data-remove="${i}">Видалити</button></div></div>`).join(''):'Кошик порожній';
  $('total').textContent=cart.reduce((s,x)=>s+x.price*x.qty,0);
  $('checkout').disabled=!cart.length;
  $('items').querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>changeQty(+b.dataset.minus,-1));
  $('items').querySelectorAll('[data-plus]').forEach(b=>b.onclick=()=>changeQty(+b.dataset.plus,1));
  $('items').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);renderCart();});
}
function changeQty(i,d){cart[i].qty+=d;if(cart[i].qty<=0)cart.splice(i,1);renderCart();}
document.querySelectorAll('.add').forEach(b=>b.addEventListener('click',()=>{
 const c=b.dataset.name.startsWith('Малий')?names[color]:'Бежевий';
 const item=cart.find(x=>x.name===b.dataset.name&&x.color===c);
 if(item)item.qty++;else cart.push({name:b.dataset.name,price:+b.dataset.price,color:c,qty:1});
 renderCart();cartPanel(true);
}));
function cartPanel(open){$('cart').classList.toggle('open',open);$('shade').classList.toggle('show',open);}
$('openCart').onclick=()=>cartPanel(true);$('closeCart').onclick=()=>cartPanel(false);$('shade').onclick=()=>cartPanel(false);
$('checkout').onclick=()=>{
 if(!cart.length)return;
 $('checkoutSummary').innerHTML=cart.map(x=>`${x.name} (${x.color}) — ${x.qty} × ${x.price} грн`).join('<br>')+`<hr><b>Разом: ${cart.reduce((s,x)=>s+x.qty*x.price,0)} грн</b>`;
 $('checkoutShade').classList.add('show');cartPanel(false);$('orderResult').hidden=true;$('orderForm').hidden=false;
};
$('closeCheckout').onclick=()=>$('checkoutShade').classList.remove('show');
$('checkoutShade').addEventListener('click',e=>{if(e.target===$('checkoutShade'))$('checkoutShade').classList.remove('show');});
$('orderForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!cart.length)return;
 const f=new FormData(e.currentTarget);
 const order={
  surname:f.get('surname').trim(),firstName:f.get('firstName').trim(),phone:f.get('phone').trim(),
  city:f.get('city').trim(),branch:f.get('branch').trim(),comment:f.get('comment').trim(),
  noCall:f.get('noCall')==='on',items:cart.map(x=>({...x})),
  total:cart.reduce((s,x)=>s+x.qty*x.price,0),createdAt:new Date().toISOString()
 };
 const message=[
  'НОВЕ ЗАМОВЛЕННЯ — DOMINO SHOP','',
  `ПІБ: ${order.surname} ${order.firstName}`,`Телефон: ${order.phone}`,
  `Доставка: Нова пошта, ${order.city}, ${order.branch}`,
  `Не телефонувати: ${order.noCall?'ТАК':'НІ'}`,
  order.comment?`Коментар: ${order.comment}`:'',
  'Товари:',...order.items.map(x=>`• ${x.name}, ${x.color}, ${x.qty} шт. × ${x.price} грн`),
  `Разом: ${order.total} грн`
 ].filter(Boolean).join('\n');
 // Integration point: set ORDER_ENDPOINT in this file when the shop's order API/CRM endpoint is ready.
 const ORDER_ENDPOINT='https://domino-shop.onrender.com/api/orders';
 if(ORDER_ENDPOINT){
   try{
    const r=await fetch(ORDER_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(order)});
    if(!r.ok)throw new Error('Не вдалося відправити замовлення');
   }catch(err){$('orderResult').hidden=false;$('orderResult').textContent='Не вдалося передати замовлення до магазину. Спробуйте ще раз або зв’яжіться з менеджером.';return;}
   $('orderResult').hidden=false;$('orderResult').textContent='Дякуємо! Замовлення успішно передано.';
  }else{
   try{await navigator.clipboard.writeText(message);}catch(_){}
   $('orderResult').hidden=false;
   $('orderResult').innerHTML='Форма та перевірка замовлення працюють. Але сайт ще не підключений до CRM або пошти, тому замовлення поки не надсилається магазину. Текст замовлення скопійовано (якщо браузер дозволив). Наступний крок — підключити канал приймання замовлень.';
   const blob=new Blob([message],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='DOMINO-shop-order.txt';a.click();URL.revokeObjectURL(a.href);
  }
  $('orderForm').hidden=true;cart=[];
  renderCart();
});
document.querySelectorAll('.zoomable').forEach(img=>img.addEventListener('click',()=>{$('viewerImage').src=img.src;$('imageViewer').classList.add('show');}));
$('closeViewer').onclick=()=>$('imageViewer').classList.remove('show');
$('imageViewer').onclick=e=>{if(e.target===$('imageViewer'))$('imageViewer').classList.remove('show');};
renderCart();
