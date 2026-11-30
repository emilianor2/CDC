function createUUID() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();

  // LAN previews use HTTP, where only getRandomValues is available.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

let db={cafes:[],clients:[],events:[],campaigns:[],ownerRequests:[]};
let enrollmentDraft={name:'',email:'',consent:false};let cafe='central',view='dashboard',role='owner',query='',selected='CC-1041';const params=new URLSearchParams(location.search);const portal=params.has('join')?'client':params.get('panel')==='owner'?'owner':'superadmin';let ownerCommerce=params.get('local')||'central';let customerCommerce=params.has('join')?params.get('join'):null;let customerSessions={};if(params.has('join')){cafe=customerCommerce;view='registro';role='client';if(db.clients.some(c=>c.cafe===cafe&&c.id===customerSessions[cafe]))view='tarjeta'}else if(portal==='owner'){cafe=ownerCommerce;view='dashboard';role='owner'}else{view='adminOverview';role='admin'}
function isCustomer(){return portal==='client'}
function ownedCard(){return db.clients.find(c=>c.cafe===cafe&&c.id===customerSessions[cafe])}

const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));function save(){}function toast(t){$('#toast').innerHTML='<div class="toast" role="status">'+esc(t)+'</div>';setTimeout(()=>$('#toast').innerHTML='',3400)}function current(){return db.cafes.find(c=>c.id===cafe)}
const SECTORS={cafe:{label:'Cafetería',icon:'☕',reward:'Un café gratis'},barberia:{label:'Barbería',icon:'✂',reward:'Un corte gratis'},heladeria:{label:'Heladería',icon:'🍦',reward:'Un helado gratis'},sangucheria:{label:'Sanguchería',icon:'🥪',reward:'Un sánguche gratis'},sushi:{label:'Sushi',icon:'🍣',reward:'Un roll de sushi gratis'},cerveceria:{label:'Cervecería',icon:'🍺',reward:'Una pinta gratis'},bar:{label:'Bar',icon:'✦',reward:'Un beneficio de la casa'},otro:{label:'Otro rubro',icon:'✦',reward:'Una recompensa especial'}};function program(c=current()){let base=SECTORS[c?.sector||'cafe']||SECTORS.otro;let total=Number.isInteger(c?.totalStamps)&&c.totalStamps>0?c.totalStamps:9;let milestones=Array.isArray(c?.milestones)&&c.milestones.length?c.milestones:[{id:'legacy-final',at:total,label:c?.reward||base.reward}];return {...base,total,milestones:[...milestones].sort((a,b)=>a.at-b.at),reward:milestones.map(r=>r.label).join(' · ')}}function sectorOptions(value='otro'){return Object.entries(SECTORS).map(([id,p])=>'<option value="'+id+'" '+(value===id?'selected':'')+'>'+esc(p.label)+'</option>').join('')}
function switchCommerce(id){if(portal!=='superadmin'||!db.cafes.some(c=>c.id===id))return;cafe=id;selected=clients()[0]?.id;render()}
function clients(){return db.clients.filter(c=>c.cafe===cafe)}function getClient(){if(isCustomer())return ownedCard();return clients().find(c=>c.id===selected)||clients()[0]}function go(v){let allowed=portal==='client'?['registro','tarjeta']:portal==='owner'?['dashboard','clientes','tarjeta','qr','registro','notificaciones','actividad','equipo']:['adminOverview','adminOwners','superadmin','adminCardDesign','adminPosterDesign'];if(!allowed.includes(v))return;view=v;query='';render();if(portal==='owner'&&v==='qr')refreshOwnerPoster()}function event(text){db.events.unshift({cafe,text,time:new Date().toISOString()});save()}function nav(){let items=portal==='superadmin'?[['adminOverview','◫','Resumen global'],['superadmin','◇','Comercios'],['adminOwners','♧','Solicitudes de dueños'],['adminCardDesign','▤','Diseño de tarjetas'],['adminPosterDesign','▦','Diseño de carteles']]:[['dashboard','◫','Resumen'],['clientes','♧','Clientes'],['tarjeta','▤','Programa de fidelidad'],['qr','▦','Inscripción y QR'],['notificaciones','✉','Mensajes'],['actividad','◷','Actividad'],['equipo','⚙','Equipo y permisos']];return items.map(([v,i,t])=>'<button onclick="go(\''+v+'\')" class="'+(view===v?'active':'')+'"><i>'+i+'</i>'+t+'</button>').join('')}
function card(c,tenant=current(),override){let n=c?.stamps||0,p=c?cardProgram(c):program(tenant),d=cardDesign(tenant,override);return '<div class="card" data-shape="'+d.shape+'" style="--card-bg:'+d.background+';--card-text:'+d.text+';--card-accent:'+d.accent+';--card-accent-ink:'+cardInk(d.accent)+';--card-border:'+cardBorder(d.text)+'"><div class="card-brand"><div><small>'+esc(d.tagline)+'</small><h3>'+esc(d.title||tenant.name)+'</h3></div><span style="font-size:29px">'+esc(cardIcon(tenant,d))+'</span></div><div class="stamps">'+Array.from({length:p.total},(_,i)=>{let rewards=p.milestones.filter(r=>r.at===i+1);return '<div class="stamp '+(i<n?'filled ':'')+(rewards.length?'gift':'')+'" title="'+esc(rewards.map(r=>r.label).join(' · ')||'Sello '+(i+1))+'"><span>'+(i<n?'✓':i+1)+'</span>'+(rewards.length?'<small class="slot-gift" aria-label="Sello con premio">♔</small>':'')+'</div>'}).join('')+'</div><div class="card-milestones">'+p.milestones.map(r=>'<p>♔ Sello '+r.at+' · '+esc(r.label)+(c?.claimedRewardIds?.includes(r.id)?' · Canjeado':n>=r.at?' · Disponible':'')+'</p>').join('')+'</div><div class="cardfoot"><span>'+esc(c?.name||'Tu próxima recompensa, más cerca')+'</span><span><strong>'+n+'/'+p.total+'</strong><br><small>Sellos en tu tarjeta</small></span></div></div>'}
function deleteClientButton(client) {
  if (portal !== 'owner' || role !== 'owner' || account.readOnly) return '';
  return '<button type="button" class="danger mini" onclick="confirmDeleteClient(\''+client.id+'\')">Eliminar cliente</button>';
}
function rows(list){return list.map(c=>{let p=cardProgram(c),available=availableRewards(c);return '<tr><td><div class="person"><div class="avatar">'+esc(c.name.split(' ').map(n=>n[0]).slice(0,2).join(''))+'</div><div><b>'+esc(c.name)+'</b><small>'+esc(c.email)+'</small></div></div></td><td><div class="progress"><div class="bar"><b style="width:'+Math.min(100,c.stamps/p.total*100)+'%"></b></div>'+c.stamps+'/'+p.total+'</div></td><td class="hide-mobile">'+(available.length?'<span class="reward">'+available.length+' premio'+(available.length===1?'':'s')+'</span>':'<span class="badge">'+(c.stamps>=p.total?'Completa':'En camino')+'</span>')+'</td><td><button class="secondary mini" onclick="openClient(\''+c.id+'\')">Ver ficha</button>'+deleteClientButton(c)+'</td></tr>'}).join('')}
function table(list){return '<div style="overflow:auto"><table><thead><tr><th>Cliente</th><th>Sellos</th><th class="hide-mobile">Estado</th><th></th></tr></thead><tbody>'+rows(list)+'</tbody></table></div>'}
function head(title,desc,action=''){return '<div class="heading"><div><h1>'+title+'</h1><p class="muted" style="margin:0">'+desc+'</p></div>'+action+'</div>'}
function dashboard(){let cs=clients(),ev=db.events.filter(e=>e.cafe===cafe);return head('Cada visita cuenta.','Un vistazo a las personas que siempre vuelven.','<button onclick="openRegister()">＋ Nuevo cliente</button>')+'<div class="stats">'+[['Clientes en el club',cs.length,'Personas que eligen volver','♧'],['Visitas registradas',cs.reduce((s,c)=>s+ensureCard(c).visitTotal,0),'Visitas acumuladas en la demo','✦'],['Premios disponibles',cs.reduce((s,c)=>s+availableRewards(c).length,0),'Una buena razón para regresar','♔'],['Recompensas canjeadas',cs.reduce((s,c)=>s+c.rewards,0),'Momentos que compartimos','↗']].map(([t,n,d,i])=>'<div class="stat"><span class="icon">'+i+'</span><small>'+t+'</small><strong>'+n+'</strong><small>'+d+'</small></div>').join('')+'</div><div class="grid"><div><div class="panel"><div class="panelhead"><h2>Tu comunidad</h2><button class="link" onclick="go(\'clientes\')">Ver todos</button></div>'+table(cs.slice(0,5))+'</div><div class="panel"><div class="panelhead"><h2>Últimos movimientos</h2><span class="badge">Este local</span></div>'+(ev.length?ev.slice(0,4).map(e=>'<div class="activity"><span class="dot"></span><div><b>'+esc(e.text)+'</b><small>'+new Date(e.time).toLocaleString('es-AR')+'</small></div></div>').join(''):'<p class="muted">La próxima visita comienza acá. Agregá un sello para ver la actividad.</p>')+'</div></div><div><div class="panel"><div class="panelhead"><h2>Una tarjeta, muchas visitas</h2><span class="chip">VISTA PREVIA</span></div>'+card(getClient())+'<p class="hint">✦ '+esc(programSummary())+'.<br>Una recompensa simple para una buena costumbre.</p><button class="secondary full" style="margin-top:18px" onclick="go(\'tarjeta\')">Ver experiencia del cliente</button></div><div class="hero-note"><b>Tu comercio, siempre cerca.</b><p style="margin:8px 0 14px;font-size:12px">Invitá a tus clientes a sumarse al club con el cartel de tu comercio.</p><button class="link" onclick="go(\'qr\')">Preparar cartel QR</button></div></div></div>'}
function clientPage(){let list=clients().filter(c=>(c.name+' '+c.email+' '+c.id).toLowerCase().includes(query.toLowerCase()));return head('Tu comunidad.','Los clientes de '+esc(current().name)+', en un solo lugar.','<button onclick="openRegister()">＋ Nuevo cliente</button>')+'<div class="panel"><div class="panelhead"><h2>'+clients().length+' clientes</h2><input class="search" aria-label="Buscar cliente" placeholder="Buscar nombre, email o código…" value="'+esc(query)+'" oninput="query=this.value;updateTable()"></div><div id="table">'+table(list)+'</div></div><div class="notice">Privacidad en la demo: cada comercio muestra su propio listado. El cambio de roles es una simulación; no reemplaza autenticación ni autorización real.</div>'}
function updateTable(){$('#table').innerHTML=table(clients().filter(c=>(c.name+' '+c.email+' '+c.id).toLowerCase().includes(query.toLowerCase())))}
function walletPage(){if(isCustomer())return customerCardPage();return head('Tu club, siempre a mano.','Así se verá la tarjeta de fidelización de tus clientes.')+'<div class="split"><div class="panel"><h2>Experiencia del cliente</h2><p><span class="badge">'+esc(program().label)+'</span></p><p>'+esc(programSummary())+'</p><p class="muted">Esta vista previa muestra el programa para tarjetas nuevas.</p><button class="secondary" style="margin-bottom:22px" onclick="editProgram()">Configurar programa</button>'+(!account.readOnly?'<p><button type="button" class="secondary" onclick="editCommerceContacts()">Configurar WhatsApp e Instagram</button></p>':'')+'<p class="muted">Para operar una tarjeta existente, abrí su ficha en Clientes.</p><a class="button-link" href="'+esc(joinURL())+'" target="_blank" rel="noopener">Probar inscripción del local</a></div><div class="mobile"><p class="center overline">MI CLUB DE FANS</p>'+card(null)+'<p class="center" style="margin-top:24px">'+esc(programSummary())+'</p><p class="muted center" style="font-size:11px;margin-top:20px">Tu nombre aparecerá en la tarjeta al registrarte.</p><p class="center"><span class="chip">TARJETA DEMO</span></p></div></div>'}
function joinURL(){return customerURL(cafe)}
function poster(){return head('Un escaneo. Más fans.','Tu cartel de inscripción, listo para mostrar en el mostrador.','<button class="no-print" onclick="window.print()">Imprimir cartel</button>')+'<div class="split">'+posterSheet(current())+'<div class="panel print-hide"><h2>La puerta de entrada a tu club</h2><p class="muted">El QR abre el registro de este comercio. Después de registrarse, el cliente verá su tarjeta personal.</p><label>Enlace de inscripción</label><input readonly value="'+esc(joinURL())+'"><button class="secondary full" style="margin-top:15px" onclick="copyURL()">Copiar enlace</button><a class="button-link full" style="margin-top:12px" href="'+esc(joinURL())+'" target="_blank" rel="noopener">Probar como cliente</a><div class="notice" style="margin-top:22px">Este QR abre la inscripción del local en cualquier teléfono. Las tarjetas y los sellos se guardan en el servidor y se comparten entre dispositivos.</div></div></div>'}
function registerPage(){return head('Bienvenido a '+esc(current().name)+'.','Sumate a su club y empezá a sumar sellos.')+'<div class="stack customer-enrollment"><div class="panel"><p class="overline">'+esc(current().name)+'</p><h1>Tu lugar de siempre.<br>Más razones para volver.</h1><p class="muted">Cada visita suma un sello. Tu tarjeta tiene '+program().total+' sellos y '+program().milestones.length+' premio'+(program().milestones.length===1?'':'s')+' para desbloquear.</p>'+enrollmentForm()+(isCustomer()?cardRecoveryForm():'')+'</div><section aria-label="Vista previa de la tarjeta">'+card(null)+'</section></div>'}
function enrollmentForm() {
  return '<form onsubmit="register(event)"><div class="stack"><div><label for="name">Tu nombre</label><input id="name" name="name" value="'+esc(enrollmentDraft.name)+'" oninput="enrollmentDraft.name=this.value" required maxlength="80" autocomplete="name" placeholder="¿Cómo te llamás?"></div><div><label for="email">Tu email</label><input id="email" name="email" value="'+esc(enrollmentDraft.email)+'" oninput="enrollmentDraft.email=this.value" required type="email" maxlength="160" autocomplete="email" placeholder="vos@ejemplo.com"></div><label class="row"><input name="consent" type="checkbox" '+(enrollmentDraft.consent?'checked':'')+' onchange="enrollmentDraft.consent=this.checked" style="width:auto"> Quiero recibir novedades y recordatorios de este local.</label><p class="muted" style="font-size:11px">Guardaremos tu nombre y email para administrar tu tarjeta en este local. Las novedades son opcionales. Podés activar los avisos del teléfono desde tu tarjeta.</p><button class="full" '+(!current().active?'disabled':'')+'>Crear mi tarjeta de '+esc(current().name)+'</button></div></form>';
}

