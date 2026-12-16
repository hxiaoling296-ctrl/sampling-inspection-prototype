const AGENCY_TABS=['全部任务','确认接单中','已进单'];
const AGENCY_ACTIONS={
  detail:['详情 / 修改','openDetail','detail'],
  accept:['确认接单','confirmMainAcceptance applyConfirmedAcceptance','acceptance'],
  reject:['拒绝接单','rejectMainAcceptance applyRejectMainAcceptance','acceptance'],
  sample:['采样成功','openSamplingSuccess confirmSamplingAmount','acceptance'],
  sampleFail:['采样失败','openSamplingFailure confirmSamplingFailure','acceptance'],
  check:['核样成功','confirmSampleCheckSuccess applySampleCheckSuccess openRestoredSubCheck confirmRestoredSubCheck','acceptance'],
  checkFail:['核样失败','openSampleCheckFailure saveSampleFailure','acceptance'],
  return:['退回','openReturnToSampleCheck applyReturnToSampleCheck','acceptance'],
  report:['上传报告','openReportUpload','report'],
  saveReport:['保存报告','confirmReportUpload','report'],
  deleteReport:['删除报告','stageDeleteUploadedReport undoDeleteUploadedReport','report'],
  batchReport:['批量上传报告','openBatchReportUpload confirmBatchReportUpload removeBatchReportFile','report'],
  batch:['批量操作','toggleBatchMenu','acceptance'],
  batchAccept:['批量操作 / 确认接单','','acceptance'],
  batchReject:['批量操作 / 拒绝接单','','acceptance'],
  batchSample:['批量操作 / 采样成功','','acceptance'],
  batchSampleFail:['批量操作 / 采样失败','','acceptance'],
  batchCheck:['批量操作 / 核样成功','','acceptance'],
  batchCheckFail:['批量操作 / 核样失败','','acceptance'],
  import:['导入数据','openImportTable applyImportTable downloadImportTemplate','transfer'],
  export:['导出当前列表','openExportTable downloadCurrentTable','transfer'],
  saveMain:['保存主任务信息','saveMainTaskInfo','edit'],
  saveSub:['保存子任务','saveSubtask','edit'],
  addSub:['手动新增子任务','addDraftSubtask','edit'],
  deleteSub:['删除子任务','openDeleteSub confirmDeleteSub','edit'],
  attachment:['添加附加物','addAttachment confirmAttachment','edit'],
  removeAttachment:['移除附加物（×）','removeAttachment','edit'],
  addAgencyProject:['机构新增项目','openAgencyProject confirmAgencyProject selectAgencyProjectMatch','edit'],
  editAgencyProject:['修改','openQuoteEdit saveQuoteEdit','edit'],
  deleteAgencyProject:['删除','openQuoteDelete confirmQuoteDelete','edit'],
  samplingImage:['上传图片','openSamplingImagesEdit saveSamplingImagesEdit','edit'],
  addMember:['添加新成员','','manageMembers'],
  editMember:['编辑','','manageMembers'],
  saveMember:['保存成员','','manageMembers'],
  deleteMember:['删除成员','','manageMembers'],
  restoreMember:['恢复成员','','manageMembers'],
  addProject:['新增项目','','manageProjects'],
  editProject:['编辑','','manageProjects'],
  saveProject:['保存项目','','manageProjects'],
  importProject:['批量导入项目','','manageProjects'],
  deleteProject:['删除项目','','manageProjects']
};
const acceptanceButtons=['accept','reject','sample','sampleFail','check','checkFail'];
const reportButtons=['report','saveReport','deleteReport'];
const AGENCY_PERMISSION_PAGES=[
  {id:'全部任务',title:'抽检立项-机构 / 全部任务',buttons:['detail','deleteSub']},
  {id:'确认接单中',title:'抽检立项-机构 / 确认接单中',buttons:['detail','deleteSub',...acceptanceButtons,'batch','batchAccept','batchReject','batchSample','batchSampleFail','batchCheck','batchCheckFail','import','export']},
  {id:'已进单',title:'抽检立项-机构 / 已进单',buttons:['detail','check','return',...reportButtons,'batchReport']},
  {id:'taskDetail',title:'抽检立项-机构 / 任务详情',buttons:['saveMain','saveSub','addSub','deleteSub','attachment','removeAttachment','addAgencyProject','editAgencyProject','deleteAgencyProject','samplingImage']},
  {id:'permissions',title:'权限管理',buttons:['addMember','editMember','saveMember','deleteMember','restoreMember']},
  {id:'projects',title:'机构项目',buttons:['addProject','editProject','saveProject','importProject','deleteProject']}
];
const agencyHandlerActions=new Map(Object.entries(AGENCY_ACTIONS).flatMap(([id,[,handlers]])=>handlers.split(' ').filter(Boolean).map(handler=>[handler,id])));
const agencyBatchActions={'确认接单':'batchAccept','拒绝接单':'batchReject','采样成功':'batchSample','采样失败':'batchSampleFail','核样成功':'batchCheck','核样失败':'batchCheckFail'};
function agencyButtonKey(page,action){return page+':'+action;}
const agencyRightLabels=new Map(AGENCY_PERMISSION_PAGES.flatMap(({id,buttons})=>[[id,'查看页面'],...buttons.map(action=>[agencyButtonKey(id,action),AGENCY_ACTIONS[action][0]])]));
const agencyNavigationHandlers=new Set('closeModal showList filterTab goToPage toggleTask toggleMultiFilterOption toggleBasicInfo toggleMainTaskInfo toggleSubtaskDetails'.split(' '));
const agencyViewHandlers=new Set(['copyCode','previewReport','previewReturnedReport','previewSamplingOrderImage','previewSampleFailureImage']);
const agencyAccessKey='sampling-agency-directory-v1';
const agencySessionKey='sampling-agency-phone-v1';
const agencyDemo=[
  ['通标标准技术服务有限公司','13800001001','13800001002'],
  ['华测检测认证集团股份有限公司','13800002001','13800002002']
];
const platformAdmin={phone:'13800000001',name:'平台管理员 admin',role:'platform',rights:[]};
const agencyRoleNames={admin:'机构管理员',subadmin:'子管理员',member:'成员'};
let agencyDirectory={};
let agencyPhone='';
let agencyPage='tasks';
let selectedAgency='';
let selectedCategory='';
try { agencyDirectory=JSON.parse(localStorage.getItem(agencyAccessKey)||'{}')||{}; }catch(error){}
try { agencyPhone=sessionStorage.getItem(agencySessionKey)||''; }catch(error){}
for(const [agency,admin,member] of agencyDemo) {
  agencyDirectory[agency]||={projects:[],members:[
    {phone:admin,name:'机构管理员',role:'admin',rights:[]},
    {phone:member,name:'演示成员',role:'member',rights:['tasks','detail','preview','projects']}
  ]};
}
for(const config of Object.values(agencyDirectory)){
  if(config.permissionLayout===3)continue;
  for(const member of config.members){
    const old=new Set(member.rights);
    if(config.permissionLayout!==2&&member.role==='subadmin'){old.add('permissions');old.add('manageMembers');}
    if(config.permissionLayout!==2&&old.has('manageProjects'))old.add('projects');
    const granted=new Set();
    for(const page of AGENCY_PERMISSION_PAGES){
      const previousPage=AGENCY_TABS.includes(page.id)?'tasks':page.id==='taskDetail'?'detail':page.id;
      if(old.has(previousPage)&&(page.id!=='taskDetail'||old.has('tasks')))granted.add(page.id);
      for(const action of page.buttons)if(old.has(AGENCY_ACTIONS[action][2]))granted.add(agencyButtonKey(page.id,action));
    }
    member.rights=[...granted];
  }
  config.permissionLayout=3;
}
function agencyIdentity(phone=agencyPhone){
  const identity=findAgencyAccount(phone);
  return identity?.member.status==='deleted'?null:identity;
}
function findAgencyAccount(phone){
  if(phone===platformAdmin.phone||phone==='admin')return {member:platformAdmin};
  for(const [agency,config] of Object.entries(agencyDirectory)){
    const member=config.members.find(item=>item.phone===phone);
    if(member)return {agency,config,member};
  }
  return null;
}
function agencyMemberRights({config,member}){
  if(!member.roleId)return member.rights||[];
  const role=config?.roles?.find(item=>item.id===member.roleId&&item.category===member.category);
  return role?.rights||[];
}
function agencyGranted(right){
  const identity=agencyIdentity();
  return !!(identity&&(['admin','platform'].includes(identity.member.role)||agencyMemberRights(identity).includes(right)));
}
function agencyAllowed(right){
  if(!agencyRightLabels.has(right))return false;
  const page=right.includes(':')?right.split(':')[0]:'';
  return agencyGranted(right)&&(!page||agencyGranted(page));
}
function agencyVisibleTabs(){return AGENCY_TABS.filter(agencyAllowed);}
function agencyManager(){
  const identity=agencyManagedIdentity();
  return portalMode==='agency'&&identity&&['platform','admin','subadmin'].includes(identity.member.role)&&agencyAllowed('permissions')?identity:null;
}
function agencyScopes(identity){
  const platform=identity.member.role==='platform';
  const agencies=platform?Object.keys(agencyDirectory):[identity.agency];
  return agencies.flatMap(agency=>{
    const categories=!platform&&identity.member.category?[identity.member.category]:agencyProjectCategories(agency);
    return categories.map(category=>({agency,category}));
  });
}
function agencyManagedIdentity(){
  const identity=agencyIdentity();
  if(!identity)return null;
  const scopes=agencyScopes(identity);
  const scope=scopes.find(item=>item.agency===selectedAgency&&item.category===selectedCategory)||scopes[0];
  return {...identity,...scope,config:agencyDirectory[scope.agency]};
}
function agencyScopeHTML(identity){
  const scopes=agencyScopes(identity);
  if(scopes.length===1)return '<p>'+esc(identity.category+'-'+identity.agency)+'</p>';
  const options=scopes.map(({agency,category},i)=>'<option value="'+i+'"'+(agency===identity.agency&&category===identity.category?' selected':'')+'>'+esc(category+'-'+agency)+'</option>').join('');
  return '<div class="project-management-filters"><label>机构名称<select onchange="switchManagedAgency(this.value)">'+options+'</select></label></div>';
}
function switchManagedAgency(index){
  const identity=agencyIdentity();
  if(!identity||portalMode!=='agency'||view!=='agency-page'||!['permissions','projects'].includes(agencyPage))return;
  const scope=agencyScopes(identity)[Number(index)];if(!scope)return;
  selectedAgency=scope.agency;selectedCategory=scope.category;agencyProjectQuery='';
  resetManagementPage('permissions');resetManagementPage('agencyProjects');
  if(agencyPage==='permissions')showAgencyPermissions();else showAgencyProjects();
}
function agencyTaskVisible(t){
  const member=agencyIdentity();
  if(!t||!member||!(t.dispatchedAt||t.subs.some(s=>s.sent)))return false;
  return member.member.role==='platform'||(t.agency===member.agency&&(!member.member.category||productCategoryGroup(t)===member.member.category));
}
function persistAgencyDirectory(){
  try{localStorage.setItem(agencyAccessKey,JSON.stringify(agencyDirectory));return true;}
  catch(error){toast('浏览器无法保存机构配置');return false;}
}
function syncPortalNavigation(){
  const isAgency=portalMode==='agency',isProjectManagement=['agency-project-management','requirement-catalog','inspection-agencies'].includes(view);
  document.body.classList.toggle('agency-portal-active',isAgency);
  document.getElementById('nav-quality')?.classList.toggle('active',!isAgency&&!isProjectManagement);
  document.getElementById('nav-agency')?.classList.toggle('active',isAgency);
  document.getElementById('nav-base')?.classList.toggle('active',isProjectManagement);
  document.querySelector('.business-subnav').hidden=isAgency||isProjectManagement;
  document.querySelector('.base-subnav').hidden=!isProjectManagement;
  document.getElementById('nav-project-management')?.classList.toggle('active',view==='agency-project-management');
  document.getElementById('nav-requirement-catalog')?.classList.toggle('active',view==='requirement-catalog');
  document.getElementById('nav-inspection-agencies')?.classList.toggle('active',view==='inspection-agencies');
  const nav=document.querySelector('.agency-subnav');
  nav.hidden=!isAgency;
  const identity=isAgency?agencyIdentity():null;
  const accountMenu=document.getElementById('agency-account-menu');
  accountMenu.hidden=!identity;
  accountMenu.open=false;
  document.getElementById('agency-account-name').textContent=identity?.member.name||'';
  if(!isAgency)return;
  const entries=[['tasks','抽检立项-机构','showAgencyList',agencyVisibleTabs().length],['login','手机号授权登录','showAgencyLogin',!identity],['permissions','权限管理','showAgencyPermissions',agencyAllowed('permissions')],['projects','机构项目','showAgencyProjects',agencyAllowed('projects')]];
  nav.innerHTML='<strong>抽检机构端</strong>'+entries.filter(([, , ,enabled])=>enabled).map(([id,title,handler])=>'<div class="'+(agencyPage===id?'active':'')+'"><button type="button" class="link" onclick="'+handler+'()">'+title+'</button></div>').join('');
}
function showBusinessList(){portalMode='business';tabFilter='全部任务';currentPage=1;showList();syncPortalNavigation();}
function showAgencyList(){
  portalMode='agency';
  if(!agencyIdentity()){showAgencyLogin();return;}
  if(!agencyVisibleTabs().length){
    if(agencyAllowed('permissions')){showAgencyPermissions();return;}
    if(agencyAllowed('projects')){showAgencyProjects();return;}
    renderAgencyPage('tasks','<h1>抽检立项-机构</h1><p>请联系本机构管理员授权页面。</p>');
    return;
  }
  agencyPage='tasks';tabFilter=agencyVisibleTabs()[0];currentPage=1;syncPortalNavigation();showList();
}
function renderAgencyPage(page,html){
  discardPendingSubtasks();closeModal();portalMode='agency';view='agency-page';
  agencyPage=page;currentId='';visibleListTasks=[];
  syncPortalNavigation();
  document.getElementById('app').innerHTML=html;
}
function showAgencyLogin(){
  const examples=agencyDemo.map(([agency,admin,member])=>'<p>'+esc(agency)+'<br>管理员 '+admin+' · 成员 '+member+'</p>').join('');
  renderAgencyPage('login','<div class="agency-card agency-login"><h1>手机号授权登录</h1><form class="agency-form" onsubmit="loginAgency(event)"><label>手机号或账号<input name="phone" type="text" maxlength="11" autocomplete="username" required></label><label>验证码<input name="code" inputmode="numeric" maxlength="6" autocomplete="off" required></label><label class="agency-inline"><input name="consent" type="checkbox" required>同意使用手机号识别机构和成员身份</label><p class="error" role="alert"></p><button class="primary">授权登录</button></form><details class="agency-examples" open><summary>演示账号与验证码</summary>'+'<p>平台管理员账号 admin 或 '+platformAdmin.phone+'</p>'+examples+'<p>演示验证码 123456</p></details></div>');
}
function loginAgency(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),phone=String(data.get('phone')||'').trim();
  const error=form.querySelector('.error');
  const account=findAgencyAccount(phone);
  if(account?.member.status==='deleted'){error.textContent='该成员已删除，请联系机构管理员恢复';return;}
  if(!account){error.textContent='手机号未获机构授权';return;}
  if(data.get('code')!=='123456'||!data.has('consent')){error.textContent='请确认授权并填写正确的演示验证码';return;}
  agencyPhone=phone==='admin'?platformAdmin.phone:phone;
  selectedAgency='';selectedCategory='';agencyProjectQuery='';
  try{sessionStorage.setItem(agencySessionKey,agencyPhone);}catch(e){}
  showAgencyList();
}
function logoutAgency(){
  agencyPhone='';
  try{sessionStorage.removeItem(agencySessionKey);}catch(e){}
  showAgencyLogin();
}
function agencyField(label,name,value='',extra=''){
  return '<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" '+extra+'></label>';
}
const managementPages=new Map();
function resetManagementPage(key){
  const state=managementPages.get(key);if(state)state.page=1;
}
function managementPage(rows,key,render){
  const state=managementPages.get(key)||{page:1,size:50};
  state.total=rows.length;
  state.render=render;
  state.page=Math.min(state.page,Math.max(1,Math.ceil(state.total/state.size)));
  managementPages.set(key,state);
  const start=(state.page-1)*state.size;
  const control=paginationHTML(state.total,state.page,state.size,
    "goToManagementPage.bind(null,'"+key+"')","changeManagementPageSize.bind(null,'"+key+"')",key+'-page-size');
  return {start,rows:rows.slice(start,start+state.size),footer:'<nav class="pagination" aria-label="列表分页">'+control+'</nav>'};
}
function goToManagementPage(key,page){
  const state=managementPages.get(key);
  if(!state||!Number.isInteger(page)||page<1||page>Math.max(1,Math.ceil(state.total/state.size)))return;
  state.page=page;state.render();
}
function changeManagementPageSize(key,value){
  const state=managementPages.get(key),size=Number(value);
  if(!state||![3,5,10,20,50].includes(size))return;
  state.size=size;state.page=1;state.render();
}
function showAgencyPermissions(selectedPhone=''){
  const identity=agencyManagedIdentity();
  if(portalMode!=='agency'||!identity||!agencyAllowed('permissions'))return;
  const manager=agencyManager();
  const {config,member,category}=identity;
  const members=config.members.filter(item=>!item.category||item.category===category);
  const platform=member.role==='platform';
  const adminTools=platform?'<div class="toolbar"><button class="primary" onclick="openAgencyAdminEditor(true)">新增机构</button><button onclick="openAgencyAdminEditor(false)">新增机构管理员</button></div>':'';
  const canAdd=!!manager&&agencyAllowed('permissions:addMember');
  const canSave=!!manager&&agencyAllowed('permissions:saveMember');
  const editable=manager&&agencyAllowed('permissions:editMember')?members.filter(item=>item.status!=='deleted'&&item.role!=='admin'&&(platform||member.role==='admin'||item.role==='member')):[];
  const chosen=editable.find(item=>item.phone===selectedPhone);
  const roles=(config.roles||[]).filter(item=>item.category===category);
  const assignableRoles=roles.filter(item=>item.rights.every(agencyGranted));
  const page=managementPage(members,'permissions',()=>showAgencyPermissions(selectedPhone));
  const list=page.rows.map(item=>{
    const phone=esc(item.phone),deleted=item.status==='deleted';
    const edit=editable.includes(item)?'<button type="button" class="link" data-phone="'+phone+'" onclick="showAgencyPermissions(this.dataset.phone)">编辑</button>':'';
    const action=deleted?'恢复成员':'删除成员';
    const statusButton=canChangeAgencyMemberStatus(manager,item,deleted)
      ?'<button type="button" class="link" data-phone="'+phone+'" onclick="openAgencyMemberStatus(this.dataset.phone,'+deleted+')">'+action+'</button>':'';
    return '<tr><td>'+esc(item.name)+'</td><td>'+phone+'</td><td>'+esc(roles.find(role=>role.id===item.roleId)?.name||agencyRoleNames[item.role])+'</td><td>'+(deleted?'已删除':'已启用')+'</td><td><div class="actions project-review-actions">'+edit+statusButton+'</div></td></tr>';
  }).join('');
  const roleOptions=Object.entries(agencyRoleNames).filter(([id])=>id==='member'||id==='subadmin'&&(platform||member.role==='admin')).map(([id,label])=>'<option value="'+id+'" '+(chosen?.role===id?'selected':'')+'>'+label+'</option>').join('');
  const roleOptionsHTML=assignableRoles.map(role=>'<option value="'+esc(role.id)+'"'+(chosen?.roleId===role.id?' selected':'')+'>'+esc(role.name)+'</option>').join('');
  const binding='<label>权限角色<select name="roleId" '+(chosen&&!chosen.roleId?'':'required')+'>'+((chosen&&!chosen.roleId)?'<option value="">沿用原有权限</option>':'<option value="">请选择角色</option>')+roleOptionsHTML+'</select></label>';
  const roleSettings=manager&&member.role!=='subadmin'?'<section class="agency-card"><h2>角色设置</h2><div class="toolbar"><button type="button" class="primary" onclick="openAgencyRoleEditor()">新增角色</button></div><table><thead><tr><th>角色名称</th><th>操作</th></tr></thead><tbody>'+(roles.map(role=>'<tr><td>'+esc(role.name)+'</td><td><button type="button" class="link" data-role="'+esc(role.id)+'" onclick="openAgencyRoleEditor(this.dataset.role)">编辑权限</button></td></tr>').join('')||'<tr><td colspan="2" class="empty">暂无角色</td></tr>')+'</tbody></table></section>':'';
  renderAgencyPage('permissions','<h1>权限管理</h1>'+agencyScopeHTML(identity)+adminTools+roleSettings+'<div class="agency-grid"><section class="agency-card"><h2>机构成员</h2><table><thead><tr><th>姓名</th><th>手机号</th><th>角色</th><th>状态</th><th>操作</th></tr></thead><tbody>'+(list||'<tr><td class="empty" colspan="5">暂无机构成员</td></tr>')+'</tbody></table>'+page.footer+'</section>'+(chosen||canAdd?'<section class="agency-card"><h2>'+(chosen?'编辑成员':'添加登录成员')+'</h2><form class="agency-form" onsubmit="saveAgencyMember(event)">'+agencyField('姓名','name',chosen?.name,'maxlength="30" required')+agencyField('手机号','phone',chosen?.phone,'type="tel" inputmode="numeric" maxlength="11" required '+(chosen?'readonly':''))+'<label>成员类型<select name="role">'+roleOptions+'</select></label>'+binding+'<p class="error" role="alert"></p><div>'+(canSave?'<button class="primary">保存成员</button>':'')+' '+(canAdd?'<button type="button" onclick="showAgencyPermissions()">添加新成员</button>':'')+'</div></form></section>':'')+'</div>');
}
function canChangeAgencyMemberStatus(manager,member,restore){
  if(!manager||!member||manager.member.phone===member.phone)return false;
  if(member.category&&member.category!==manager.category)return false;
  if(member.role==='admin'&&manager.member.role!=='platform')return false;
  if(manager.member.role==='subadmin'&&member.role!=='member')return false;
  return (member.status==='deleted')===restore&&agencyAllowed('permissions:'+(restore?'restoreMember':'deleteMember'));
}
function openAgencyMemberStatus(phone,restore){
  const manager=agencyManager(),member=manager?.config.members.find(item=>item.phone===phone);
  if(agencyPage!=='permissions'||!canChangeAgencyMemberStatus(manager,member,restore))return;
  const title=restore?'恢复成员':'删除成员';
  const message='确定'+(restore?'恢复':'删除')+'成员「'+esc(member.name)+'」吗？'+(restore?'恢复后可重新登录。':'删除后该成员无法登录。');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-member-status-title" style="width:480px"><div class="dialoghead"><h2 id="agency-member-status-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>'+message+'</p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button type="button" class="primary" data-phone="'+esc(phone)+'" onclick="confirmAgencyMemberStatus(this.dataset.phone,'+restore+')">'+(restore?'确认恢复':'确认删除')+'</button></div></section></div>';
}
function confirmAgencyMemberStatus(phone,restore){
  const manager=agencyManager(),member=manager?.config.members.find(item=>item.phone===phone);
  if(agencyPage!=='permissions'||!canChangeAgencyMemberStatus(manager,member,restore))return;
  const previous=member.status;
  member.status=restore?'active':'deleted';
  if(!persistAgencyDirectory()){
    if(previous===undefined)delete member.status;else member.status=previous;
    return;
  }
  showAgencyPermissions();
  toast(restore?'成员已恢复':'成员已删除');
}
function openAgencyRoleEditor(id=''){
  const identity=agencyManager();
  if(agencyPage!=='permissions'||!identity||identity.member.role==='subadmin')return;
  const role=identity.config.roles?.find(item=>item.id===id&&item.category===identity.category);
  if(id&&!role)return;
  const permissionCheck=key=>'<label class="agency-role-permission"><input type="checkbox" name="right" value="'+esc(key)+'" '+(role?.rights.includes(key)?'checked':'')+'><span>'+esc(agencyRightLabels.get(key))+'</span></label>';
  const rows=AGENCY_PERMISSION_PAGES.map(page=>'<tr><th scope="row">'+page.title+'</th><td>'+permissionCheck(page.id)+'</td><td><div class="agency-checks">'+page.buttons.map(action=>permissionCheck(agencyButtonKey(page.id,action))).join('')+'</div></td></tr>').join('');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-role-title" style="width:760px"><div class="dialoghead"><h2 id="agency-role-title">'+(role?'编辑角色权限':'新增角色')+'</h2><button type="button" onclick="closeModal()" aria-label="关闭弹窗">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyRole(event)"><div class="dialogbody"><input type="hidden" name="id" value="'+esc(id)+'">'+agencyField('角色名称','roleName',role?.name,'maxlength="30" required')+'<table class="agency-permission-table"><thead><tr><th>页面</th><th>页面查看权限</th><th>按钮操作权限</th></tr></thead><tbody>'+rows+'</tbody></table><p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存角色</button></div></form></section></div>';
}
function saveAgencyRole(event){
  event.preventDefault();
  const identity=agencyManager();
  if(agencyPage!=='permissions'||!identity||identity.member.role==='subadmin')return;
  const {config,category}=identity,form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const id=String(data.get('id')||''),name=String(data.get('roleName')||'').trim();
  const roles=config.roles||[],current=roles.find(item=>item.id===id&&item.category===category);
  if(id&&!current)return;
  if(!name||name.length>30){error.textContent='请输入不超过30字的角色名称';return;}
  if(roles.some(item=>item.category===category&&item.name===name&&item.id!==id)){error.textContent='该品类下已存在同名角色';return;}
  const rights=[...new Set(data.getAll('right').filter(key=>agencyRightLabels.has(key)&&agencyGranted(key)))];
  const role={id:id||('role-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),name,category,rights};
  config.roles=current?roles.map(item=>item.id===id?role:item):[...roles,role];
  if(!persistAgencyDirectory()){config.roles=roles;return;}
  showAgencyPermissions();toast('角色权限已保存');
}
function openAgencyAdminEditor(createAgency){
  if(agencyPage!=='permissions'||agencyManager()?.member.role!=='platform')return;
  const title=createAgency?'新增机构':'新增机构管理员';
  const fields=(createAgency?agencyField('机构名称','agency','','maxlength="100" required')+'<label>服务品类<select name="category" required><option value="">请选择</option><option>食品</option><option>日用</option></select></label>':'<p>机构名称 '+esc(agencyManagedIdentity().category+'-'+agencyManagedIdentity().agency)+'</p>')
    +agencyField('机构管理员姓名','name','','maxlength="30" required')
    +agencyField('机构管理员手机号','phone','','type="tel" inputmode="numeric" maxlength="11" required');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-admin-title" style="width:520px"><div class="dialoghead"><h2 id="agency-admin-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyAdmin(event,'+createAgency+')"><div class="dialogbody">'+fields+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存</button></div></form></section></div>';
}
function saveAgencyAdmin(event,createAgency){
  event.preventDefault();
  const identity=agencyManager();
  if(agencyPage!=='permissions'||identity?.member.role!=='platform')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const agency=createAgency?String(data.get('agency')||'').trim():identity.agency;
  const name=String(data.get('name')||'').trim(),phone=String(data.get('phone')||'').trim();
  if(createAgency&&(!agency||agency.length>100||agency in agencyDirectory)){
    error.textContent='请填写有效且未登记的机构名称';return;
  }
  if(!name||name.length>30||!/^1\d{10}$/.test(phone)){
    error.textContent='请填写管理员姓名和有效的 11 位手机号';return;
  }
  if(findAgencyAccount(phone)){error.textContent='该手机号已登记，请检查成员状态';return;}
  const category=createAgency?String(data.get('category')||''):identity.category;
  if(!['食品','日用'].includes(category)){error.textContent='请选择服务品类';return;}
  const admin={phone,name,role:'admin',rights:[],category,status:'active'};
  if(createAgency)agencyDirectory[agency]={members:[admin],projects:[],permissionLayout:3,categories:[category]};
  else identity.config.members.push(admin);
  if(!persistAgencyDirectory()){
    if(createAgency)delete agencyDirectory[agency];else identity.config.members.pop();
    return;
  }
  selectedAgency=agency;selectedCategory=category;
  showAgencyPermissions();
  toast(createAgency?'机构及管理员已新增':'机构管理员已新增');
}
function saveAgencyMember(event){
  event.preventDefault();
  const identity=agencyManager();if(!identity)return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const phone=String(data.get('phone')||'').trim(),name=String(data.get('name')||'').trim(),role=data.get('role');
  if(!/^1\d{10}$/.test(phone)||!name){error.textContent='请填写姓名和有效的11位手机号';return;}
  const existing=findAgencyAccount(phone);
  if(existing?.member.status==='deleted'){error.textContent='该成员已删除，请先恢复';return;}
  const isEditing=form.elements.phone.readOnly;
  if(!agencyAllowed('permissions:saveMember')||!agencyAllowed(isEditing?'permissions:editMember':'permissions:addMember'))return;
  if(existing&&(!isEditing||existing.agency!==identity.agency||(existing.member.category&&existing.member.category!==identity.category)||existing.member.role==='admin')){
    error.textContent='该手机号已获授权';return;
  }
  if(!['member','subadmin'].includes(role)||identity.member.role==='subadmin'&&(role!=='member'||existing?.member.role==='subadmin')){
    error.textContent='当前账号无权分配此角色';return;
  }
  const roleId=String(data.get('roleId')||'');
  const binding=identity.config.roles?.find(item=>item.id===roleId&&item.category===identity.category);
  if((roleId&&(!binding||!binding.rights.every(agencyGranted)))||(!roleId&&(!existing||existing.member.roleId))){
    error.textContent='请选择可分配的权限角色';return;
  }
  const next={phone,name,role,category:binding?identity.category:existing?.member.category??identity.category,roleId,rights:binding?[]:existing?.member.rights||[],status:'active'};
  const config=identity.config,previous=config.members;
  config.members=existing?previous.map(member=>member.phone===phone?next:member):[...previous,next];
  if(!persistAgencyDirectory()){config.members=previous;return;}
  showAgencyPermissions(phone);toast('成员权限已保存');
}

let agencyProjectQuery='';
let agencyProjectTab='all';
const agencyProjectTabs=[['all','全部'],['pending','待审核'],['rejected','审核不通过']];
function agencyProjectStatusMatches(project,tab){return tab==='all'||project.reviewStatus===tab;}
function agencyProjectStatusTabs(rows,active,onClick,tabs=agencyProjectTabs){
  return tabs.map(([id,label])=>{
    const count=rows.filter(({project})=>agencyProjectStatusMatches(project,id)).length;
    return '<button type="button" class="'+(id===active?'selected':'')+'" data-tab="'+id+'" onclick="'+onClick+'(this.dataset.tab)">'+label+'（'+count+'）</button>';
  }).join('');
}
function showAgencyProjectStatus(tab){
  if(!agencyProjectTabs.some(([id])=>id===tab))return;
  agencyProjectTab=tab;resetManagementPage('agencyProjects');showAgencyProjects();
}
function agencyProjectCategories(agency){
  if(agencyDirectory[agency]?.categories?.length)return agencyDirectory[agency].categories;
  const categories=[...(FOOD_AGENCIES.includes(agency)?['食品']:[]),...(DAILY_AGENCIES.includes(agency)?['日用']:[])];
  return categories.length?categories:['食品','日用'];
}
function agencyProjectCategory(agency,project){
  const categories=agencyProjectCategories(agency);
  return project?.category||categories[0];
}
function agencyProjectAgencyLabel(agency,project){
  const category=agencyProjectCategory(agency,project);
  return category?category+'-'+agency:agency+'（品类待补充）';
}
function showAgencyProjects(){
  const identity=agencyManagedIdentity();
  if(portalMode!=='agency'||!identity||!agencyAllowed('projects'))return;
  const {agency,config}=identity;
  const rows=config.projects.filter(project=>agencyProjectCategory(agency,project)===identity.category&&project.name.toLowerCase().includes(agencyProjectQuery.toLowerCase())).map(project=>({agency,project}));
  const tools=(agencyAllowed('projects:addProject')?'<button class="primary" type="button" onclick="openAgencyProjectEditor()">新增项目</button>':'')
    +(agencyAllowed('projects:importProject')?'<button type="button" onclick="openAgencyProjectImport()">批量导入项目</button>':'');
  const tabs=agencyProjectStatusTabs(rows,agencyProjectTab,'showAgencyProjectStatus');
  const page=managementPage(rows.filter(({project})=>agencyProjectStatusMatches(project,agencyProjectTab)),'agencyProjects',showAgencyProjects);
  const table=agencyProjectTableHTML(page.rows,({project})=>{
    const id=esc(project.id),locked=agencyProjectLocked(project);
    const edit=agencyAllowed('projects:editProject')?'<button class="link" type="button" data-id="'+id+'" onclick="openAgencyProjectEditor(this.dataset.id)">'+(locked?'查看':'编辑')+'</button>':'';
    const remove=agencyAllowed('projects:deleteProject')&&agencyProjectCanDelete(project)?'<button class="link" type="button" data-id="'+id+'" onclick="openAgencyProjectDelete(this.dataset.id)">删除</button>':'';
    return '<div class="actions project-review-actions">'+edit+remove+'</div>';
  });
  renderAgencyPage('projects','<h1>机构项目</h1>'+agencyScopeHTML(identity)+'<form class="project-management-filters" onsubmit="searchAgencyProjects(event)"><label>项目名称<input name="projectName" value="'+esc(agencyProjectQuery)+'" placeholder="输入项目名称"></label><button class="primary">查询</button><button type="button" onclick="resetAgencyProjectSearch()">重置</button></form><div class="toolbar">'+tools+'</div><div class="tabs">'+tabs+'</div>'+table+page.footer);
}
function searchAgencyProjects(event){
  event.preventDefault();
  agencyProjectQuery=String(new FormData(event.currentTarget).get('projectName')||'').trim();
  resetManagementPage('agencyProjects');
  showAgencyProjects();
}
function resetAgencyProjectSearch(){
  agencyProjectQuery='';resetManagementPage('agencyProjects');showAgencyProjects();
}
function agencyProjectPageIdentity(permission){
  const identity=agencyManagedIdentity();
  return portalMode==='agency'&&view==='agency-page'&&agencyPage==='projects'&&agencyAllowed('projects:'+permission)?identity:null;
}
const agencyCatalogFields=AGENCY_PROJECT_FIELDS.filter(([key])=>!['type','attachment','actual','price','formula'].includes(key));
const agencyCatalogImportFields=[
  ...agencyCatalogFields,['fixedPrice','是否为固定单价',['是','否'],true],['formula','项目计算公式',100],['publicPrice','机构公开价（元）',null,true],
  ['specialQuote','特殊报价',['是','否']],['price','机构参考报价（元）'],['cycleDays','检测周期（天）',null,true]
];
const defaultAgencyProjectDiscount=0.30;
function agencyCatalogDiscount(agency,category){
  const config=agencyDirectory[agency];
  return config?.projectDiscounts?.[category]??config?.projectDiscount??defaultAgencyProjectDiscount;
}
function agencyCatalogReferencePrice(publicPrice,discount){
  const cents=Math.round(publicPrice*100);
  const thousandths=Math.round(discount*1000);
  return Math.round(cents*thousandths/1000)/100;
}
function agencyCatalogActualDiscount(price,publicPrice){
  return publicPrice>0&&Number.isFinite(price)?Math.round(price/publicPrice*1000)/100:null;
}
function agencyCatalogDiscountLabel(value){
  return value==null?'':Number(value).toFixed(2)+' 折';
}
function agencyCatalogFieldsHTML(agency,project,category){
  const values={...project,'item-type':project?.itemType,source:project?.contractSource,formula:project?.calculationFormula};
  const fixedPrice=project?.fixedPrice||'';
  const discount=agencyCatalogDiscount(agency,category);
  const special=!!project?.specialQuote;
  const price=project?.publicPrice>0&&!special?agencyCatalogReferencePrice(project.publicPrice,discount):project?.price;
  const actual=agencyCatalogActualDiscount(price,project?.publicPrice);
  const fields=agencyCatalogFields.map(([key,label,rule,required])=>{
    const id='agency-catalog-'+key,value=values[key]??'';
    const mandatory=required;
    const marker=required?'<span class="required-star" aria-hidden="true"'+(mandatory?'':' hidden')+'>*</span>':'';
    const caption='<label class="label" for="'+id+'">'+marker+label+'</label>';
    if(Array.isArray(rule))return caption+'<select id="'+id+'" name="'+key+'" style="width:100%"><option value="">请选择</option>'+rule.map(option=>'<option'+(option===value?' selected':'')+'>'+option+'</option>').join('')+'</select>';
    const suggestions=key==='name'?' list="agency-catalog-names" oninput="matchAgencyCatalogProject(this)"':'';
    return caption+'<input id="'+id+'" name="'+key+'" style="width:100%" maxlength="'+rule+'" value="'+esc(value)+'"'+(mandatory?' required':'')+suggestions+'>';
  }).join('');
  return fields+'<datalist id="agency-catalog-names">'+REFERENCE_PROJECTS.map(item=>'<option value="'+esc(item.name)+'"></option>').join('')+'</datalist>'
    +'<label class="label" for="agency-catalog-fixed"><span class="required-star" aria-hidden="true">*</span>是否为固定单价</label><select id="agency-catalog-fixed" name="fixedPrice" style="width:100%" required onchange="updateAgencyCatalogQuote(this.form)"><option value="">请选择</option>'+['是','否'].map(value=>'<option'+(fixedPrice===value?' selected':'')+'>'+value+'</option>').join('')+'</select>'
    +'<label class="label" for="agency-catalog-formula"><span class="required-star" aria-hidden="true"'+(fixedPrice==='否'?'':' hidden')+'>*</span>项目计算公式</label><input id="agency-catalog-formula" name="formula" maxlength="100" style="width:100%" value="'+esc(project?.calculationFormula||'')+'"'+(fixedPrice==='否'?' required':'')+'>'
    +'<label class="label" for="agency-catalog-public"><span class="required-star" aria-hidden="true">*</span>机构公开价（元）</label><input id="agency-catalog-public" name="publicPrice" type="number" min="0.01" step="0.01" required style="width:100%" value="'+esc(project?.publicPrice??'')+'" oninput="updateAgencyCatalogQuote(this.form)">'
    +'<label class="label" for="agency-catalog-price">机构参考报价（元）</label><input id="agency-catalog-price" name="price" type="number" min="0" step="0.01" style="width:100%" value="'+esc(price==null?'':Number(price).toFixed(2))+'"'+(special?' required':' readonly')+' oninput="updateAgencyCatalogQuote(this.form)">'
    +'<input type="hidden" name="discount" value="'+esc(discount)+'"><label class="project-enable-choice"><input type="checkbox" name="specialQuote" '+(special?'checked':'')+' onchange="updateAgencyCatalogQuote(this.form)"> 特殊报价</label><p>系统折扣 '+esc(agencyCatalogDiscountLabel(discount*10))+'</p><label class="label">实际折扣 <output name="actualDiscount" aria-live="polite">'+esc(agencyCatalogDiscountLabel(actual))+'</output></label><label class="label" for="agency-catalog-cycle"><span class="required-star" aria-hidden="true">*</span>检测周期（天）</label><input id="agency-catalog-cycle" name="cycleDays" type="number" min="1" step="1" required style="width:100%" value="'+esc(project?.cycleDays??'')+'">';
}
function matchAgencyCatalogProject(input){
  const match=REFERENCE_PROJECTS.find(item=>item.name===input.value.trim());
  if(!match)return;
  const fields=input.form.elements;
  for(const [field,value] of [['method',match.method],['limit',match.limit],['formula',match.calculationFormula],['source',match.contractSource]]) {
    if(!fields[field].value&&value)fields[field].value=value;
  }
}
function updateAgencyCatalogQuote(form){
  const fields=form.elements,custom=fields.specialQuote.checked;
  fields.formula.required=fields.fixedPrice.value==='否';
  form.querySelector('label[for="agency-catalog-formula"] .required-star').hidden=!fields.formula.required;
  fields.price.readOnly=!custom;
  fields.price.required=custom;
  const publicPrice=Number(fields.publicPrice.value);
  if(!custom)fields.price.value=publicPrice>0?agencyCatalogReferencePrice(publicPrice,Number(fields.discount.value)).toFixed(2):'';
  const actual=fields.price.value===''?null:agencyCatalogActualDiscount(Number(fields.price.value),publicPrice);
  fields.actualDiscount.value=agencyCatalogDiscountLabel(actual);
}
function validateAgencyCatalogFields(values,error,agency,category){
  const {name,method,limit,remark,formula,source,itemType,fixedPrice,publicPrice,specialQuote,price,cycleDays}=values;
  const money=value=>/^\d+(?:\.\d{1,2})?$/.test(value)&&Number.isFinite(Number(value));
  error.textContent='';
  if(!name)error.textContent='请输入检测项目名称';
  else if(!['是','否'].includes(fixedPrice))error.textContent='请选择是否为固定单价';
  else if(fixedPrice==='否'&&!formula)error.textContent='非固定单价项目必须填写项目计算公式';
  else if(formula.length>100)error.textContent='项目计算公式最多100字';
  else if(!/^\d+$/.test(cycleDays)||!Number.isSafeInteger(Number(cycleDays))||Number(cycleDays)<1)error.textContent='检测周期须填写正整数天数';
  else if(!money(publicPrice)||Number(publicPrice)<=0)error.textContent='机构公开价须大于 0，最多两位小数';
  else if(specialQuote&&!money(price))error.textContent='请填写有效的特殊参考报价，最多两位小数';
  else if(!['','合同内','合同外'].includes(source)||!['','单项','套餐'].includes(itemType))error.textContent='请选择有效的项目来源或项目类型';
  else if(agencyCatalogFields.some(([key,,rule])=>Number.isInteger(rule)&&(values[key==='item-type'?'itemType':key]||'').length>rule))error.textContent='请按字段字数限制填写';
  if(error.textContent)return null;
  const amount=Number(publicPrice),reference=specialQuote?Number(price):agencyCatalogReferencePrice(amount,agencyCatalogDiscount(agency,category));
  return {name,method,limit,remark,calculationFormula:formula,contractSource:source,itemType,cycleDays:Number(cycleDays),fixedPrice,publicPrice:amount,specialQuote,price:reference,actualDiscount:agencyCatalogActualDiscount(reference,amount)};
}
function readAgencyCatalogFields(form,error,agency,category){
  const data=new FormData(form);
  const values=Object.fromEntries(agencyCatalogImportFields.map(([key])=>[key==='item-type'?'itemType':key,String(data.get(key)||'').trim()]));
  values.specialQuote=data.has('specialQuote');
  return validateAgencyCatalogFields(values,error,agency,category);
}
function openAgencyProjectEditor(id=''){
  const identity=agencyProjectPageIdentity(id?'editProject':'addProject');
  if(!identity)return;
  const project=identity.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  if(id&&!project)return;
  const locked=agencyProjectLocked(project);
  const title=project?(locked?'查看项目':'编辑项目'):'新增机构项目';
  const fields=agencyCatalogFieldsHTML(identity.agency,project,identity.category);
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-editor-title" style="width:620px"><div class="dialoghead"><h2 id="agency-project-editor-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyProject(event)"><div class="dialogbody"><input type="hidden" name="id" value="'+esc(id)+'"><fieldset class="project-editor-fields" '+(locked?'disabled':'')+'>'+fields+'</fieldset>'+(!project?'<p>保存后提交审核，审核通过后可在任务详情中选用。</p>':'')+(locked?'<p role="status">'+esc(agencyProjectReviewLabel(project))+'，审核期间仅可查看。</p>':'')+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">'+(locked?'关闭':'取消')+'</button>'+(!locked&&agencyAllowed('projects:saveProject')?'<button class="primary">保存项目</button>':'')+'</div></form></section></div>';
}
function agencyProjectKey(project,agency){
  return JSON.stringify([agencyProjectCategory(agency,project),project.name,project.method||'']);
}
function agencyProjectRecord(project,current){
  const changed=current&&Object.keys(project).some(key=>(current[key]??(key==='actualPrice'?current.price:''))!==project[key]);
  const submitted=!current||(changed&&(current.reviewStatus==='approved'||current.reviewStatus==='rejected'||project.contractSource==='合同内'));
  return {...current,...project,id:current?.id||('ap-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),enabled:!submitted&&current?.reviewStatus==='approved',
    reviewStatus:submitted?'pending':current.reviewStatus};
}
function saveAgencyProject(event){
  event.preventDefault();
  const identity=agencyProjectPageIdentity('saveProject');
  if(!identity)return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const {agency,config}=identity,id=String(data.get('id')||'');
  if(!agencyAllowed(id?'projects:editProject':'projects:addProject'))return;
  const current=config.projects.find(item=>item.id===id&&agencyProjectCategory(agency,item)===identity.category);
  if(id&&(!current||agencyProjectLocked(current)))return;
  const project=readAgencyCatalogFields(form,error,agency,identity.category);if(!project)return;
  project.category=identity.category;
  if(config.projects.some(item=>item.id!==id&&agencyProjectKey(item,agency)===agencyProjectKey(project,agency))){
    error.textContent='该品类下已存在相同的检测项目与检测方法';return;
  }
  const next=agencyProjectRecord(project,current);
  const projects=current?config.projects.map(item=>item.id===id?next:item):[...config.projects,next];
  if(!writeAgencyProjects(config,projects))return;
  showAgencyProjects();
  toast(next.reviewStatus==='pending'?'机构项目已提交审核':'机构项目已保存');
}
function writeAgencyProjects(config,projects){
  const previous=config.projects;
  config.projects=projects;
  if(persistAgencyDirectory())return true;
  config.projects=previous;
  return false;
}
function openAgencyProjectDelete(id){
  const identity=agencyProjectPageIdentity('deleteProject');
  const project=identity?.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  if(!agencyProjectCanDelete(project))return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-delete-title" style="width:460px"><div class="dialoghead"><h2 id="agency-project-delete-title">删除项目</h2><button aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>确定删除「'+esc(project.name)+'」？删除后不可恢复。</p></div><div class="dialogfooter"><button onclick="closeModal()">取消</button><button class="primary" data-id="'+esc(id)+'" onclick="confirmAgencyProjectDelete(this.dataset.id)">确认删除</button></div></section></div>';
}
function confirmAgencyProjectDelete(id){
  const identity=agencyProjectPageIdentity('deleteProject');
  const project=identity?.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  if(!agencyProjectCanDelete(project))return;
  const config=identity.config;
  if(!writeAgencyProjects(config,config.projects.filter(item=>item.id!==id)))return;
  showAgencyProjects();toast('机构项目已删除');
}

function openAgencyProjectImport(){
  if(!agencyProjectPageIdentity('importProject'))return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-import-title" style="width:620px"><div class="dialoghead"><h2 id="agency-project-import-title">批量导入项目</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="importAgencyProjects(event)"><div class="dialogbody"><p>支持同时选择多个 .xlsx 或 .csv 文件，每行填写一个项目。服务品类沿用当前机构，特殊报价填是或否，填是时需填写机构参考报价。</p><button type="button" onclick="downloadAgencyProjectTemplate()">下载导入模板</button><label class="label" for="agency-project-import-files"><span class="required-star" aria-hidden="true">*</span>导入文件</label><input id="agency-project-import-files" name="files" type="file" accept=".xlsx,.csv" multiple required><p class="error project-import-error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary" type="submit">确认导入</button></div></form></section></div>';
}
function agencyProjectImportColumns(){
  return agencyCatalogImportFields.map(([key,label,,required])=>[key,label,required]);
}
function downloadAgencyProjectTemplate(){
  if(!agencyProjectPageIdentity('importProject'))return;
  const header=agencyProjectImportColumns().map(([,label,required])=>label+(required?'（必填）':'')).join(',');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',header,'\r\n'],{type:'text/csv;charset=utf-8'}));
  link.download='机构项目导入模板.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function agencyProjectImportRows(matrix,category,agency){
  const columns=agencyProjectImportColumns();
  const header=(matrix[0]||[]).map(value=>String(value??'').trim().replace(/（必填）$/,''));
  const indexes=columns.map(([,label])=>header.indexOf(label));
  const missing=columns.filter(([, ,required],i)=>required&&indexes[i]===-1);
  if(missing.length)throw Error('缺少字段：'+missing.map(([,label])=>label).join('、'));
  if(matrix.length<2)throw Error('文件没有项目数据');
  const legacyCategory=header.indexOf('服务品类');
  return matrix.slice(1).map((row,i)=>{
    const values=Object.fromEntries(columns.map(([key],n)=>[key,String(row[indexes[n]]??'').trim()]));
    const error={textContent:''};
    const suppliedCategory=String(row[legacyCategory]||'').trim();
    if(suppliedCategory&&suppliedCategory!==category)throw Error('第 '+(i+2)+' 行：服务品类与当前机构不一致');
    if(!['','是','否'].includes(values.specialQuote))throw Error('第 '+(i+2)+' 行：特殊报价请填写是或否');
    values.specialQuote=values.specialQuote==='是';
    values.itemType=values['item-type'];
    const project=validateAgencyCatalogFields(values,error,agency,category);
    if(!project)throw Error('第 '+(i+2)+' 行：'+error.textContent);
    return {project:{...project,category},line:i+2};
  });
}
async function importAgencyProjects(event){
  event.preventDefault();
  const identity=agencyProjectPageIdentity('importProject');
  if(!identity)return;
  const form=event.currentTarget,error=form.querySelector('.error'),submit=form.querySelector('[type="submit"]');
  if(submit.disabled)return;
  const files=[...form.elements.files.files];
  if(!files.length){error.textContent='请选择导入文件';return;}
  submit.disabled=true;error.textContent='';
  const rows=[];
  try{
    for(const file of files){
      try{
        const ext=file.name.split('.').pop().toLowerCase();
        if(ext!=='xlsx'&&ext!=='csv')throw Error('请选择 .xlsx 或 .csv 文件');
        const matrix=ext==='xlsx'?await parseXlsx(file):parseCsv(await file.text());
        for(const row of agencyProjectImportRows(matrix,identity.category,identity.agency))rows.push({...row,file:file.name});
      }catch(cause){throw Error(file.name+'：'+cause.message);}
    }
    const active=agencyProjectPageIdentity('importProject');
    if(!form.isConnected||active?.member!==identity.member||(active.agency!==identity.agency||active.category!==identity.category))return;
    const {agency,config}=identity;
    const known=new Set(config.projects.map(project=>agencyProjectKey(project,agency)));
    for(const {project,line,file} of rows){
      const key=agencyProjectKey(project,agency);
      if(known.has(key))throw Error(file+' 第 '+line+' 行：该品类下存在相同的检测项目与检测方法');
      known.add(key);
    }
    const incoming=rows.map(({project})=>agencyProjectRecord(project,null));
    if(!writeAgencyProjects(config,[...config.projects,...incoming]))return;
    showAgencyProjects();
    toast('已导入 '+incoming.length+' 个项目，均已提交审核');
  }catch(cause){error.textContent=cause.message;}
  finally{submit.disabled=false;}
}
function agencyProjectCanDelete(project){return !!project&&project.reviewStatus!=='pending';}
function agencyProjectLocked(project){
  return project?.reviewStatus==='pending';
}
const agencyProjectReviewLabels={pending:'待审核',approved:'审核通过',rejected:'审核不通过',unneeded:'无需审核'};
function agencyProjectReviewStatus(project){
  return Object.hasOwn(agencyProjectReviewLabels,project.reviewStatus)?project.reviewStatus:'unneeded';
}
function agencyProjectReviewLabel(project){
  return agencyProjectReviewLabels[agencyProjectReviewStatus(project)];
}
const agencyManagementTabs=agencyProjectTabs.filter(([id])=>id!=='rejected');
let agencyManagementTab='all';
let agencyManagementReviewStatus='';
let agencyManagementSource='';
let agencyManagementMethod='';
let agencyManagementName='';
let agencyManagementAgency='';
function showAgencyProjectManagement(tab='all'){
  discardPendingSubtasks();clearDetailImageThumbnails();closeModal();
  portalMode='business';view='agency-project-management';currentId='';
  resetManagementPage('agencyManagement');
  agencyManagementTab=agencyManagementTabs.some(([id])=>id===tab)?tab:'all';
  if(agencyManagementTab==='pending'&&agencyManagementReviewStatus!=='pending')agencyManagementReviewStatus='';
  syncPortalNavigation();syncNotes();renderAgencyProjectManagement();
}
function filterAgencyProjectManagement(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  agencyManagementName=String(data.get('projectName')||'').trim();
  agencyManagementAgency=String(data.get('agency')||'');
  agencyManagementSource=String(data.get('source')||'');
  agencyManagementMethod=String(data.get('method')||'').trim();
  const status=String(data.get('reviewStatus')||'');
  agencyManagementReviewStatus=Object.hasOwn(agencyProjectReviewLabels,status)?status:'';
  if(agencyManagementReviewStatus&&agencyManagementReviewStatus!=='pending')agencyManagementTab='all';
  resetManagementPage('agencyManagement');
  renderAgencyProjectManagement();
}
function resetAgencyProjectManagement(){
  agencyManagementName='';agencyManagementAgency='';agencyManagementReviewStatus='';agencyManagementSource='';agencyManagementMethod='';resetManagementPage('agencyManagement');
  renderAgencyProjectManagement();
}
function agencyProjectColumns(management=false){
  return [
    ['项目名称',p=>p.name],
    ['检测机构',(p,agency)=>agencyProjectAgencyLabel(agency,p)],
    ['项目类型',p=>p.itemType],
    ['检测方法',p=>p.method],
    ['判定依据 / 限值',p=>p.limit],
    ['项目来源',p=>p.contractSource],
    ['项目备注',p=>p.remark],
    ['项目计算公式',p=>p.calculationFormula],
    ...(!management?[['检测类型',p=>p.detectionType]]:[]),
    ['检测周期（天）',p=>p.cycleDays],
    ['是否为固定单价',p=>p.fixedPrice],
    ['机构公开价（元）',p=>p.publicPrice==null?'':Number(p.publicPrice).toFixed(2)],
    ['机构参考报价（元）',p=>p.price==null?'':Number(p.price).toFixed(2)],
    ['特殊报价',p=>p.publicPrice==null?'':p.specialQuote?'是':'否'],
    ...(management?[['合同折扣',(p,agency)=>agencyCatalogDiscountLabel(agencyCatalogDiscount(agency,agencyProjectCategory(agency,p))*10)]]:[]),
    ['实际折扣',p=>agencyCatalogDiscountLabel(p.actualDiscount)],
    ['审核状态',agencyProjectReviewLabel]
  ];
}
function agencyProjectTableHTML(rows,actions,management=false){
  const columns=agencyProjectColumns(management);
  const headings=(management?'<th scope="col">选择</th>':'')+columns.map(([label])=>'<th scope="col">'+esc(label)+'</th>').join('')+'<th scope="col">操作</th>';
  const entries=rows.map(({agency,project})=>{
    const cells=columns.map(([,value])=>'<td>'+esc(value(project,agency)??'')+'</td>').join('');
    const selection=management?'<td><input type="checkbox" name="reviewProject" value="'+esc(JSON.stringify([agency,project.id]))+'" aria-label="选择'+esc(project.name)+'"></td>':'';
    return '<tr>'+selection+cells+'<td>'+actions({agency,project})+'</td></tr>';
  }).join('');
  return '<div class="tablewrap"><table class="project-management-table"><thead><tr>'+headings+'</tr></thead><tbody>'+(entries||'<tr><td class="empty" colspan="'+(columns.length+(management?2:1))+'">暂无符合条件的项目</td></tr>')+'</tbody></table></div>';
}
function renderAgencyProjectManagement(){
  const agencies=Object.keys(agencyDirectory);
  const keyword=agencyManagementName.toLowerCase();
  const allProjects=agencies.flatMap(agency=>(agencyDirectory[agency].projects||[]).map(project=>({agency,project})));
  const rows=allProjects
    .filter(({agency,project})=>(!agencyManagementAgency||agencyProjectAgencyLabel(agency,project)===agencyManagementAgency)
      && (!keyword||project.name.toLowerCase().includes(keyword))
      && (!agencyManagementReviewStatus||agencyProjectReviewStatus(project)===agencyManagementReviewStatus)
      && (!agencyManagementSource||(project.contractSource||'unset')===agencyManagementSource)
      && (!agencyManagementMethod||String(project.method||'').toLowerCase().includes(agencyManagementMethod.toLowerCase())));
  const page=managementPage(rows.filter(({project})=>agencyProjectStatusMatches(project,agencyManagementTab)),'agencyManagement',renderAgencyProjectManagement);
  const table=agencyProjectTableHTML(page.rows,({agency,project})=>{
    const decision=project.reviewStatus==='pending'
      ? '<div class="actions project-review-actions" data-agency="'+esc(agency)+'" data-id="'+esc(project.id)+'"><button type="button" class="link" onclick="reviewAgencyProject(this.parentElement.dataset,true)">审核通过</button><button type="button" class="link" onclick="reviewAgencyProject(this.parentElement.dataset,false)">审核不通过</button></div>' : '';
    const key=esc(JSON.stringify([agency,project.id]));

    const source='<button type="button" class="link" data-project="'+key+'" onclick="openAgencySourceEditor([this.dataset.project])">调整项目来源</button>';
    return decision+source;
  },true);
  const agencyNames=[...new Set(allProjects.map(({agency,project})=>agencyProjectAgencyLabel(agency,project)))];
  const options=agencyNames.map(agency=>'<option value="'+esc(agency)+'"'+(agency===agencyManagementAgency?' selected':'')+'>'+esc(agency)+'</option>').join('');
  const tabs=agencyProjectStatusTabs(rows,agencyManagementTab,'showAgencyProjectManagement',agencyManagementTabs);
  const reviewOptions=Object.entries(agencyProjectReviewLabels).map(([value,label])=>'<option value="'+value+'"'+(value===agencyManagementReviewStatus?' selected':'')+'>'+label+'</option>').join('');
  const sourceOptions=[['合同内','合同内'],['合同外','合同外'],['unset','未填写']].map(([value,label])=>'<option value="'+value+'"'+(value===agencyManagementSource?' selected':'')+'>'+label+'</option>').join('');
  const reviewButtons=agencyManagementTab==='pending'?'<button class="primary" type="submit" value="approved">批量审核通过</button><button type="submit" value="rejected">批量审核不通过</button>':'';
  const reviewTable='<form onsubmit="reviewAgencyProjectsBatch(event)"><div class="toolbar"><label><input type="checkbox" onchange="selectAgencyProjectReviews(this)">全选当前页</label>'+reviewButtons+'<button type="button" onclick="openAgencySourceEditor(selectedAgencyManagementProjects(this.form))">批量调整项目来源</button><button type="button" onclick="exportAgencyManagementProjects(this.form)">批量导出</button><span class="error" role="alert"></span></div>'+table+'</form>';
  document.getElementById('app').innerHTML='<h1>机构项目管理</h1><form class="project-management-filters" onsubmit="filterAgencyProjectManagement(event)"><label>项目名称<input name="projectName" value="'+esc(agencyManagementName)+'" placeholder="输入项目名称"></label><label>检测机构<select name="agency"><option value="">全部机构</option>'+options+'</select></label><label>审核状态<select name="reviewStatus"><option value="">全部状态</option>'+reviewOptions+'</select></label><label>项目来源<select name="source"><option value="">全部来源</option>'+sourceOptions+'</select></label><label>检测方法<input name="method" value="'+esc(agencyManagementMethod)+'" placeholder="输入检测方法"></label><button class="primary">查询</button><button type="button" onclick="resetAgencyProjectManagement()">重置</button></form><div class="tabs">'+tabs+'</div>'+reviewTable+page.footer;
}
function selectAgencyProjectReviews(input){
  for(const checkbox of input.form.querySelectorAll('[name="reviewProject"]'))checkbox.checked=input.checked;
}
function selectedAgencyManagementProjects(form){
  return new FormData(form).getAll('reviewProject');
}
function agencyManagementProjectRows(keys){
  return [...new Set(keys)].map(key=>{
    const [agency,id]=JSON.parse(key);
    return {agency,project:agencyDirectory[agency]?.projects.find(item=>item.id===id)};
  });
}
function exportAgencyManagementProjects(form){
  if(view!=='agency-project-management')return;
  const rows=agencyManagementProjectRows(selectedAgencyManagementProjects(form));
  if(!rows.length||rows.some(({project})=>!project)){form.querySelector('.error').textContent='请选择要导出的项目';return;}
  const columns=agencyProjectColumns(true);
  const csv=[columns.map(([label])=>label),...rows.map(({agency,project})=>columns.map(([,value])=>value(project,agency)))];
  downloadExportBlob(new Blob(['\uFEFF'+csv.map(row=>row.map(exportCsvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'机构项目数据.csv');
  form.querySelector('.error').textContent='';
}
function openAgencySourceEditor(keys){
  if(view!=='agency-project-management')return;
  const rows=agencyManagementProjectRows(keys);
  if(!rows.length||rows.some(({project})=>!project)){
    const error=document.querySelector('#app form[onsubmit="reviewAgencyProjectsBatch(event)"] .error');
    if(error)error.textContent='请选择要调整项目来源的项目';
    return;
  }
  const title=rows.length===1?'调整项目来源':'批量调整项目来源';
  const current=rows.length===1?(rows[0].project.contractSource||'unset'):'';
  const options=[['','请选择'],['合同内','合同内'],['合同外','合同外'],['unset','未填写']].map(([value,label])=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>').join('');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-source-title" style="width:480px"><div class="dialoghead"><h2 id="agency-source-title">'+title+'</h2><button type="button" onclick="closeModal()" aria-label="关闭弹窗">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyProjectSources(event)"><div class="dialogbody"><p>已选择 '+rows.length+' 个项目</p>'+keys.map(key=>'<input type="hidden" name="project" value="'+esc(key)+'">').join('')+'<label class="label">项目来源<select name="source" required style="width:100%">'+options+'</select></label><p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存</button></div></form></section></div>';
}
function saveAgencyProjectSources(event){
  event.preventDefault();
  if(view!=='agency-project-management')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const source=data.get('source'),rows=agencyManagementProjectRows(data.getAll('project'));
  if(!['合同内','合同外','unset'].includes(source)){error.textContent='请选择项目来源';return;}
  if(!rows.length||rows.some(({project})=>!project)){error.textContent='项目已变化，请重新选择';return;}
  const previous=rows.map(({project})=>project.contractSource);
  rows.forEach(({project})=>{project.contractSource=source==='unset'?'':source;});
  if(!persistAgencyDirectory()){rows.forEach(({project},i)=>{project.contractSource=previous[i];});return;}
  closeModal();renderAgencyProjectManagement();
  toast('已更新 '+rows.length+' 个项目的来源');
}
function reviewAgencyProjectsBatch(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const selected=data.getAll('reviewProject').map(value=>JSON.parse(value));
  if(!selected.length){error.textContent='请先勾选待审核项目';return;}
  const decision=event.submitter?.value;
  if(!['approved','rejected'].includes(decision)){error.textContent='请选择审核结果';return;}
  applyAgencyProjectReview(selected,decision==='approved');
}
function reviewAgencyProject({agency,id},approved){
  applyAgencyProjectReview([[agency,id]],approved);
}
function applyAgencyProjectReview(selected,approved){
  if(portalMode!=='business'||view!=='agency-project-management')return;
  const projects=[...new Set(selected.map(([agency,id])=>agencyDirectory[agency]?.projects.find(item=>item.id===id)))];
  if(!projects.length||projects.some(project=>project?.reviewStatus!=='pending')){
    renderAgencyProjectManagement();toast('项目状态已变化，请重新选择待审核项目');return;
  }
  const previous=projects.map(project=>project.enabled);
  for(const project of projects){
    project.reviewStatus=approved?'approved':'rejected';project.enabled=approved;
  }
  if(!persistAgencyDirectory()){
    projects.forEach((project,i)=>{project.reviewStatus='pending';project.enabled=previous[i];});
    return;
  }
  renderAgencyProjectManagement();
  toast(approved?'已通过 '+projects.length+' 个项目，可在任务详情中选用':'已标记 '+projects.length+' 个项目审核不通过');
}
function agencyButtonAllowed(button){
  const handler=button.getAttribute('onclick')||'';
  const name=handler.match(/^\s*(\w+)\(/)?.[1];
  if(!name||agencyNavigationHandlers.has(name))return true;
  const page=view==='detail'?'taskDetail':tabFilter;
  if(agencyViewHandlers.has(name))return agencyAllowed(page);
  if(name==='searchList'||name==='clearSearch')return AGENCY_TABS.includes(page)&&agencyAllowed(page);
  let action=agencyHandlerActions.get(name);
  if(name==='openBatchAcceptance')action=agencyBatchActions[handler.match(/openBatchAcceptance\('([^']+)'\)/)?.[1]];
  if(name==='applyBatchAcceptance')action=agencyBatchActions[batchAction];
  if(action==='detail'&&!agencyAllowed('taskDetail'))return false;
  if(agencyIdentity()?.member.role==='platform')return action==='detail'&&agencyAllowed(agencyButtonKey(page,action));
  if((page==='全部任务'||page==='taskDetail')&&acceptanceButtons.includes(action)){
    return agencyAllowed(page)&&agencyGranted(agencyButtonKey('确认接单中',action));
  }
  if(page==='全部任务'&&reportButtons.includes(action)){
    return agencyAllowed(page)&&agencyGranted(agencyButtonKey('已进单',action));
  }
  return action?agencyAllowed(agencyButtonKey(page,action)):agencyIdentity()?.member.role==='admin';
}
function refreshAgencyButtons(){
  if(portalMode!=='agency'||view==='agency-page')return;
  for(const button of document.querySelectorAll('#app button[onclick],#modal button[onclick]'))button.classList.toggle('agency-permission-hidden',!agencyButtonAllowed(button));
  if(view==='detail'){
    const canSaveMain=agencyButtonAllowed({getAttribute:()=> 'saveMainTaskInfo()'}), canSaveSub=agencyButtonAllowed({getAttribute:()=> 'saveSubtask()'});
    for(const field of document.querySelectorAll('#app input,#app select,#app textarea')){
      if(!(field.closest('[data-subtask]')?canSaveSub:canSaveMain))field.disabled=true;
    }
  }
}
const agencyPermissionObserver=new MutationObserver(refreshAgencyButtons);
for(const id of ['app','modal'])agencyPermissionObserver.observe(document.getElementById(id),{subtree:true,childList:true});
const agencyAccountMenu=document.getElementById('agency-account-menu');
document.addEventListener('click',event=>{
  if(agencyAccountMenu.open&&!agencyAccountMenu.contains(event.target))agencyAccountMenu.open=false;
});
agencyAccountMenu.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!agencyAccountMenu.open)return;
  agencyAccountMenu.open=false;
  agencyAccountMenu.querySelector('summary').focus();
});
document.addEventListener('click',event=>{
  if(portalMode!=='agency'||view==='agency-page')return;
  const button=event.target.closest('#app button[onclick],#modal button[onclick]');
  if(button&&!agencyButtonAllowed(button)){event.preventDefault();event.stopImmediatePropagation();}
},true);
window.addEventListener('storage',event=>{
  if(event.key!==agencyAccessKey||!event.newValue)return;
  try{
    const latest=JSON.parse(event.newValue);
    if(!latest||typeof latest!=='object'||Array.isArray(latest))return;
    agencyDirectory=latest;
  }catch(error){return;}
  if(portalMode==='agency'&&agencyPhone&&findAgencyAccount(agencyPhone)?.member.status==='deleted')logoutAgency();
});
syncPortalNavigation();
