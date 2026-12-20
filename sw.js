/* Service worker: chạy offline. Chiến lược "mạng trước, cache sau": luôn lấy bản mới khi có mạng,
   mất mạng thì dùng bản đã lưu. Chỉ xử lý yêu cầu GET cùng tên miền (Firebase, Google Fonts, API không bị đụng tới). */
var V='tilo-v1',MAXDICT=160;
/* Cài đặt: tải sẵn trang chính + các tệp script/css/ảnh nó gọi, để lần mở sau dù mất mạng vẫn chạy được */
self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function(c){
    return fetch('./index.html',{cache:'reload'}).then(function(r){
      if(!r.ok)return;var cp=r.clone();c.put('./index.html',cp);
      return r.text().then(function(t){
        var urls={};t.replace(/(?:src|href)=["']([^"':]+?\.(?:js|css|png|jpg|jpeg|webp|svg|webmanifest)(?:\?[^"']*)?)["']/g,function(_,u){if(u.charAt(0)!=='#'&&u.indexOf('//')!==0&&u.indexOf('data:')!==0)urls[u]=1});
        delete urls['data-pro.js'];
        return Promise.all(Object.keys(urls).map(function(u){return c.add(u).catch(function(){})}));
      });
    }).catch(function(){});
  }));
});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
function trim(c,prefix,max){return c.keys().then(function(ks){var m=ks.filter(function(r){return r.url.indexOf(prefix)>-1});if(m.length<=max)return;return Promise.all(m.slice(0,m.length-max).map(function(r){return c.delete(r)}))})}
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;
  e.respondWith(fetch(r).then(function(res){
    if(res&&res.status===200&&res.type==='basic'){var cp=res.clone();caches.open(V).then(function(c){c.put(r,cp).then(function(){if(u.pathname.indexOf('/dict/')>-1)trim(c,'/dict/',MAXDICT)})}).catch(function(){})}
    return res;
  }).catch(function(){
    return caches.match(r,{ignoreSearch:false}).then(function(m){return m||caches.match(r,{ignoreSearch:true}).then(function(m2){return m2||(r.mode==='navigate'?caches.match('./index.html').then(function(h){return h||caches.match('./')}):Response.error())})});
  }));
});
