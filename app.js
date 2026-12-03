const $ = s => document.querySelector(s);
const esc = s => String(s ?? '待补充').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = r => `¥${r.price.toLocaleString('en-US')}`;
const nav = r => `https://uri.amap.com/search?keyword=${encodeURIComponent(r.fullName+' '+r.address)}&city=北京&view=map&src=beijing-dinner-guide`;
let restaurants=[],active=null,map=null,markers=new Map(),positions=new Map(),lightItems=[],lightIndex=0,focusedBeforeDetail=null;
const detail=$('#detail'),lightbox=$('#lightbox');
async function start(){
 try { const response=await fetch('restaurants.json');if(!response.ok)throw Error('资料加载失败');restaurants=await response.json();render();initMap(); }
 catch(e){$('#map-status').innerHTML='<p>餐厅资料暂时未能加载，请刷新页面重试。</p>';console.error(e);}
}
function render(){
 $('#hero').src=restaurants.find(r=>r.id==='yan-garden').cover.src;
 $('#map-list').innerHTML=restaurants.map(r=>`<button class="list-item" data-select="${r.id}" aria-label="在地图上查看${esc(r.name)}" aria-pressed="false"><span class="num">${r.number}</span><img src="${r.cover.thumb}" alt="${esc(r.name+' '+r.cover.caption)}" loading="lazy"><div class="list-info"><h3>${esc(r.name)}</h3><p>${esc(r.area)} · ${esc(r.cuisine)}</p><strong>${money(r)} / 人</strong></div></button>`).join('');
 $('#cards').innerHTML=restaurants.map(r=>`<button class="restaurant-card" data-detail="${r.id}"><div class="card-photo"><img src="${r.cover.src}" alt="${esc(r.name+' '+r.cover.caption)}" loading="lazy"><span>${esc(r.cuisine)} · ${esc(r.area)}</span></div><div class="card-meta"><span>${r.number} / ${esc(r.englishName||'BEIJING')}</span><span>${money(r)} / 人</span></div><h3>${esc(r.name)}</h3><p>${esc(r.summary)}</p><div class="card-foot"><span>${r.id==='hanlin'?'鲜花与生日布置':r.id==='yan-garden'?'生日长寿面':'生日小蛋糕'}</span><span>阅读餐厅手记</span></div></button>`).join('');
 const rows=[['人均消费',r=>money(r)+' / 人','price'],['所在商圈',r=>r.area],['菜系',r=>r.cuisine],['用餐环境',r=>r.atmosphere],['拍照体验',r=>r.photoExperience],['交通便利程度',r=>r.transport],['主要优点',r=>r.pros],['主要缺点',r=>r.cons,'bad']];
 $('#comparison').innerHTML=`<thead><tr><th scope="col">五家备选</th>${restaurants.map(r=>`<th scope="col"><button data-detail="${r.id}"><img loading="lazy" src="${r.cover.thumb}" alt="${esc(r.name)}">${esc(r.name)}</button></th>`).join('')}</tr></thead><tbody>${rows.map(([title,get,cls])=>`<tr><th scope="row">${title}</th>${restaurants.map(r=>`<td class="${cls||''}">${esc(get(r))}</td>`).join('')}</tr>`).join('')}</tbody>`;
 document.addEventListener('click',e=>{const d=e.target.closest('[data-detail]');if(d)openDetail(d.dataset.detail);const s=e.target.closest('[data-select]');if(s)selectRestaurant(s.dataset.select,true);});
}
function selectRestaurant(id,fromList=false){
 active=id;const r=restaurants.find(x=>x.id===id);
 document.querySelectorAll('.list-item').forEach(el=>{el.classList.toggle('active',el.dataset.select===id);el.setAttribute('aria-pressed',el.dataset.select===id?'true':'false');});
 if(!fromList){const row=document.querySelector(`[data-select="${id}"]`);if(innerWidth<=600)$('#map-list').scrollTo({left:row.offsetLeft-$('#map-list').offsetLeft,behavior:'smooth'});else $('#map-list').scrollTo({top:row.offsetTop-$('#map-list').offsetTop,behavior:'smooth'});}
 markers.forEach((m,k)=>m.setContent(pinContent(restaurants.find(x=>x.id===k),k===id)));
 if(map&&positions.has(id))map.setZoomAndCenter(15,positions.get(id));
 const preview=$('#map-preview');preview.hidden=false;preview.innerHTML=`<button data-detail="${id}" aria-label="打开${esc(r.name)}完整详情"><img src="${r.cover.thumb}" alt="${esc(r.name)}"><div class="preview-text"><h3>${esc(r.name)}</h3><p>${esc(r.cuisine)} · ${money(r)} / 人</p><p>${esc(r.summary)}</p><p>点击阅读完整手记</p></div></button>`;
 if(!map)$('#map-status').innerHTML=`<p>已选择${esc(r.name)}。${esc(r.address)}<br>餐厅位置待高德地图启用后定位；完整详情内可打开高德查询。</p>`;
}
function closePreview(){$('#map-preview').hidden=true;}
$('#fit').onclick=()=>{closePreview();if(map&&markers.size)map.setFitView([...markers.values()],false,[80,90,120,70]);};
function openDetail(id){
 const r=restaurants.find(x=>x.id===id);focusedBeforeDetail=document.activeElement;closePreview();
 $('#detail-content').innerHTML=`<div class="detail-hero"><img src="${r.cover.src}" alt="${esc(r.name+' '+r.cover.caption)}"><div class="detail-heading"><p>${esc(r.englishName||'英文名称待补充')}</p><h2 id="detail-title">${esc(r.name)}</h2></div></div><div class="detail-body"><p class="detail-intro">${esc(r.summary)}</p><p class="source-note">${esc(r.fullName)} · ${esc(r.area)} · ${esc(r.cuisine)}</p><dl class="facts"><div><dt>人均消费 · 笔记参考</dt><dd>${money(r)} / 人</dd></div><div><dt>菜系</dt><dd>${esc(r.cuisine)}</dd></div><div><dt>营业时间</dt><dd>${esc(r.hours)}</dd></div><div class="wide"><dt>详细地址</dt><dd>北京市${esc(r.address)}</dd></div><div><dt>交通信息</dt><dd>${esc(r.transport)}</dd></div></dl><div class="detail-notes"><section class="note"><h3>心动之处</h3><p>${esc(r.pros)}</p></section><section class="note con"><h3>需要留意</h3><p>${esc(r.cons)}</p></section></div><section class="detail-section"><p class="eyebrow">THE ATMOSPHERE</p><h3>空间与用餐氛围</h3><p>${esc(r.atmosphere)}</p></section><section class="detail-section"><p class="eyebrow">A CLOSER LOOK</p><h3>在照片里，走近这一席。</h3><div class="gallery-tabs" role="tablist" aria-label="照片分类">${['环境','菜品','生日礼遇','菜单'].map((c,i)=>`<button role="tab" id="tab-${i}" aria-controls="gallery-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-category="${c}" class="${i===0?'active':''}">${c}</button>`).join('')}</div><div id="gallery-panel" role="tabpanel" aria-labelledby="tab-0"><div class="gallery-track"></div></div><div class="gallery-tools"><span>左右滑动浏览 · 点击照片放大</span><div><button id="gallery-prev" aria-label="向前浏览照片">‹</button><button id="gallery-next" aria-label="向后浏览照片">›</button></div></div></section><div class="detail-notes"><section class="note"><h3>推荐菜品</h3><p>${esc(r.recommendedDishes)}</p></section><section class="note"><h3>菜单</h3><p>${esc(r.menu)}。${r.id==='nishiki'?'原文提及 ¥1,000 套餐，套餐内容和现价需向餐厅确认。':'完整菜单及当日供应请向餐厅确认。'}</p></section></div><section class="detail-section review"><p class="eyebrow">MY PERSONAL NOTES</p><h3>我的个人评价</h3><p>${esc(r.personalReview)}</p><p class="source-note">据所提供的个人笔记整理，优缺点保留个人感受；无额外评分。</p></section><div class="detail-links"><a class="button" href="${esc(r.dianping)}" target="_blank" rel="noopener noreferrer">查看大众点评</a><a class="button secondary" href="${esc(nav(r))}" target="_blank" rel="noopener noreferrer">在高德查询与导航</a></div><p class="source-note">资料与照片均来自提供的餐厅文件夹。价格、营业时间与生日礼遇请以餐厅确认为准。</p></div>`;
 const tabs=[...document.querySelectorAll('[data-category]')];tabs.forEach((b,i)=>{b.onclick=()=>setGallery(r,b.dataset.category);b.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[n].focus();tabs[n].click();}}});
 setGallery(r,'环境');$('#gallery-prev').onclick=()=>$('.gallery-track').scrollBy({left:-320,behavior:'smooth'});$('#gallery-next').onclick=()=>$('.gallery-track').scrollBy({left:320,behavior:'smooth'});
 if(!detail.open)detail.showModal();detail.scrollTop=0;
}
function setGallery(r,category){
 const tabs=[...document.querySelectorAll('[data-category]')];tabs.forEach(b=>{const on=b.dataset.category===category;b.classList.toggle('active',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on)$('#gallery-panel').setAttribute('aria-labelledby',b.id);});
 const items=r.images.filter(im=>im.category===category);$('.gallery-track').innerHTML=items.length?items.map((im,i)=>`<button data-photo="${i}" aria-label="全屏查看${esc(im.caption)}"><img src="${im.src}" alt="${esc(r.name+' '+im.caption)}" loading="lazy" width="${im.width}" height="${im.height}"><small>${esc(im.caption)}</small></button>`).join(''):'<p class="source-note">'+category+'资料待补充。</p>';
 $('.gallery-track').scrollLeft=0;document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>{lightItems=items;lightIndex=Number(b.dataset.photo);showLight();lightbox.showModal();});
}
function showLight(){const im=lightItems[lightIndex];$('#light-image').src=im.src;$('#light-image').alt=im.caption;$('#light-caption').textContent=`${im.caption} · ${lightIndex+1} / ${lightItems.length}`;}
function stepLight(n){lightIndex=(lightIndex+n+lightItems.length)%lightItems.length;showLight();}
$('#close-detail').onclick=()=>detail.close();detail.addEventListener('close',()=>focusedBeforeDetail?.focus());$('#close-lightbox').onclick=()=>lightbox.close();$('.light-prev').onclick=()=>stepLight(-1);$('.light-next').onclick=()=>stepLight(1);
lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')stepLight(-1);if(e.key==='ArrowRight')stepLight(1);});
let touchStart=null;lightbox.addEventListener('touchstart',e=>touchStart=e.changedTouches[0].clientX,{passive:true});lightbox.addEventListener('touchend',e=>{const diff=e.changedTouches[0].clientX-touchStart;if(Math.abs(diff)>50)stepLight(diff<0?1:-1);},{passive:true});
for(const dlg of [detail,lightbox])dlg.addEventListener('click',e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close();}});
function pinContent(r,selected=false){return `<button class="pin ${selected?'selected':''}" aria-label="查看${esc(r.name)}"><b>${r.number}</b>${esc(r.name)}</button>`;}
function fallbackMap(message){$('#map').innerHTML='<iframe title="北京交互地图，餐厅标记待启用" src="https://www.openstreetmap.org/export/embed.html?bbox=116.348%2C39.875%2C116.503%2C39.968&layer=mapnik" loading="lazy" referrerpolicy="no-referrer"></iframe>';$('#map-status').innerHTML=`<p>${esc(message)}<br>可先浏览右侧餐厅，或在详情中打开高德查询。底图为 OpenStreetMap，未显示餐厅位置。</p>`;$('#fit').disabled=true;}
async function initMap(){
 const cfg=window.GUIDE_CONFIG||{};if(!cfg.amapKey){fallbackMap('餐厅地图待启用（尚未配置高德地图 Key）。');return;}
 if(cfg.amapSecurityJsCode)window._AMapSecurityConfig={securityJsCode:cfg.amapSecurityJsCode};
 try{await new Promise((resolve,reject)=>{const s=document.createElement('script');const timer=setTimeout(()=>reject(Error('高德地图加载超时')),18000);s.src=`https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(cfg.amapKey)}&plugin=AMap.Geocoder,AMap.Scale,AMap.ToolBar`;s.onload=()=>{clearTimeout(timer);resolve();};s.onerror=()=>{clearTimeout(timer);reject(Error('高德地图加载失败'));};document.head.append(s);});
 if(!window.AMap)throw Error('高德地图未就绪');map=new AMap.Map('map',{zoom:11,viewMode:'2D',mapStyle:'amap://styles/normal'});map.setCity('北京市');map.addControl(new AMap.Scale());map.addControl(new AMap.ToolBar({position:'RB'}));map.on('click',closePreview);
 const geo=new AMap.Geocoder({city:'北京'});let failed=[];
 for(const r of restaurants){
 const pos=r.coordinates||await new Promise(resolve=>geo.getLocation('北京市'+r.address,(status,res)=>{const g=res?.geocodes?.[0];resolve(status==='complete'&&g&&['门牌号','兴趣点'].includes(g.level)?g.location:null);}));
 if(!pos){failed.push(r.name);continue;}positions.set(r.id,pos);const marker=new AMap.Marker({position:pos,content:pinContent(r),anchor:'bottom-center',offset:new AMap.Pixel(0,0)});marker.on('click',()=>selectRestaurant(r.id));markers.set(r.id,marker);map.add(marker);
 }
 if(markers.size)map.setFitView([...markers.values()],false,[80,90,120,70]);$('#map-status').innerHTML=failed.length?`<p>${esc(failed.join('、'))}的精确位置待核实，暂不标注。其余标记按所提供地址定位。</p>`:'';
 }catch(e){if(map){map.destroy();map=null;}fallbackMap(e.message+'，可稍后重试。');}
}
start();