function cardRecoveryForm() {
  return '<details class="hint"><summary>Recuperar mi tarjeta</summary>'
    + '<p>Pedile al comercio un código de recuperación.</p>'
    + '<form class="stack" onsubmit="recoverCard(event)">'
    + '<label for="recovery-name">Tu nombre</label><input id="recovery-name" name="name" required maxlength="80" autocomplete="name">'
    + '<label for="recovery-email">Tu correo</label><input id="recovery-email" name="email" type="email" required maxlength="160" autocomplete="email">'
    + '<label for="recovery-code">Código del comercio</label><input id="recovery-code" name="code" required maxlength="6" pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code">'
    + '<button type="submit" class="secondary">Recuperar tarjeta</button><p role="alert"></p></form></details>';
}

function campaigns() {
  if (role !== 'owner' || isCustomer()) {
    return head('Notificaciones.', 'Solo el dueño del local puede administrar sus mensajes.');
  }
  const commerce = current();
  const customers = clients();
  const pushEnabled = account.pushEnabled;
  const canReceive = customer => pushEnabled ? customer.pushReady : customer.consent;
  const eligible = customers.filter(canReceive);
  const options = customers.map(customer => {
    const available = canReceive(customer);
    const reason = customer.consent ? 'Falta activar avisos en el teléfono' : 'Sin consentimiento para notificaciones';
    return `<label class="recipient-option ${available ? '' : 'recipient-disabled'}">
      <input type="checkbox" name="recipients" value="${esc(customer.id)}" ${available ? '' : 'disabled'} onchange="updateRecipientCount()">
      <span><b>${esc(customer.name)}</b><small>${esc(customer.email)}</small>${available ? '' : '<small>'+reason+'</small>'}</span>
    </label>`;
  }).join('') || '<p class="empty">Todavía no hay clientes en este local.</p>';
  const history = db.campaigns.filter(campaign => campaign.cafe === cafe).map(campaign => `<div class="hint">
    <span class="chip">${campaignStatus(campaign)} · ${campaign.count} destinatario${campaign.count === 1 ? '' : 's'}</span>
    <p class="campaign-message">${esc(campaign.message)}</p>
    ${Array.isArray(campaign.recipients) ? '<p class="campaign-recipients"><b>Para:</b> '+campaign.recipients.map(recipient => esc(recipient.name)).join(', ')+'</p>' : ''}
    <small>${new Date(campaign.time).toLocaleString('es-AR')}</small>
  </div>`).join('') || '<p class="empty">Tus mensajes aparecerán acá.</p>';

  return head('Notificaciones.', 'Escribí tu mensaje y elegí a quién enviárselo.')+`<div class="split">
    <div class="panel">
      <h2>Nueva notificación</h2>
      <form class="stack" onsubmit="sendCampaign(event)">
        <fieldset class="recipient-fieldset">
          <legend>Destinatarios</legend>
          <div class="row recipient-actions">
            <button type="button" class="secondary mini" ${eligible.length ? '' : 'disabled'} onclick="selectRecipients(true)">Seleccionar todos</button>
            <button type="button" class="secondary mini" onclick="selectRecipients(false)">Limpiar selección</button>
            <span id="recipient-count" class="muted" role="status" aria-live="polite">0 seleccionados</span>
          </div>
          <div class="recipient-list">${options}</div>
        </fieldset>
        <div>
          <label for="message">Tu mensaje</label>
          <textarea id="message" name="message" maxlength="500" required oninput="updateCampaignPreview(this.value)"></textarea>
          <small>Hasta 500 caracteres.</small>
        </div>
        <div class="hint"><small>Vista previa del aviso</small><p><strong>${esc(commerce.name)}</strong></p>
          <p id="campaign-preview" class="campaign-message">Tu mensaje aparecerá acá.</p>
        </div>
        <button ${eligible.length && commerce.active && !account.readOnly ? '' : 'disabled'}>${pushEnabled ? 'Enviar notificación' : 'Guardar envío simulado'}</button>
      </form>
      ${pushEnabled ? '' : '<div class="notice">El envío está en modo simulación.</div>'}
    </div>
    <div class="panel"><h2>Historial de mensajes</h2>${history}</div>
  </div>`;
}
function updateCampaignPreview(message) {
  document.getElementById('campaign-preview').textContent = message.trim() || 'Tu mensaje aparecerá acá.';
}
function team(){return head('Un equipo, cada rol en su lugar.','Permisos previstos para la versión con autenticación real.')+'<div class="panel"><table><thead><tr><th>Rol</th><th>Clientes</th><th>Sellos y canjes</th><th>Campañas</th><th>Administrar locales</th></tr></thead><tbody><tr><td>Dueño</td><td>Solo su local</td><td>Sí</td><td>Sí</td><td>No</td></tr><tr><td>Personal del local</td><td>Nombre y código</td><td>Sí</td><td>No</td><td>No</td></tr><tr><td>Cliente</td><td>Solo su tarjeta</td><td>No</td><td>No</td><td>No</td></tr><tr><td>Superadmin</td><td>Todos los emprendimientos</td><td>No</td><td>No</td><td>Sí</td></tr></tbody></table></div><div class="notice">Este prototipo no implementa cuentas ni seguridad de acceso. El selector superior permite explorar roles. Para operar con datos reales se necesita un backend con sesiones, permisos por comercio y auditoría.</div>'}
function admin(){return head('Todos los emprendimientos.','Creá comercios, consultá sus programas y abrí cada panel por separado.','<button onclick="newCafe()">＋ Agregar comercio</button>')+adminBusinesses()}

function customerWallet() {
  const cards = account.wallet || [];
  return '<section class="hint"><h3>Mi billetera</h3><div class="row">'
    + cards.map(entry => entry.commerce === cafe
      ? '<span class="badge" aria-current="page">'+esc(entry.commerceName)+'</span>'
      : '<a class="button-link secondary mini" href="?join='+encodeURIComponent(entry.commerce)+'">'+esc(entry.commerceName)+'</a>').join('')
    + '</div></section>';
}

function customerContactButtons() {
  const contacts = current().contacts;
  if (!contacts) return '';
  const links = [];
  if (contacts.whatsapp) links.push('<a class="button-link" href="https://wa.me/'+encodeURIComponent(contacts.whatsapp)+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>');
  if (contacts.instagram) links.push('<a class="button-link secondary" href="https://www.instagram.com/'+encodeURIComponent(contacts.instagram)+'/" target="_blank" rel="noopener noreferrer">Instagram</a>');
  return links.length ? '<nav class="row customer-contact" aria-label="Contactá al comercio">'+links.join('')+'</nav>' : '';
}

function customerCardPage() {
  const customer = ownedCard();
  if (!customer) {
    return '<div class="panel center"><h1>Tu tarjeta de '+esc(current().name)+'</h1><p>Inscribite para crear tu tarjeta personal y empezar a sumar sellos.</p><button onclick="go(\'registro\')">Crear mi tarjeta</button></div>';
  }
  return head('Tu tarjeta de '+esc(current().name)+'.', 'Cada visita te acerca a tu recompensa.')
    + '<div class="customer-card">'+cardPushTools()+customerWallet()+card(customer)
    + '<p class="center">'+esc(progressMessage(customer))+'</p>'+customerContactButtons()
    + (showCardSetup() ? '<div class="notice">Tarjeta web compartida. Los sellos se actualizan automáticamente. No necesitás Wallet.</div>'+personalCardTools() : '')
    + '<details class="hint"><summary>Vincular tarjeta</summary>'
    + '<div class="row"><button type="button" class="secondary mini" onclick="openWalletLinkCode()">Generar código para esta tarjeta</button>'
    + '<button type="button" class="secondary mini" onclick="openWalletLinkForm()">Ingresar código</button></div></details>'
    + '</div>';
}
function renderCustomer(){role='client';if(customerCommerce===null)customerCommerce=cafe;cafe=customerCommerce;let c=current();if(!c){$('#app').innerHTML='<div class="customer-shell"><header><b>Club de Fans</b></header><main class="panel center"><h1>Este enlace no está disponible.</h1><p>Pedile al local su QR de inscripción actualizado.</p></main></div>';return}view=ownedCard()?'tarjeta':'registro';$('#app').innerHTML='<div class="customer-shell"><header><div><strong>'+esc(c.name)+'</strong><br><small>'+esc(c.city)+' · Club de Fans</small></div><span class="customer-icon">'+esc(cardIcon(c))+'</span></header><nav class="customer-nav">'+(ownedCard()?'<button class="active" onclick="go(\'tarjeta\')">'+((account.wallet||[]).length>1?'Mis tarjetas':'Mi tarjeta')+'</button>':'<span class="badge">Inscripción</span>')+'</nav><main>'+(!c.active?'<div class="notice" style="margin-bottom:20px">Este local tiene las inscripciones pausadas.</div>':'')+(view==='tarjeta'?customerCardPage():registerPage())+'<footer>Club de Fans · El club de '+esc(c.name)+'.</footer></main></div>'}

function renderApp(){if(portal==='client'){renderCustomer();return}role=portal==='owner'?'owner':'admin';if(portal==='owner')cafe=ownerCommerce;let c=current();if(portal==='owner'&&!c){$('#app').innerHTML='<main class="panel center"><h1>Este panel no está disponible.</h1><p>Pedile al administrador el enlace de tu emprendimiento.</p></main>';return}let ownerPages={dashboard,clientes:clientPage,tarjeta:walletPage,qr:poster,registro:registerPage,notificaciones:campaigns,actividad:ownerActivity,equipo:team};let adminPages={adminOverview,superadmin:admin,adminOwners,adminCardDesign,adminPosterDesign};let pages=portal==='owner'?ownerPages:adminPages;if(!pages[view])view=portal==='owner'?'dashboard':'adminOverview';$('#app').innerHTML='<div class="app"><aside><div class="brand"><img src="/club-icon.png" alt="" width="40" height="40"><div>club de fans<small>Clientes que vuelven.</small></div></div><p class="overline" style="margin-top:35px">'+(portal==='owner'?'PANEL DEL DUEÑO':'SUPERADMIN')+'</p><nav>'+nav()+'</nav><div class="aside-bottom"><span class="badge">CLUB DE FANS</span><p style="margin:12px 0;font-size:13px">'+(portal==='owner'?'Tu emprendimiento y tus clientes.':'Todos los emprendimientos, en un lugar.')+'</p>'+'</div></aside><div><div class="demo">Datos compartidos · Accesos protegidos · Notificaciones al momento.</div><header><div><strong>'+esc(portal==='owner'?c.name:'Administración de Club de Fans')+'</strong><br><small>'+esc(portal==='owner'?c.city+' · '+program().label:'Visión global de la plataforma')+'</small></div><div class="row"><span class="badge">'+(portal==='owner'?'Dueño':'Superadmin')+'</span><a href="/signout-with-chatgpt?return_to=%2F%3Fpanel%3Downer" target="_top">Cerrar sesión</a><button class="secondary mini" onclick="refreshRemote()">Actualizar</button></div></header><main>'+(portal==='owner'&&!c.active?'<div class="notice" style="margin-bottom:20px">Tu local está pausado. Los registros, sellos y canjes están deshabilitados.</div>':'')+pages[view]()+'<footer>Club de Fans © 2026 · '+(portal==='owner'?'Panel de '+esc(c.name):'Superadmin')+'</footer></main></div></div>'}
function modal(html){$('#overlay').innerHTML='<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true"><button class="secondary mini" style="float:right" onclick="closeModal()" aria-label="Cerrar">✕</button>'+html+'</div></div>'}function closeModal(){$('#overlay').innerHTML=''}function canOperate(){if(portal!=='owner')return false;if(!current().active){toast('El local está pausado');return false}if(!['owner','staff'].includes(role)){toast('Elegí la vista dueño o personal para operar');return false}return true}
function openClient(id){if(isCustomer())return;let c=clients().find(c=>c.id===id);if(!c)return;selected=id;let p=cardProgram(c),minStamps=Math.max(0,...p.milestones.filter(r=>c.claimedRewardIds.includes(r.id)).map(r=>r.at));modal('<p class="overline">FICHA DE CLIENTE · '+esc(c.id)+'</p><h2>'+esc(c.name)+'</h2>'+(role==='staff'?'':'<p class="muted">'+esc(c.email)+'</p>')+card(c)+'<p class="center">'+esc(progressMessage(c))+'</p><button '+(c.stamps>=p.total?'disabled':'')+' onclick="stamp(\''+c.id+'\')">＋ Agregar sello</button> <button class="secondary" '+(c.stamps<=minStamps||account.readOnly?'disabled':'')+' onclick="removeStamp(\''+c.id+'\')">− Quitar un sello</button>'+(c.stamps>0&&c.stamps<=minStamps?'<p class="muted" style="margin-top:12px">No se pueden quitar sellos que respaldan un premio ya canjeado.</p>':'')+'<h3 style="margin:22px 0 10px">Premios de este ciclo</h3>'+rewardList(c,true)+(c.stamps>=p.total&&!availableRewards(c).length?'<button class="secondary full" onclick="restartCard(\''+c.id+'\')">Iniciar nueva tarjeta</button>':'')+'<p class="muted" style="margin-top:18px;font-size:12px">Canjes realizados: '+(c.rewards||0)+' · Los premios intermedios no reinician los sellos. Al completar la tarjeta y canjear todos los premios, empieza un nuevo ciclo.</p>'+(portal==='owner'&&role==='owner'&&!account.readOnly?'<button type="button" class="secondary mini" onclick="issueCardRecovery(\''+c.id+'\')">Generar código de recuperación</button> ':'')+deleteClientButton(c))}

function confirmRedeem(id,rewardId){if(!canOperate())return;let c=clients().find(x=>x.id===id);if(!c)return;let r=availableRewards(c).find(r=>r.id===rewardId);if(!r)return toast('Ese premio todavía no está disponible o ya fue canjeado');modal('<p class="overline">CONFIRMAR CANJE</p><h2>'+esc(r.label)+'</h2><p>Vas a entregar este premio a <b>'+esc(c.name)+'</b>, desbloqueado en el sello '+r.at+'.</p><p class="muted">Los sellos se conservan. El ciclo solo se reinicia cuando la tarjeta está completa y todos sus premios fueron canjeados.</p><button onclick="redeem(\''+id+'\',\''+esc(r.id)+'\')">Confirmar premio entregado</button> <button class="secondary" onclick="openClient(\''+id+'\')">Volver</button>')}

function openRegister(){go('registro')}

function newCafe(){if(portal!=='superadmin'||role!=='admin')return toast('Entrá a Superadmin para agregar un comercio');modal('<h2>Un nuevo lugar para volver.</h2><form onsubmit="createCafe(event)" class="stack"><div><label>Nombre del comercio</label><input aria-label="Nombre del comercio" name="name" required maxlength="60"></div><div><label for="sector">Rubro</label><select id="sector" name="sector">'+sectorOptions()+'</select></div><div><label>Ciudad</label><input aria-label="Ciudad" name="city" required maxlength="60"></div><div><label>Nombre del dueño</label><input aria-label="Nombre del dueño" name="owner" required maxlength="80"></div><div><label for="owner-username">Usuario del dueño</label><input id="owner-username" name="username" required minlength="3" maxlength="80" autocomplete="off" autocapitalize="none"><small>Usá letras, números, punto, guion o email. Debe ser único en Club de Fans.</small></div><div><label for="owner-password">Contraseña del dueño</label><input id="owner-password" name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password"><small>Mínimo 10 caracteres. Guardala para entregársela al dueño.</small></div>'+rewardEditor({total:10,milestones:[{id:createUUID(),at:5,label:'20% de descuento'},{id:createUUID(),at:10,label:'Una recompensa especial'}]})+'<button class="full">Crear comercio y acceso</button></form>')}




function editCommerceContacts() {
  if (portal !== 'owner' || account.readOnly) return;
  const contacts = current().contacts || {};
  modal('<h2>WhatsApp e Instagram</h2><p>Agregá los contactos que querés mostrar debajo de la tarjeta.</p>'
    + '<form class="stack" onsubmit="saveCommerceContacts(event)">'
    + '<label for="commerce-whatsapp">Número de WhatsApp</label>'
    + '<input type="tel" id="commerce-whatsapp" name="whatsapp" maxlength="40" placeholder="+54 9 261 123 4567" value="'+esc(contacts.whatsapp||'')+'">'
    + '<label for="commerce-instagram">Usuario de Instagram</label>'
    + '<input id="commerce-instagram" name="instagram" maxlength="31" placeholder="@micomercio" value="'+esc(contacts.instagram||'')+'">'
    + '<button type="submit">Guardar contactos</button></form>');
}

function editProgram(){if(role!=='owner'||isCustomer())return toast('Elegí la vista dueño para configurar el programa');modal('<h2>Sellos y premios de tu club.</h2><form class="stack" onsubmit="saveProgram(event)"><div><label for="sector">Rubro</label><select id="sector" name="sector">'+sectorOptions(current().sector||'cafe')+'</select></div>'+rewardEditor()+'<div class="notice">Las tarjetas ya empezadas conservan su programa hasta terminar el ciclo. La nueva configuración se aplica a las tarjetas nuevas y al próximo ciclo. Las tarjetas sin sellos se actualizan al guardar.</div><button class="full">Guardar programa</button></form>')}


function ensureCard(c){if(!c)return;if(!c.cardProgram){let p=program(db.cafes.find(t=>t.id===c.cafe));c.cardProgram={total:p.total,milestones:structuredClone(p.milestones)}}if(!Array.isArray(c.claimedRewardIds))c.claimedRewardIds=[];if(!Array.isArray(c.rewardHistory))c.rewardHistory=[];if(!Number.isFinite(c.visitTotal))c.visitTotal=(c.rewards||0)*9+(c.stamps||0);if(!Number.isInteger(c.cycle))c.cycle=1;return c}
function cardProgram(c){return c?ensureCard(c).cardProgram:program()}
function availableRewards(c){if(!c)return [];ensureCard(c);return c.cardProgram.milestones.filter(r=>c.stamps>=r.at&&!c.claimedRewardIds.includes(r.id))}
function progressMessage(c){if(!c)return 'Cada sello te acerca a un premio.';let p=cardProgram(c),available=availableRewards(c);if(available.length)return 'Tenés '+available.length+' premio'+(available.length===1?'':'s')+' disponible'+(available.length===1?'':'s')+' para canjear.';if(c.stamps>=p.total)return 'Tarjeta completa. El equipo puede iniciar tu próximo ciclo.';let next=p.milestones.find(r=>r.at>c.stamps);return next?'Te faltan '+(next.at-c.stamps)+' sellos para tu próximo premio.':'Te faltan '+(p.total-c.stamps)+' sellos para completar tu tarjeta.'}
function programSummary(p=program()){return p.total+' sellos · '+p.milestones.length+' premio'+(p.milestones.length===1?'':'s')}
function rewardList(c,actions=false){let p=cardProgram(c);return '<div class="reward-list">'+p.milestones.map(r=>{let claimed=c?.claimedRewardIds?.includes(r.id),earned=(c?.stamps||0)>=r.at;return '<div class="reward-item"><div><b>Sello '+r.at+' · '+esc(r.label)+'</b><small>'+(claimed?'Canjeado':earned?'Disponible':'Pendiente')+'</small></div>'+(actions&&earned&&!claimed?'<button class="mini" onclick="confirmRedeem(\''+c.id+'\',\''+esc(r.id)+'\')">Canjear este premio</button>':'')+'</div>'}).join('')+'</div>'}
function startNextCycle(c){let p=program();c.stamps=0;c.claimedRewardIds=[];c.cycle++;c.cardProgram={total:p.total,milestones:structuredClone(p.milestones)}}

function rewardEditorRow(r={id:createUUID(),at:5,label:''}){return '<div class="reward-editor-row"><input type="hidden" name="rewardId" value="'+esc(r.id)+'"><div><label>En el sello</label><input aria-label="Sello del premio" name="rewardAt" type="number" min="1" max="50" step="1" required value="'+r.at+'"></div><div><label>Premio</label><input aria-label="Descripción del premio" name="rewardLabel" maxlength="100" required placeholder="Ej. 20% de descuento" value="'+esc(r.label)+'"></div><button type="button" class="secondary mini" aria-label="Quitar premio" onclick="this.closest(\'.reward-editor-row\').remove()">Quitar</button></div>'}
function rewardEditor(p=program()){return '<div class="reward-editor"><label for="totalStamps">Cantidad de sellos de la tarjeta</label><input id="totalStamps" name="totalStamps" type="number" min="1" max="50" step="1" required value="'+p.total+'"><p class="muted">Elegí de 1 a 50 sellos y de 1 a 20 premios. Podés poner varios premios en el mismo sello; no es obligatorio un premio en el último.</p><div id="rewardRows">'+p.milestones.map(rewardEditorRow).join('')+'</div><button type="button" class="secondary" onclick="addRewardRow()">＋ Agregar premio</button></div>'}
function addRewardRow(){let rows=document.querySelectorAll('.reward-editor-row');if(rows.length>=20)return toast('Podés configurar hasta 20 premios');let total=Number(document.getElementById('totalStamps').value)||9;document.getElementById('rewardRows').insertAdjacentHTML('beforeend',rewardEditorRow({id:createUUID(),at:Math.max(1,Math.min(total,50)),label:''}))}
function readProgram(f){let total=Number(f.get('totalStamps')),ats=f.getAll('rewardAt'),labels=f.getAll('rewardLabel'),ids=f.getAll('rewardId');if(!Number.isInteger(total)||total<1||total>50)return {error:'Elegí entre 1 y 50 sellos'};if(!ats.length||ats.length>20||ats.length!==labels.length)return {error:'Configurá entre 1 y 20 premios'};let seen=new Set(),milestones=[];for(let i=0;i<ats.length;i++){let at=Number(ats[i]),label=String(labels[i]||'').trim(),id=String(ids[i]||createUUID());if(!Number.isInteger(at)||at<1||at>total)return {error:'Cada premio debe estar entre el sello 1 y el '+total};if(!label||label.length>100)return {error:'Escribí un premio de hasta 100 caracteres en cada fila'};if(!/^[a-zA-Z0-9_-]+$/.test(id)||seen.has(id))id=createUUID();seen.add(id);milestones.push({id,at,label})}return {total,milestones:milestones.sort((a,b)=>a.at-b.at)}}
function updateRecipientCount(){let count=document.querySelectorAll('input[name="recipients"]:checked:not(:disabled)').length;let label=document.getElementById('recipient-count');if(label)label.textContent=count+' seleccionado'+(count===1?'':'s')}
function selectRecipients(checked){document.querySelectorAll('input[name="recipients"]:not(:disabled)').forEach(input=>input.checked=checked);updateRecipientCount()}
function portalURL(panel,local){return location.origin+location.pathname+'?panel='+encodeURIComponent(panel)+(local?'&local='+encodeURIComponent(local):'')+(panel==='owner'&&local?'&login=1':'')}
function customerURL(local){return (enrollmentBaseURL||location.origin)+location.pathname+'?join='+encodeURIComponent(local)}
function businessName(id){return db.cafes.find(c=>c.id===id)?.name||'Comercio no disponible'}
function adminOverview(){return head('Todo Club de Fans, en un lugar.','La actividad de todos los emprendimientos de la plataforma.','<button onclick="newCafe()">＋ Agregar comercio</button>')+'<div class="stats">'+[['Emprendimientos',db.cafes.length],['Clientes',db.clients.length],['Premios disponibles',db.clients.reduce((s,c)=>s+availableRewards(c).length,0)],['Premios canjeados',db.clients.reduce((s,c)=>s+(c.rewards||0),0)]].map(([label,n])=>'<div class="stat"><small>'+label+'</small><strong>'+n+'</strong></div>').join('')+'</div><div class="portal-access panel"><h2>Tres accesos separados</h2><p class="muted">Cliente: inscripción y tarjeta del local. Dueño: gestión de su emprendimiento. Superadmin: visión completa de la plataforma.</p><p class="notice">Los dueños necesitan aprobación del superadmin. El servidor verifica el acceso a cada emprendimiento.</p></div>'+adminBusinesses()}
function adminBusinesses(){return '<div class="panel"><div class="panelhead"><h2>Emprendimientos y programas</h2><span class="badge">'+db.cafes.length+' locales</span></div><div class="business-list">'+db.cafes.map(c=>'<article class="business-tile"><div class="row" style="justify-content:space-between"><h3>'+esc(c.name)+'</h3><span class="badge">'+(c.active?'Activo':'Pausado')+'</span></div><p class="muted">'+esc(program(c).label)+' · '+esc(c.city)+'<br>Dueños: '+esc(c.owner)+'</p><p><b>'+esc(programSummary(program(c)))+'</b><br>'+db.clients.filter(x=>x.cafe===c.id).length+' clientes</p><ul class="business-rewards">'+program(c).milestones.map(r=>'<li>Sello '+r.at+': '+esc(r.label)+'</li>').join('')+'</ul><div class="row"><a class="button-link mini" href="'+esc(portalURL('owner',c.id))+'" target="_blank" rel="noopener">Abrir panel del dueño</a><a class="secondary button-link mini" href="'+esc(customerURL(c.id))+'" target="_blank" rel="noopener">Ver acceso del cliente</a><button class="secondary mini" onclick="openCardDesigner(\''+c.id+'\')">Editar tarjeta</button><button class="secondary mini" onclick="openPosterDesigner(\''+c.id+'\')">Editar cartel</button><button class="secondary mini" onclick="toggleCafe(\''+c.id+'\')">'+(c.active?'Pausar local':'Activar local')+'</button><button class="secondary mini" onclick="addOwnerForm(\''+c.id+'\')">Agregar dueño</button><button class="danger mini" onclick="confirmDeleteBusiness(\''+c.id+'\')">Eliminar comercio</button></div></article>').join('')+'</div></div>'}





function ownerActivity(){let events=db.events.filter(e=>e.cafe===cafe);return head('Actividad de '+esc(current().name)+'.','Sellos, correcciones, canjes, mensajes y cambios del programa de tu local.')+'<div class="panel"><div class="panelhead"><h2>Historial de actividad</h2><span class="badge">'+events.length+' movimientos</span></div>'+(events.length?events.map(e=>'<article class="local-activity"><p>'+esc(e.text)+'</p><small>'+new Date(e.time).toLocaleString('es-AR')+'</small></article>').join(''):'<p class="empty">Todavía no hay actividad registrada en este local.</p>')+'</div>'}
async function copyURL(){try{await navigator.clipboard.writeText(joinURL());toast('Enlace copiado')}catch{toast('Seleccioná y copiá el enlace del campo')}}document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
