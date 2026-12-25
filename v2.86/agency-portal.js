const AGENCY_TABS=['全部任务','确认接单中','已进单'];
const AGENCY_ACTIONS={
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
  saveMember:['保存成员','','manageMembers'],
  detail:['详情 / 修改','openDetail','edit'],
  addMember:['添加新成员','','manageMembers'],
  editMember:['编辑','','manageMembers'],
  deleteMember:['删除成员','','manageMembers'],
  addProject:['新增项目','','manageProjects'],
  editProject:['编辑','','manageProjects'],
  saveProject:['保存项目','','manageProjects'],
  importProject:['批量导入项目','','manageProjects'],
  deleteProject:['删除项目','','manageProjects']
};
const acceptanceButtons=['accept','reject','sample','sampleFail','check','checkFail'];
const reportButtons=['report','saveReport','deleteReport'];
const AGENCY_PERMISSION_PAGES=[
  {id:'全部任务',title:'抽检立项-机构 / 全部任务',buttons:['deleteSub']},
  {id:'确认接单中',title:'抽检立项-机构 / 确认接单中',buttons:['detail','deleteSub',...acceptanceButtons,'batch','batchAccept','batchReject','batchSample','batchSampleFail','batchCheck','batchCheckFail','import','export']},
  {id:'已进单',title:'抽检立项-机构 / 已进单',buttons:['detail','check','return',...reportButtons,'batchReport']},
  {id:'taskDetail',title:'抽检立项-机构 / 任务详情',buttons:['saveMain','saveSub','addSub','deleteSub','attachment','removeAttachment','addAgencyProject','editAgencyProject','deleteAgencyProject','samplingImage']},
  {id:'permissions',title:'权限管理',buttons:['addMember','editMember','saveMember','deleteMember']},
  {id:'projects',title:'机构项目',buttons:['addProject','editProject','saveProject','importProject','deleteProject']}
];
const agencyHandlerActions=new Map(Object.entries(AGENCY_ACTIONS).flatMap(([id,[,handlers]])=>handlers.split(' ').filter(Boolean).map(handler=>[handler,id])));
const agencyBatchActions={'确认接单':'batchAccept','拒绝接单':'batchReject','采样成功':'batchSample','采样失败':'batchSampleFail','核样成功':'batchCheck','核样失败':'batchCheckFail'};
function agencyButtonKey(page,action){return page+':'+action;}
const agencyRightLabels=new Map(AGENCY_PERMISSION_PAGES.flatMap(({id,buttons})=>[[id,'查看页面'],...buttons.map(action=>[agencyButtonKey(id,action),AGENCY_ACTIONS[action][0]])]));
const agencyNavigationHandlers=new Set('closeModal showList filterTab goToPage toggleTask toggleMultiFilterOption toggleBasicInfo toggleMainTaskInfo toggleSubtaskDetails'.split(' '));
const agencyViewHandlers=new Set(['copyCode','previewReport','previewReturnedReport','previewSamplingOrderImage','previewSampleFailureImage']);
const agencyAccessKey='sampling-agency-directory-v1-v286';
const agencySessionKey='sampling-agency-phone-v1-v286';
const agencyDemo=[
  ['通标标准技术服务有限公司','13800001001','13800001002'],
  ['华测检测认证集团股份有限公司','13800002001','13800002002']
];
const platformAdmin={phone:'13800000001',name:'平台管理员 admin',role:'platform',rights:[]};
const systemAgencyRole={name:'系统管理员',rights:new Set(agencyRightLabels.keys())};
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
if(backfillAgencyMemberCreationFields(agencyDirectory,new Date().toISOString()))persistAgencyDirectory();

function backfillAgencyMemberCreationFields(directory,recordedAt){
  let changed=false;
  for(const config of Object.values(directory)){
    for(const member of config.members){
      if(!member.createdAt){
        member.createdAt=recordedAt;
        changed=true;
      }
      if(!member.createdByName&&!member.createdByPhone){
        member.createdByName='admin';
        member.createdByPhone=platformAdmin.phone;
        changed=true;
      }else if(member.createdByPhone===platformAdmin.phone&&member.createdByName===platformAdmin.name){
        member.createdByName='admin';
        changed=true;
      }
    }
  }
  return changed;
}
function agencyMemberCanLogin(member){
  const changingPhone=member.pendingApproval?.phone&&member.pendingApproval.phone!==member.phone;
  return !changingPhone&&(!member.status||member.status==='active');
}
function agencyMemberStatusLabel(member){
  if(member.status==='deleted')return '已删除';
  if(member.pendingApproval)return '待审核';
  if(member.status==='rejected')return '审核不通过';
  return '已启用';
}
function agencyAuthorizationField(previous,required=true){
  return '<label><span>'+(required?'<span class="required-star" aria-hidden="true">*</span>':'')+'授权文件图片</span><input type="file" name="authorizationImage" accept=".jpg,.jpeg,.png" onchange="validateAgencyImage(this)"'+(previous||!required?'':' required')+'></label>'
    +(previous?agencyAuthorizationPreview(previous):'');
}
function agencyAuthorizationPreview(image){
  return image?'<button type="button" class="link" data-image="'+esc(image.id)+'" onclick="previewAgencyAuthorization(this.dataset.image)">查看授权图片</button>':'';
}
async function previewAgencyAuthorization(id){
  const preview=window.open('','_blank');
  if(!preview){toast('浏览器阻止了预览窗口');return;}
  try{
    const blob=await loadReportBlob(id);
    if(!blob)throw Error('Missing image');
    const url=URL.createObjectURL(blob);
    preview.location.href=url;
    setTimeout(()=>URL.revokeObjectURL(url),300000);
  }catch(error){preview.close();toast('无法读取授权图片');}
}
function agencyImageError(file){
  if(!/\.(jpe?g|png)$/i.test(file.name)||!/^image\/(png|jpeg)$/i.test(file.type))return '不符合上传格式。';
  return file.size>10*1024*1024?'授权图片大小不可超过10M。':'';
}
function validateAgencyImage(input){
  const error=input.form.querySelector('.error');
  error.textContent=input.files.length?agencyImageError(input.files[0]):'';
  if(error.textContent)input.value='';
}
async function uploadAgencyAuthorization(form,file,previous){
  const error=form.querySelector('.error');
  if(!file?.size){
    if(previous)return previous;
    error.textContent='请上传授权文件图片';return null;
  }
  const problem=agencyImageError(file);
  if(problem){error.textContent=problem;return null;}
  const submit=form.querySelector('button.primary'),id=newReportId();
  if(submit.disabled)return null;
  submit.disabled=true;
  try{
    if(previous&&await sameAgencyAuthorization(file,previous))return previous;
    await saveReportBlobs([{id,file}]);
    return {id,name:file.name};
  }catch(cause){error.textContent='授权图片保存失败';return null;}
  finally{submit.disabled=false;}
}
async function sameAgencyAuthorization(file,previous){
  try{
    const stored=await loadReportBlob(previous.id);
    if(!stored||stored.size!==file.size)return false;
    const [original,current]=await Promise.all([stored.arrayBuffer(),file.arrayBuffer()]);
    const proposed=new Uint8Array(current);
    return new Uint8Array(original).every((byte,index)=>byte===proposed[index]);
  }catch(error){return false;}
}
function discardAgencyAuthorization(image,previous){
  if(image&&image!==previous)removeReportBlobs([image.id]).catch(()=>{});
}
function agencyIdentity(phone=agencyPhone){
  const identity=findAgencyAccount(phone);
  return identity&&agencyMemberCanLogin(identity.member)?identity:null;
}
function findAgencyAccount(phone){
  if(phone===platformAdmin.phone||phone==='admin')return {member:platformAdmin};
  let fallback=null;
  for(const [agency,config] of Object.entries(agencyDirectory)){
    for(const member of config.members){
      if(member.phone!==phone)continue;
      const match={agency,config,member};
      if(agencyMemberCanLogin(member))return match;
      if(!fallback||fallback.member.status==='deleted')fallback=match;
    }
  }
  return fallback;
}
function agencyMemberCreationFields(){
  const actor=portalMode==='agency'?agencyIdentity()?.member:null;
  return {createdAt:new Date().toISOString(),createdByName:actor?.role==='platform'?'admin':actor?.name||(portalMode==='business'?currentOperator:''),
    createdByPhone:actor?.phone||''};
}
function agencyMemberKey(member){return member.id||member.phone;}
const duplicateAgencyMemberPhoneMessage='手机号已存在，请核对。';
function agencyEnabledPhoneTaken(phone,ignoreMember,includePending=false){
  return phone===platformAdmin.phone||Object.values(agencyDirectory).some(config=>config.members.some(member=>{
    if(member===ignoreMember||member.status==='deleted')return false;
    if(member.phone===phone&&(!member.status||member.status==='active'||(includePending&&member.status==='pending')))return true;
    return includePending&&member.pendingApproval?.phone===phone;
  }));
}
function checkAgencyMemberPhone(input){
  input.value=input.value.replace(/\D/g,'').slice(0,11);
  const form=input.form,error=form.querySelector('.error');
  const key=form.elements.originalMember?.value;
  const current=key?agencyManager()?.config.members.find(item=>agencyMemberKey(item)===key):null;
  const phone=input.value.trim();
  const duplicate=/^1\d{10}$/.test(phone)&&agencyEnabledPhoneTaken(phone,current,true);
  input.setCustomValidity(duplicate?duplicateAgencyMemberPhoneMessage:'');
  if(duplicate||error.textContent===duplicateAgencyMemberPhoneMessage)error.textContent=duplicate?duplicateAgencyMemberPhoneMessage:'';
}
function agencyMemberPhoneTaken(phone,ignoreMember){
  return agencyEnabledPhoneTaken(phone,ignoreMember,true);
}
function agencyMemberCategory(agency,member){
  return member.category||agencyDirectory[agency]?.roles?.find(role=>role.id===member.roleId)?.category||agencyProjectCategories(agency)[0];
}
const agencyAdministratorLimit=5;
const agencyAdministratorLimitMessage='该机构最多支持 5 名管理员';
function inspectionAgencyAdmins(agency,category){
  return (agencyDirectory[agency]?.members||[]).filter(member=>
    member.role==='admin'&&member.status!=='deleted'&&agencyMemberCategory(agency,member)===category);
}
function agencyAdministratorLimitReached(agency,category){
  return inspectionAgencyAdmins(agency,category).length>=agencyAdministratorLimit;
}
function agencyAdministratorLimitAttributes(agency,category){
  return agencyAdministratorLimitReached(agency,category)?' disabled title="'+agencyAdministratorLimitMessage+'"':'';
}
function agencyScopedRoles(config,category){
  return (config?.roles||[]).filter(role=>role.category===category&&!role.deletedAt&&role.status!=='deleted'
    &&role.name.trim().normalize('NFKC')!==systemAgencyRole.name);
}
function agencyCanAssignRole(role){
  return role.rights.every(right=>!agencyRightLabels.has(right)||agencyGranted(right));
}
function agencyMemberRights({agency,config,member}){
  if(!member.roleId)return member.rights||[];
  const role=agencyScopedRoles(config,agencyMemberCategory(agency,member)).find(item=>item.id===member.roleId);
  return role?.rights||[];
}
function agencyGranted(right){
  const identity=agencyIdentity();
  return !!(identity&&(['admin','platform'].includes(identity.member.role)?systemAgencyRole.rights.has(right):agencyMemberRights(identity).includes(right)));
}
function agencyAllowed(right){
  if(!agencyRightLabels.has(right))return false;
  const page=right.includes(':')?right.split(':')[0]:'';
  return agencyGranted(right)&&(!page||agencyGranted(page));
}
function agencyVisibleTabs(){return AGENCY_TABS.filter(agencyAllowed);}
function agencyManager(){
  const identity=agencyManagedIdentity();
  return portalMode==='agency'&&identity&&agencyAllowed('permissions')?identity:null;
}
function agencyScopes(identity){
  const platform=identity.member.role==='platform';
  const agencies=platform?Object.keys(agencyDirectory):[identity.agency];
  return agencies.flatMap(agency=>{
    const categories=platform?agencyProjectCategories(agency):[agencyMemberCategory(agency,identity.member)];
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
  selectedAgency=scope.agency;selectedCategory=scope.category;clearAgencyProjectFilters();
  resetManagementPage('permissions');resetManagementPage('agencyProjects');
  if(agencyPage==='permissions')showAgencyPermissions();else showAgencyProjects();
}
function agencyTaskVisible(t){
  const member=agencyIdentity();
  if(!t||!member||!(t.dispatchedAt||t.subs.some(s=>s.sent)))return false;
  return member.member.role==='platform'||(t.agency===member.agency&&productCategoryGroup(t)===agencyMemberCategory(member.agency,member.member));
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
function limitAgencyInput(input,max,message,compact=false){
  const value=input.value.replace(/[^\p{Script=Han}a-zA-Z0-9\p{P}\p{S}\s]/gu,'');
  const chars=Array.from(compact?value.replace(/[\s（）]/g,''):value);
  if(chars.length>max)toast(message||('输入超'+max+'字。'));
  input.value=chars.slice(0,max).join('');
}
function agencyLoginProblem(phone){
  if(!/^1\d{10}$/.test(phone))return '请输入首位为1的11位手机号。';
  const account=findAgencyAccount(phone);
  if(account?.member.status==='deleted'&&!agencyEnabledPhoneTaken(phone,null,true))return '该成员已删除，无法登录。';
  if(!account||!agencyMemberCanLogin(account.member))return '手机号未获机构授权。';
  return '';
}
function showAgencyLogin(){
  const examples=agencyDemo.map(([agency,admin,member])=>'<p>'+esc(agency)+'<br>管理员 '+admin+' · 成员 '+member+'</p>').join('');
  renderAgencyPage('login',`<div class="agency-login-page">
    <div class="agency-login-landscape" aria-hidden="true"><img src="./agency-login-landscape.png" alt=""></div>
    <section class="agency-login" aria-labelledby="agency-login-title">
      <header class="agency-login-header"><strong>与辉同行</strong><span>抽检机构端</span></header>
      <h1 id="agency-login-title">手机号授权登录</h1>
      <form class="agency-form" novalidate onsubmit="loginAgency(event)">
        <label for="agency-login-phone">手机号</label>
        <input id="agency-login-phone" name="phone" type="tel" inputmode="numeric" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,11)" autocomplete="username" placeholder="请输入手机号" required>
        <label for="agency-login-code">验证码</label>
        <div class="agency-login-code"><input id="agency-login-code" name="code" inputmode="numeric" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,6)" autocomplete="one-time-code" placeholder="请输入 6 位验证码" required><button type="button" onclick="showAgencyDemoCode(this.form)">获取验证码</button></div>
        <p class="agency-login-code-status" role="status" hidden></p>
        <label class="agency-inline"><input name="consent" type="checkbox" required>同意使用手机号识别机构和成员身份</label>
        <label class="agency-inline"><input name="acceptPolicies" type="checkbox" required>阅读并接受与辉同行用户协议和隐私政策</label>
        <p class="error" role="alert"></p>
        <button class="primary">授权登录</button>
      </form>
      <details class="agency-examples"><summary>演示账号与验证码</summary><p>平台管理员手机号 ${platformAdmin.phone}</p>${examples}</details>
    </section>
  </div>`);
}
function showAgencyDemoCode(form){
  const phone=form.elements.phone.value.trim();
  const feedback=form.querySelector('.agency-login-code-status');
  const problem=agencyLoginProblem(phone);
  form.querySelector('.error').textContent=problem;
  feedback.hidden=!!problem;
  if(problem){form.elements.phone.focus();return;}
  form.challenge={phone,code:String(Math.floor(100000+Math.random()*900000)),expires:Date.now()+300000};
  feedback.textContent='演示验证码 '+form.challenge.code+'，5分钟内有效。';
  form.elements.code.focus();
}
function loginAgency(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),phone=form.elements.phone.value;
  const error=form.querySelector('.error'),problem=agencyLoginProblem(phone);
  if(problem){error.textContent=problem;return;}
  if(!data.has('consent')||!data.has('acceptPolicies')){error.textContent='请阅读并接受相关内容。';return;}
  const challenge=form.challenge;
  if(challenge?.phone!==phone||challenge.expires<=Date.now()||data.get('code')!==challenge.code){
    error.textContent='验证码错误或已失效。';return;
  }
  form.challenge=null;
  agencyPhone=phone;
  if(!agencyVisibleTabs().length&&!agencyAllowed('permissions')&&!agencyAllowed('projects')){
    agencyPhone='';error.textContent='请联系本机构管理员授权页面。';return;
  }
  selectedAgency='';selectedCategory='';clearAgencyProjectFilters();
  try{sessionStorage.setItem(agencySessionKey,agencyPhone);}catch(e){}
  showAgencyList();
}
function logoutAgency(){
  agencyPhone='';
  try{sessionStorage.removeItem(agencySessionKey);}catch(e){}
  showAgencyLogin();
}
function agencyField(label,name,value='',extra=''){
  return '<label><span>'+(/\brequired\b/.test(extra)?'<span class="required-star" aria-hidden="true">*</span>':'')+label+'</span><input name="'+name+'" value="'+esc(value)+'" '+extra+'></label>';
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
function showAgencyPermissions(selectedMember=''){
  const identity=agencyManagedIdentity();
  if(portalMode!=='agency'||!identity||!agencyAllowed('permissions'))return;
  const manager=agencyManager();
  const {config,member,category}=identity;
  const members=config.members.filter(item=>item.status!=='deleted'&&agencyMemberCategory(identity.agency,item)===category);
  const platform=member.role==='platform';
  const canAdd=!!manager&&agencyAllowed('permissions:addMember');
  const editable=manager&&agencyAllowed('permissions:editMember')?members.filter(item=>!item.pendingApproval&&item.role!=='admin'):[];
  const chosen=editable.find(item=>agencyMemberKey(item)===selectedMember);
  const canSave=agencyAllowed('permissions:saveMember');
  const roles=agencyScopedRoles(config,category);
  const page=managementPage(members,'permissions',()=>showAgencyPermissions(selectedMember));
  const list=page.rows.map(item=>{
    const phone=esc(item.phone),key=esc(agencyMemberKey(item)),deleted=item.status==='deleted';
    const edit=editable.includes(item)?'<button type="button" class="link" data-member="'+key+'" onclick="showAgencyPermissions(this.dataset.member)">编辑</button>':'';
    const action=deleted?'恢复成员':'删除成员';
    const statusButton=canChangeAgencyMemberStatus(manager,item,deleted)
      ?'<button type="button" class="link" data-member="'+key+'" onclick="openAgencyMemberStatus(this.dataset.member,'+deleted+')">'+action+'</button>':'';
    return '<tr><td>'+esc(item.name)+'</td><td>'+phone+'</td><td>'+esc(roles.find(role=>role.id===item.roleId)?.name||agencyRoleNames[item.role])+'</td><td>'+agencyMemberStatusLabel(item)+(item.status==='active'&&item.reviewStatus==='rejected'?'（修改审核不通过）':'')+'</td><td>'+agencyAuthorizationPreview(item.pendingApproval?.authorizationImage||item.authorizationImage)+'</td><td>'+esc(item.reviewStatus==='rejected'?item.reviewRemark||'':'')+'</td><td><div class="actions project-review-actions">'+edit+statusButton+'</div></td></tr>';
  }).join('');
  const roleOptionsHTML=roles.map(role=>'<option value="'+esc(role.id)+'"'+(chosen?.roleId===role.id?' selected':'')+(agencyCanAssignRole(role)?'':' disabled')+'>'+esc(role.name)+'</option>').join('');
  const binding='<label><span><span class="required-star" aria-hidden="true">*</span>权限角色</span><select name="roleId" required><option value="">请选择角色</option>'+roleOptionsHTML+'</select></label>';
  const systemRoleRow='<tr><td>'+systemAgencyRole.name+'</td><td>全部页面及操作权限</td></tr>';
  const roleRows=roles.map(role=>{
    const id=esc(role.id),bound=config.members.some(item=>item.status!=='deleted'&&(item.roleId===role.id||item.pendingApproval?.roleId===role.id));
    return '<tr><td>'+esc(role.name)+'</td><td><div class="actions project-review-actions"><button type="button" class="link" data-role="'+id+'" onclick="openAgencyRoleEditor(this.dataset.role)">编辑权限</button><button type="button" class="link" data-role="'+id+'" onclick="openAgencyRoleDelete(this.dataset.role)"'+(bound?' disabled title="角色已绑定成员"':'')+'>删除角色</button></div></td></tr>';
  }).join('');
  const roleSettings=manager&&['admin','platform'].includes(member.role)?'<section class="agency-card"><h2>角色设置</h2><div class="toolbar"><button type="button" class="primary" onclick="openAgencyRoleEditor()"'+(roles.length>=10?' disabled':'')+'>新增角色</button></div><table><thead><tr><th>角色名称</th><th>操作</th></tr></thead><tbody>'+systemRoleRow+roleRows+'</tbody></table></section>':'';
  renderAgencyPage('permissions','<h1>权限管理</h1>'+agencyScopeHTML(identity)+roleSettings+'<div class="agency-grid"><section class="agency-card"><h2>机构成员</h2><table><thead><tr><th>姓名</th><th>手机号</th><th>角色</th><th>状态</th><th>授权文件图片</th><th>审核备注</th><th>操作</th></tr></thead><tbody>'+(list||'<tr><td class="empty" colspan="7">暂无机构成员</td></tr>')+'</tbody></table>'+page.footer+'</section>'+(chosen||canAdd?'<section class="agency-card"><h2>'+(chosen?'编辑成员':'添加登录成员')+'</h2><form class="agency-form" onsubmit="saveAgencyMember(event)">'+agencyField('姓名','name',chosen?.name,'required oninput="limitAgencyInput(this,20,&quot;请输入不超过20字的姓名。&quot;)"')+agencyField('手机号','phone',chosen?.phone,'type="tel" inputmode="numeric" maxlength="11" required oninput="checkAgencyMemberPhone(this)"')+(chosen?'<input type="hidden" name="originalMember" value="'+esc(agencyMemberKey(chosen))+'">':'')+binding+agencyAuthorizationField(chosen?.authorizationImage,!chosen)+'<p class="error" role="alert"></p><div>'+(canSave?'<button class="primary">'+(chosen?'保存修改':'提交审核')+'</button>':'')+' '+(chosen?'<button type="button" onclick="showAgencyPermissions()">取消编辑</button>':'')+'</div></form></section>':'')+'</div>');
}
function canChangeAgencyMemberStatus(manager,member,restore){
  if(!manager||!member||manager.member.phone===member.phone||member.role==='admin'||restore)return false;
  if(agencyMemberCategory(manager.agency,member)!==manager.category)return false;
  return member.status!=='deleted'&&agencyAllowed('permissions:deleteMember');
}
function openAgencyMemberStatus(key,restore){
  const manager=agencyManager(),member=manager?.config.members.find(item=>agencyMemberKey(item)===key);
  if(agencyPage!=='permissions'||!canChangeAgencyMemberStatus(manager,member,restore))return;
  const title='删除成员';
  const message='确定删除成员「'+esc(member.name)+'」吗？删除后该成员无法登录。';
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-member-status-title" style="width:480px"><div class="dialoghead"><h2 id="agency-member-status-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>'+message+'</p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button type="button" class="primary" data-member="'+esc(key)+'" onclick="confirmAgencyMemberStatus(this.dataset.member,'+restore+')">'+(restore?'确认恢复':'确认删除')+'</button></div></section></div>';
}
function confirmAgencyMemberStatus(key,restore){
  const manager=agencyManager(),member=manager?.config.members.find(item=>agencyMemberKey(item)===key);
  if(agencyPage!=='permissions'||!canChangeAgencyMemberStatus(manager,member,restore))return;
  const previous=member.status;
  const previousApproval=member.pendingApproval;
  member.status='deleted';
  delete member.pendingApproval;
  if(!persistAgencyDirectory()){
    if(previousApproval)member.pendingApproval=previousApproval;
    if(previous===undefined)delete member.status;else member.status=previous;
    return;
  }
  showAgencyPermissions();
  toast('成员已删除');
}
function openAgencyRoleEditor(id=''){
  const identity=agencyManager();
  if(agencyPage!=='permissions'||!identity||!['platform','admin'].includes(identity.member.role))return;
  const role=identity.config.roles?.find(item=>item.id===id&&item.category===identity.category);
  if(id&&!role||!id&&agencyScopedRoles(identity.config,identity.category).length>=10)return;
  const permissionCheck=key=>'<label class="agency-role-permission"><input type="checkbox" name="right" value="'+esc(key)+'" '+(role?.rights.includes(key)?'checked':'')+'><span>'+esc(agencyRightLabels.get(key))+'</span></label>';
  const rows=AGENCY_PERMISSION_PAGES.map(page=>'<tr><th scope="row">'+page.title+'</th><td>'+permissionCheck(page.id)+'</td><td><div class="agency-checks">'+page.buttons.map(action=>permissionCheck(agencyButtonKey(page.id,action))).join('')+'</div></td></tr>').join('');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-role-title" style="width:760px"><div class="dialoghead"><h2 id="agency-role-title">'+(role?'编辑角色权限':'新增角色')+'</h2><button type="button" onclick="closeModal()" aria-label="关闭弹窗">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyRole(event)"><div class="dialogbody"><input type="hidden" name="id" value="'+esc(id)+'">'+agencyField('角色名称','roleName',role?.name,'required oninput="limitAgencyInput(this,30,&quot;请输入不超过30字的角色名称。&quot;)"')+'<table class="agency-permission-table"><thead><tr><th>页面</th><th>页面查看权限</th><th>按钮操作权限</th></tr></thead><tbody>'+rows+'</tbody></table><p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存角色</button></div></form></section></div>';
}
function saveAgencyRole(event){
  event.preventDefault();
  const identity=agencyManager();
  if(agencyPage!=='permissions'||!identity||!['platform','admin'].includes(identity.member.role))return;
  const {config,category}=identity,form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const id=String(data.get('id')||''),name=String(data.get('roleName')||'').trim();
  const roles=config.roles||[],current=roles.find(item=>item.id===id&&item.category===category);
  if(id&&!current)return;
  if(!id&&agencyScopedRoles(config,category).length>=10){error.textContent='最多可设置10个角色';return;}
  if(!name||name.length>30){error.textContent='请输入不超过30字的角色名称';return;}
  const normalizedName=name.normalize('NFKC').toLowerCase();
  if(normalizedName===systemAgencyRole.name||roles.some(item=>item.category===category&&item.id!==id&&item.name.trim().normalize('NFKC').toLowerCase()===normalizedName)){
    error.textContent='已存在同名角色。';return;
  }
  const rights=[...new Set(data.getAll('right').filter(key=>agencyRightLabels.has(key)&&agencyGranted(key)))];
  const role={id:id||('role-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),name,category,rights};
  config.roles=current?roles.map(item=>item.id===id?role:item):[...roles,role];
  if(!persistAgencyDirectory()){config.roles=roles;return;}
  showAgencyPermissions();toast('角色权限已保存');
}
function agencyRoleDeletion(id){
  const identity=agencyManager();
  if(agencyPage!=='permissions'||!identity||!['platform','admin'].includes(identity.member.role))return null;
  const {config,category}=identity;
  const role=config.roles?.find(item=>item.id===id&&item.category===category);
  if(!role)return null;
  if(config.members.some(item=>item.status!=='deleted'&&(item.roleId===id||item.pendingApproval?.roleId===id))){toast('角色已绑定成员，无法删除');return null;}
  return {config,role};
}
function openAgencyRoleDelete(id){
  const target=agencyRoleDeletion(id);
  if(!target)return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-role-delete-title" style="width:480px"><div class="dialoghead"><h2 id="agency-role-delete-title">删除角色</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>确认删除角色「'+esc(target.role.name)+'」？</p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button type="button" class="primary" data-role="'+esc(id)+'" onclick="confirmAgencyRoleDelete(this.dataset.role)">确认删除</button></div></section></div>';
}
function confirmAgencyRoleDelete(id){
  const target=agencyRoleDeletion(id);
  if(!target){closeModal();return;}
  const {config,role}=target,previous=config.roles;
  config.roles=previous.filter(item=>item!==role);
  if(!persistAgencyDirectory()){config.roles=previous;return;}
  closeModal();showAgencyPermissions();toast('角色已删除');
}
function openAgencyAdminEditor(createAgency){
  if(!(createAgency&&portalMode==='business'&&view==='inspection-agencies')&&(agencyPage!=='permissions'||agencyManager()?.member.role!=='platform'))return;
  if(!createAgency){
    const {agency,category}=agencyManagedIdentity();
    if(agencyAdministratorLimitReached(agency,category)){toast(agencyAdministratorLimitMessage);return;}
  }
  const title=createAgency?'新增机构':'新增机构管理员';
  const fields=(createAgency?agencyField('机构名称','agency','','maxlength="100" required')+'<label><span class="required-star" aria-hidden="true">*</span>服务品类<select name="category" required><option value="">请选择</option><option>食品</option><option>日用</option></select></label>':'<p>机构名称 '+esc(agencyManagedIdentity().category+'-'+agencyManagedIdentity().agency)+'</p>')
    +agencyField('机构管理员姓名','name','','required oninput="limitAgencyInput(this,20,&quot;请输入不超过20字的姓名。&quot;)"')
    +agencyField('机构管理员手机号','phone','','type="tel" inputmode="numeric" maxlength="11" required oninput="checkAgencyMemberPhone(this)"')+agencyAuthorizationField();
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-admin-title" style="width:520px"><div class="dialoghead"><h2 id="agency-admin-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyAdmin(event,'+createAgency+')"><div class="dialogbody">'+fields+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存</button></div></form></section></div>';
}
async function saveAgencyAdmin(event,createAgency){
  event.preventDefault();
  const identity=agencyManager();
  const fromManagement=createAgency&&portalMode==='business'&&view==='inspection-agencies';
  if(!fromManagement)return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const agency=createAgency?String(data.get('agency')||'').trim():identity.agency;
  const name=String(data.get('name')||'').trim(),phone=String(data.get('phone')||'').trim();
  if(createAgency&&(!agency||agency.length>100||(!Object.hasOwn(agencyDirectory,agency)&&agency in agencyDirectory))){
    error.textContent='请填写有效且未登记的机构名称';return;
  }
  if(!name||name.length>20||!/^1\d{10}$/.test(phone)){
    error.textContent='请填写管理员姓名和有效的 11 位手机号';return;
  }
  if(agencyMemberPhoneTaken(phone)){error.textContent=duplicateAgencyMemberPhoneMessage;return;}
  const category=createAgency?String(data.get('category')||''):identity.category;
  if(!['食品','日用'].includes(category)){error.textContent='请选择服务品类';return;}
  if(agencyAdministratorLimitReached(agency,category)){error.textContent=agencyAdministratorLimitMessage;return;}
  const registered=()=>{
    const existing=agencyDirectory[agency];
    return !!existing&&(existing.categories?.includes(category)||existing.members.some(member=>agencyMemberCategory(agency,member)===category));
  };
  if(createAgency&&registered()){error.textContent='该机构已登记此服务品类';return;}
  const authorizationImage=await uploadAgencyAuthorization(form,data.get('authorizationImage'));
  if(!authorizationImage)return;
  if(!form.isConnected||(createAgency&&registered())||(!createAgency&&agencyDirectory[agency]!==identity.config)||agencyMemberPhoneTaken(phone)){
    discardAgencyAuthorization(authorizationImage);
    error.textContent='机构或手机号已登记，请重新检查';return;
  }
  if(agencyAdministratorLimitReached(agency,category)){
    discardAgencyAuthorization(authorizationImage);error.textContent=agencyAdministratorLimitMessage;return;
  }
  const admin={phone,name,authorizationImage,role:'admin',rights:[],category,status:'active',...agencyMemberCreationFields()};
  const previousConfig=agencyDirectory[agency];
  if(createAgency){
    const current=previousConfig||{members:[],projects:[],permissionLayout:3};
    const categories=previousConfig?agencyProjectCategories(agency):[];
    agencyDirectory[agency]={...current,members:[...current.members,admin],categories:[...new Set([...categories,category])],
      registeredAt:{...current.registeredAt,[category]:Date.now()},authorizationImages:{...current.authorizationImages,[category]:authorizationImage}};
  }
  else identity.config.members.push({...admin,authorizationImage});
  if(!persistAgencyDirectory()){
    if(createAgency){
      if(previousConfig)agencyDirectory[agency]=previousConfig;else delete agencyDirectory[agency];
      discardAgencyAuthorization(authorizationImage);
    }else{identity.config.members.pop();discardAgencyAuthorization(authorizationImage);}
    return;
  }
  if(fromManagement)showInspectionAgencies(category);
  else{selectedAgency=agency;selectedCategory=category;showAgencyPermissions();}
  toast(createAgency?'机构及管理员已新增':'机构管理员已新增');
}
async function saveAgencyMember(event){
  event.preventDefault();
  const identity=agencyManager();if(!identity)return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const phone=String(data.get('phone')||'').trim(),name=String(data.get('name')||'').trim();
  if(!/^1\d{10}$/.test(phone)||!name||name.length>20){error.textContent='请填写姓名和有效的11位手机号';return;}
  const originalMember=String(data.get('originalMember')||'');
  const isEditing=!!originalMember;
  const findOriginal=()=>identity.config.members.find(item=>agencyMemberKey(item)===originalMember);
  const original=isEditing?findOriginal():null;
  const role=original?.role||'member';
  const existing=original?{agency:identity.agency,member:original}:null;
  if(existing?.member.status==='deleted'){error.textContent='该成员已删除，请重新打开';return;}
  if(!agencyAllowed('permissions:saveMember')||!agencyAllowed(isEditing?'permissions:editMember':'permissions:addMember'))return;
  if(existing&&(!isEditing||existing.agency!==identity.agency||agencyMemberCategory(existing.agency,existing.member)!==identity.category||existing.member.role==='admin')){
    error.textContent='该手机号已获授权';return;
  }
  if((isEditing&&!existing)||existing?.member.pendingApproval){error.textContent='成员状态已变化，请重新打开';return;}
  if(agencyEnabledPhoneTaken(phone,original,true)){error.textContent=duplicateAgencyMemberPhoneMessage;return;}
  if(!['member','subadmin'].includes(role)){
    error.textContent='当前账号无权分配此角色';return;
  }
  const roleId=String(data.get('roleId')||'');
  if(!roleId){error.textContent='请选择权限角色。';return;}
  const binding=agencyScopedRoles(identity.config,identity.category).find(item=>item.id===roleId);
  if(!binding||!agencyCanAssignRole(binding)){
    error.textContent='请选择可分配的权限角色';return;
  }
  const oldImage=original?.authorizationImage,file=data.get('authorizationImage');
  const fieldsUnchanged=original&&name===original.name&&phone===original.phone&&role===original.role&&roleId===(original.roleId||'');
  if(fieldsUnchanged&&!file?.size){toast('成员信息未变更');return;}
  const authorizationImage=await uploadAgencyAuthorization(form,file,oldImage);
  if(!authorizationImage)return;
  const latest=isEditing?findOriginal():null;
  if(!form.isConnected||agencyDirectory[identity.agency]!==identity.config||latest!==original||latest?.pendingApproval||latest?.status==='deleted'){
    discardAgencyAuthorization(authorizationImage,oldImage);return;
  }
  if(agencyEnabledPhoneTaken(phone,original,true)){
    discardAgencyAuthorization(authorizationImage,oldImage);error.textContent=duplicateAgencyMemberPhoneMessage;return;
  }
  const change={phone,name,role,category:identity.category,roleId,
    rights:binding?[]:existing?.member.rights||[],authorizationImage};
  if(fieldsUnchanged&&authorizationImage===oldImage){
    toast('成员信息未变更');return;
  }
  const next={...(original||{...change,id:'member-'+newReportId(),status:'pending',...agencyMemberCreationFields()}),pendingApproval:change,pendingReviewId:newReportId(),reviewStatus:'pending',reviewRemark:''};
  const config=identity.config,previous=config.members;
  config.members=existing?previous.map(member=>member===existing.member?next:member):[...previous,next];
  if(!persistAgencyDirectory()){
    config.members=previous;discardAgencyAuthorization(authorizationImage,oldImage);return;
  }
  showAgencyPermissions();toast('成员信息已提交审核。');
}

let agencyProjectFilters={name:'',method:'',status:''};
let agencyProjectTab='all';
const agencyProjectTabs=[['all','全部'],['pending','待审核'],['rejected','审核不通过']];
function agencyProjectStatusTabs(active,onClick,countFor,tabs=agencyProjectTabs){
  return tabs.map(([id,label])=>{
    const count=countFor(id);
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
function agencyMultiFilter(name,values,selected,placeholder,limit=35){
  const choices=values.map(value=>'<label><input type="checkbox" name="'+name+'" value="'+esc(value)+'" '+(selected.includes(value)?'checked':'')+'>'+esc(value)+'</label>').join('');
  return '<details style="position:relative;background:white;border:1px solid #dae5e2;padding:6px;max-width:300px"><summary style="cursor:pointer">'+esc(selected.length?selected.join('、'):placeholder)+'</summary><div style="position:absolute;left:0;top:100%;z-index:15;width:310px;background:white;padding:10px;border:1px solid #dae5e2;max-height:275px;overflow:auto" data-placeholder="'+placeholder+'" onchange="this.previousElementSibling.textContent=Array.from(this.querySelectorAll(\'input:checked\'),el=>el.value).join(\'、\')||this.dataset.placeholder"><input type="search" placeholder="输入关键词搜索" style="width:100%" oninput="limitAgencyInput(this,'+limit+');for(const row of this.parentElement.querySelectorAll(\'label\'))row.style.display=row.textContent.toLowerCase().includes(this.value.toLowerCase())?\'flex\':\'none\'">'+choices+'</div></details>';
}
function showAgencyProjects(){
  const identity=agencyManagedIdentity();
  if(portalMode!=='agency'||!identity||!agencyAllowed('projects'))return;
  const {agency,config}=identity;
  const {name,method,status}=agencyProjectFilters;
  const rowsFor=tab=>agencyProjectListRows(agency,config,tab).filter(({project,base})=>
    !base?.deletedAt&&agencyProjectCategory(agency,project)===identity.category
    &&(!name||String(project.name||'').toLowerCase().includes(name.toLowerCase()))
    &&(!method||String(project.method||'').toLowerCase().includes(method.toLowerCase()))
    &&(!status||agencyProjectStatusLabel(project)===status));
  const tools=(agencyAllowed('projects:addProject')?'<button class="primary" type="button" onclick="openAgencyProjectEditor()">新增项目</button>':'')
    +(agencyAllowed('projects:importProject')?'<button type="button" onclick="openAgencyProjectImport()">批量导入项目</button>':'');
  const tabs=agencyProjectStatusTabs(agencyProjectTab,'showAgencyProjectStatus',tab=>rowsFor(tab).length);
  const page=managementPage(rowsFor(agencyProjectTab),'agencyProjects',showAgencyProjects);
  const table=agencyProjectTableHTML(page.rows,({project,flow,base})=>{
    const id=esc(project.id),locked=agencyProjectLocked(base,config);
    const edit=locked||agencyAllowed('projects:editProject')?'<button class="link" type="button" data-id="'+id+'" onclick="openAgencyProjectEditor(this.dataset.id)">'+(locked?'查看':'编辑')+'</button>':'';
    const remove=agencyAllowed('projects:deleteProject')&&agencyProjectCanDelete(base,config)?'<button class="link" type="button" data-id="'+id+'" onclick="openAgencyProjectDelete(this.dataset.id)">删除</button>':'';
    return '<div class="actions project-review-actions">'+edit+remove+'</div>';
  },false,agencyProjectTab);
  renderAgencyPage('projects','<h1>机构项目</h1>'+agencyScopeHTML(identity)+'<form class="project-management-filters" onsubmit="searchAgencyProjects(event)"><label>项目名称<input name="projectName" value="'+esc(name)+'" placeholder="输入项目名称" oninput="limitAgencyInput(this,35,null,true)"></label><label>检测方法<input name="method" value="'+esc(method)+'" placeholder="输入检测方法" oninput="limitAgencyInput(this,35,null,true)"></label><label>状态<select name="status">'+opts(['启用','禁用'],status,'全部状态')+'</select></label><button class="primary">查询</button><button type="button" onclick="resetAgencyProjectSearch()">重置</button>'+(tools?'<div class="agency-project-filter-actions">'+tools+'</div>':'')+'</form><div class="tabs">'+tabs+'</div>'+table+page.footer);
}
function searchAgencyProjects(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  agencyProjectFilters={name:String(data.get('projectName')||'').trim(),method:String(data.get('method')||'').trim(),status:String(data.get('status')||'')};
  resetManagementPage('agencyProjects');
  showAgencyProjects();
}
function clearAgencyProjectFilters(){
  agencyProjectFilters={name:'',method:'',status:''};
}
function resetAgencyProjectSearch(){
  clearAgencyProjectFilters();resetManagementPage('agencyProjects');showAgencyProjects();
}
function agencyProjectPageIdentity(permission){
  const identity=agencyManagedIdentity();
  return portalMode==='agency'&&view==='agency-page'&&agencyPage==='projects'&&agencyAllowed('projects:'+permission)?identity:null;
}
const agencyProjectSources=['合同内','合同外'];
const agencyProjectDuplicateMessage='同一机构下，同名项目的检测方法不可重复。';
const agencyCatalogFields=AGENCY_PROJECT_FIELDS.filter(([key])=>!['type','attachment','actual','price','formula'].includes(key))
  .map(field=>field[0]==='source'?['source','项目来源',agencyProjectSources,true]:field[0]==='method'?['method','检测方法',35,true]:field);
const agencyCatalogImportFields=[
  ...agencyCatalogFields,['fixedPrice','是否为固定单价',['是','否'],true],['formula','项目计算公式',100],['publicPrice','机构公开价（元）',null,true],
  ['specialQuote','特殊报价',['是','否']],['price','机构参考报价（元）'],['cycleDays','检测周期（天）',null,true]
];
const defaultAgencyProjectDiscount=0.30;
function agencyCatalogDiscount(agency,category){
  const config=agencyDirectory[agency];
  return config?.projectDiscounts?.[category]??defaultAgencyProjectDiscount;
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
function agencyCatalogProjectNames(){
  const names=new Set();
  for(const config of Object.values(agencyDirectory)){
    for(const p of config.projects)if(!p.deletedAt&&p.reviewStatus==='approved'&&p.enabled!==false)names.add(p.name);
  }
  for(const nodes of Object.values(loadRequirementCatalog())){
    for(const {node} of requirementNodes(nodes))for(const project of node.projects)names.add(project.name);
  }
  return [...names];
}
function agencyCatalogFieldsHTML(agency,project,category){
  const values={...project,'item-type':project?.itemType,source:project?.contractSource,formula:project?.calculationFormula};
  const fixedPrice=project?.fixedPrice||'';
  const discount=agencyCatalogDiscount(agency,category);
  const special=!!project?.specialQuote;
  const price=project?.publicPrice>0&&!special?agencyCatalogReferencePrice(project.publicPrice,discount):project?.price;
  const actual=agencyCatalogActualDiscount(price,project?.publicPrice);
  const fields=Object.fromEntries(agencyCatalogFields.map(([key,label,rule,required])=>{
    const id='agency-catalog-'+key,value=values[key]??'';
    const mandatory=required||(key==='remark'&&special);
    const marker=(required||key==='remark')?'<span class="required-star" aria-hidden="true"'+(mandatory?'':' hidden')+'>*</span>':'';
    const caption='<label class="label" for="'+id+'">'+marker+(key==='name'?'检测项目':label)+'</label>';
    if(Array.isArray(rule))return [key,caption+'<select id="'+id+'" name="'+key+'" style="width:100%"'+(mandatory?' required':'')+'><option value=""'+(mandatory?' disabled'+(rule.includes(value)?'':' selected'):'')+'>请选择</option>'+rule.map(option=>'<option'+(option===value?' selected':'')+'>'+option+'</option>') .join('')+'</select>'];
    const suggestions=(key==='name'?' list="agency-catalog-names"':'')+' oninput="limitAgencyInput(this,'+rule+',null,'+(key==='name'||key==='method')+')"';
    return [key,caption+'<input id="'+id+'" name="'+key+'" style="width:100%" value="'+esc(value)+'"'+(mandatory?' required':'') +suggestions+'>'];
  }));
  return fields.name+fields.method+fields.source+fields['item-type']+'<datalist id="agency-catalog-names">'+agencyCatalogProjectNames().map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'
    +'<label class="label" for="agency-catalog-public"><span class="required-star" aria-hidden="true">*</span>机构公开价（元）</label><input id="agency-catalog-public" name="publicPrice" type="number" min="0.01" step="0.01" required style="width:100%" value="'+esc(project?.publicPrice??'')+'" oninput="updateAgencyCatalogQuote(this.form)">'
    +'<label class="label" for="agency-catalog-fixed"><span class="required-star" aria-hidden="true">*</span>是否为固定单价</label><select id="agency-catalog-fixed" name="fixedPrice" style="width:100%" required onchange="updateAgencyCatalogQuote(this.form)"><option value="">请选择</option>'+['是','否'].map(value=>'<option'+(fixedPrice===value?' selected':'')+'>'+value+'</option>').join('')+'</select>'
    +'<label class="label" for="agency-catalog-price"><span class="required-star" aria-hidden="true"'+(special?'':' hidden')+'>*</span>机构参考报价（元）</label><input id="agency-catalog-price" name="price" type="number" min="0" step="0.01" style="width:100%" value="'+esc(price==null?'':Number(price).toFixed(2))+'"'+(special?' required':' readonly')+' oninput="updateAgencyCatalogQuote(this.form)">'
    +'<label class="label" for="agency-catalog-formula"><span class="required-star" aria-hidden="true"'+(fixedPrice==='否'?'':' hidden')+'>*</span>项目计算公式</label><input id="agency-catalog-formula" name="formula" maxlength="100" style="width:100%" value="'+esc(project?.calculationFormula||'')+'"'+(fixedPrice==='否'?' required':'')+'>'
    +'<input type="hidden" name="discount" value="'+esc(discount)+'"><label class="project-enable-choice"><input type="checkbox" name="specialQuote" '+(special?'checked':'')+' onchange="updateAgencyCatalogQuote(this.form)"> 特殊报价</label><p>合同折扣 '+esc(agencyCatalogDiscountLabel(discount*10))+'</p><label class="label">实际折扣 <output name="actualDiscount" aria-live="polite">'+esc(agencyCatalogDiscountLabel(actual))+'</output></label>'+fields.limit+'<label class="label" for="agency-catalog-cycle"><span class="required-star" aria-hidden="true">*</span>检测周期（天）</label><input id="agency-catalog-cycle" name="cycleDays" type="number" min="1" step="1" required style="width:100%" value="'+esc(project?.cycleDays??'')+'">'+fields.remark;
}
function updateAgencyCatalogQuote(form){
  const fields=form.elements,custom=fields.specialQuote.checked;
  fields.formula.required=fields.fixedPrice.value==='否';
  form.querySelector('label[for="agency-catalog-formula"] .required-star').hidden=!fields.formula.required;
  fields.price.readOnly=!custom;
  fields.price.required=custom;
  form.querySelector('label[for="agency-catalog-price"] .required-star').hidden=!custom;
  fields.remark.required=custom;
  form.querySelector('label[for="agency-catalog-remark"] .required-star').hidden=!custom;
  const publicPrice=Number(fields.publicPrice.value);
  if(!custom)fields.price.value=publicPrice>0?agencyCatalogReferencePrice(publicPrice,Number(fields.discount.value)).toFixed(2):'';
  const actual=fields.price.value===''?null:agencyCatalogActualDiscount(Number(fields.price.value),publicPrice);
  fields.actualDiscount.value=agencyCatalogDiscountLabel(actual);
}
function validateAgencyCatalogFields(values,error,agency,category){
  const {name,method,limit,remark,formula,source,itemType,fixedPrice,publicPrice,specialQuote,price,cycleDays}=values;
  const money=value=>/^\d+(?:\.\d{1,2})?$/.test(value)&&Number.isFinite(Number(value));
  error.textContent='';
  if(!name||!method||/[\s（）]/.test(name+method))error.textContent='请填写检测项目名称和检测方法，不可包含空格或中文括号';
  else if(!['是','否'].includes(fixedPrice))error.textContent='请选择是否为固定单价';
  else if(fixedPrice==='否'&&!formula)error.textContent='非固定单价项目必须填写项目计算公式';
  else if(formula.length>100)error.textContent='项目计算公式最多100字';
  else if(!/^\d+$/.test(cycleDays)||!Number.isSafeInteger(Number(cycleDays))||Number(cycleDays)<1)error.textContent='检测周期须填写正整数天数';
  else if(!money(publicPrice)||Number(publicPrice)<=0)error.textContent='机构公开价须大于 0，最多两位小数';
  else if(specialQuote&&!remark.trim())error.textContent='特殊报价须填写项目备注';
  else if(specialQuote&&!money(price))error.textContent='请填写有效的特殊参考报价，最多两位小数';
  else if(!agencyProjectSources.includes(source))error.textContent='请选择项目来源';
  else if(!['','单项','套餐'].includes(itemType))error.textContent='请选择有效的项目类型';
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
function managedAgencyProjectIdentity(agency,id){
  if(portalMode!=='business'||view!=='agency-project-management'||agencyManagementTab!=='all')return null;
  const config=Object.hasOwn(agencyDirectory,agency)?agencyDirectory[agency]:null;
  const project=config?.projects.find(item=>item.id===id);
  if(!project||project.deletedAt)return null;
  return {agency,config,category:agencyProjectCategory(agency,project)};
}
function openAgencyProjectEditor(id='',flowId='',managedAgency=''){
  const identity=managedAgency?managedAgencyProjectIdentity(managedAgency,id):agencyProjectPageIdentity(id?'editProject':'addProject')
    ||(id&&agencyAllowed('projects')?agencyManagedIdentity():null);
  if(!identity)return;
  const base=identity.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  const flow=flowId?agencyProjectFlows(identity.config).find(item=>item.id===flowId&&item.projectId===id&&agencyProjectCategory(identity.agency,item.project)===identity.category):null;
  if(base?.deletedAt||flowId&&!flow||id&&!base&&!flow)return;
  const project=flow?.project||base;
  const locked=!!flow||agencyProjectLocked(base,identity.config);
  if(!managedAgency&&id&&!locked&&!agencyAllowed('projects:editProject'))return;
  const title=project?(locked?'查看项目':'编辑项目'):'新增机构项目';
  const fields=agencyCatalogFieldsHTML(identity.agency,project,identity.category);
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-editor-title" style="width:620px"><div class="dialoghead"><h2 id="agency-project-editor-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="saveAgencyProject(event)"><div class="dialogbody"><input type="hidden" name="id" value="'+esc(id)+'">'+(managedAgency?'<input type="hidden" name="managedAgency" value="'+esc(managedAgency)+'">':'')+'<fieldset class="project-editor-fields" '+(locked?'disabled':'')+'>'+fields+'</fieldset>'+(!project?'<p>保存后提交审核，审核通过后可在任务详情中选用。</p>':'')+(locked?'<p role="status">'+esc(agencyProjectReviewLabel({reviewStatus:flow?.status||'pending'}))+'，当前仅可查看。</p>':'')+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">'+(locked?'关闭':'取消')+'</button>'+(!locked&&(managedAgency||agencyAllowed('projects:saveProject'))?'<button class="primary">保存项目</button>':'')+'</div></form></section></div>';
}
function agencyProjectKey(project){
  const normalize=value=>String(value??'').trim().replace(/\s+/g,' ').toLowerCase();
  return JSON.stringify([normalize(project.name),normalize(project.method)]);
}
function agencyProjectFlows(config){
  if(!config)return [];
  if(!config.projectApprovals){
    config.projectApprovals=config.projects.filter(project=>['pending','rejected'].includes(project.reviewStatus)).map(project=>({
      id:'legacy-'+project.id,projectId:project.id,project:{...project},status:project.reviewStatus,
      createdAt:project.createdAt,reviewedAt:project.reviewedAt,reviewRemark:project.reviewRemark
    }));
  }
  return config.projectApprovals;
}
function newAgencyProjectFlow(project,current){
  const now=new Date().toISOString();
  const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  return {id:'review-'+token,projectId:current?.id||'ap-'+token,before:current?{...current}:null,project:{...project},status:'pending',createdAt:now,
    submittedBy:portalMode==='agency'?(agencyIdentity()?.member.name||''):currentOperator};
}
function agencyProjectListRows(agency,config,tab){
  const flows=agencyProjectFlows(config);
  if(tab==='all'){
    return config.projects.map(project=>{
      const latest=flows.findLast(flow=>flow.projectId===project.id);
      const lastApproval=flows.findLast(flow=>flow.projectId===project.id&&flow.status==='approved'&&flow.reviewedAt);
      const latestApprovedAt=lastApproval?.reviewedAt??project.approvedAt??(project.reviewStatus==='approved'?project.reviewedAt:undefined);
      return {agency,project:{...project,latestApprovedAt,submittedBy:latest?.submittedBy||project.createdBy,reviewStatus:latest?.status??project.reviewStatus,reviewRemark:latest?latest.reviewRemark:project.reviewRemark,reviewedAt:flows.findLast(flow=>flow.projectId===project.id&&flow.reviewedAt)?.reviewedAt??project.reviewedAt??project.approvedAt,enabled:project.enabled??(project.reviewStatus==='approved')},base:project};
    }).sort((a,b)=>String(b.project.createdAt).localeCompare(String(a.project.createdAt))||a.project.name.localeCompare(b.project.name,'zh')||a.project.method.localeCompare(b.project.method,'zh'));
  }
  return flows.filter(flow=>flow.status===tab&&!config.projects.find(item=>item.id===flow.projectId)?.deletedAt).map(flow=>{
    const base=config.projects.find(project=>project.id===flow.projectId);
    return {agency,flow,base,project:{...flow.project,createdBy:base?.createdBy,id:flow.projectId,enabled:base?.enabled??(base?.reviewStatus==='approved'),
      reviewStatus:flow.status,reviewRemark:flow.reviewRemark,createdAt:flow.createdAt,reviewedAt:flow.reviewedAt,submittedBy:flow.submittedBy,reviewedBy:flow.reviewedBy}};
  });
}
function writeAgencyProjectData(config,projects,flows){
  const previousProjects=config.projects,previousFlows=config.projectApprovals;
  config.projects=projects;config.projectApprovals=flows;
  if(persistAgencyDirectory())return true;
  config.projects=previousProjects;config.projectApprovals=previousFlows;
  return false;
}
function agencyProjectConflictKeys(agency,category,excludedId){
  const config=agencyDirectory[agency];
  const isInCategory=project=>agencyProjectCategory(agency,project)===category;
  const deletedIds=new Set(config.projects.filter(project=>project.deletedAt).map(project=>project.id));
  const projects=config.projects.filter(project=>project.id!==excludedId&&!deletedIds.has(project.id)&&isInCategory(project));
  const pending=agencyProjectFlows(config)
    .filter(flow=>flow.projectId!==excludedId&&flow.status==='pending'&&!deletedIds.has(flow.projectId))
    .map(flow=>flow.project).filter(isInCategory);
  return new Set([...projects,...pending].map(agencyProjectKey));
}
function saveAgencyProject(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const id=String(data.get('id')||''),managedAgency=String(data.get('managedAgency')||'');
  const identity=managedAgency?managedAgencyProjectIdentity(managedAgency,id):agencyProjectPageIdentity('saveProject');
  if(!identity||(!managedAgency&&!agencyAllowed(id?'projects:editProject':'projects:addProject')))return;
  const {agency,config}=identity;
  const current=config.projects.find(item=>item.id===id&&agencyProjectCategory(agency,item)===identity.category);
  if(id&&(!current||current.deletedAt))return;
  if(agencyProjectLocked(current,config)){error.textContent='该项目已有待审核审批流';return;}
  const project=readAgencyCatalogFields(form,error,agency,identity.category);if(!project)return;
  project.category=identity.category;
  if(agencyProjectConflictKeys(agency,identity.category,id).has(agencyProjectKey(project))){
    error.textContent=agencyProjectDuplicateMessage;return;
  }
  if(current&&current.reviewStatus==='approved'&&Object.keys(project).every(key=>(current[key]??'')===project[key])){
    closeModal();toast('项目内容未变更。');return;
  }
  const flow=newAgencyProjectFlow(project,current);
  const projects=current?config.projects:[...config.projects,{...project,id:flow.projectId,reviewStatus:'pending',enabled:false,createdAt:flow.createdAt,createdBy:flow.submittedBy}];
  if(!writeAgencyProjectData(config,projects,[...agencyProjectFlows(config),flow]))return;
  if(managedAgency){closeModal();renderAgencyProjectManagement();}
  else showAgencyProjects();
  toast('机构项目已提交审核');
}
function openAgencyProjectDelete(id){
  const identity=agencyProjectPageIdentity('deleteProject');
  const project=identity?.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  if(!agencyProjectCanDelete(project,identity?.config))return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-delete-title" style="width:460px"><div class="dialoghead"><h2 id="agency-project-delete-title">删除项目</h2><button aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>确定删除项目「'+esc(project.name)+'」？删除后不可恢复。</p></div><div class="dialogfooter"><button onclick="closeModal()">取消</button><button class="primary" data-id="'+esc(id)+'" onclick="confirmAgencyProjectDelete(this.dataset.id)">确认删除</button></div></section></div>';
}
function confirmAgencyProjectDelete(id){
  const identity=agencyProjectPageIdentity('deleteProject');
  const project=identity?.config.projects.find(item=>item.id===id&&agencyProjectCategory(identity.agency,item)===identity.category);
  if(!agencyProjectCanDelete(project,identity?.config))return;
  const config=identity.config;
  const deleted={...project,enabled:false,deletedAt:new Date().toISOString()};
  const projects=config.projects.map(item=>item.id===id?deleted:item);
  if(!writeAgencyProjectData(config,projects,agencyProjectFlows(config)))return;
  showAgencyProjects();toast('机构项目已删除');
}

function openAgencyProjectImport(){
  if(!agencyProjectPageIdentity('importProject'))return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-import-title" style="width:620px"><div class="dialoghead"><h2 id="agency-project-import-title">批量导入项目</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="importAgencyProjects(event)"><div class="dialogbody"><p>请选择一个 .xlsx 或 .csv 文件，每行填写一个项目。全部通过校验后，项目将以禁用状态创建并提交审核。</p><button type="button" onclick="downloadAgencyProjectTemplate()">下载导入模板</button><label class="label" for="agency-project-import-files"><span class="required-star" aria-hidden="true">*</span>导入文件</label><input id="agency-project-import-files" name="file" type="file" accept=".xlsx,.csv" required><p class="error project-import-error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary" type="submit">确认导入</button></div></form></section></div>';
}
function agencyProjectImportColumns(){
  const fields=new Map(agencyCatalogImportFields.map(([key,label,,required])=>[key,[label,required]]));
  const order=['name','method','source','item-type','publicPrice','fixedPrice','price','formula','specialQuote','limit','cycleDays','remark'];
  return order.map(key=>{
    const [label,required]=fields.get(key);
    return [key,key==='limit'?'判定依据/限值':label,key==='method'||required];
  });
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
  const header=Array.from(matrix[0]||[],value=>String(value??'').trim().replace(/（必填）$/,'').replace(/\s*\/\s*/g,'/'));
  const indexes=columns.map(([,label])=>header.indexOf(label));
  const errors=[];
  const missing=columns.filter(([, ,required],i)=>required&&indexes[i]===-1);
  if(missing.length)errors.push('缺少表头：'+missing.map(([,label])=>label).join('、'));
  const duplicates=[...new Set(header.filter((label,i)=>label&&header.indexOf(label)!==i))];
  if(duplicates.length)errors.push('表头重复：'+duplicates.join('、'));
  const labels=new Set(columns.map(([,label])=>label));
  const unknown=[...new Set(header.filter(label=>label&&label!=='服务品类'&&!labels.has(label)))];
  if(unknown.length)errors.push('无法识别的表头：'+unknown.join('、'));
  if(errors.length)return {rows:[],errors};
  const known=agencyProjectConflictKeys(agency,category);
  const rows=[];
  const categoryIndex=header.indexOf('服务品类');
  const plainText=/^[\p{Script=Han}\p{Script=Latin}\p{Nd}\p{P}]*$/u;
  const generalText=/^[\p{Script=Han}\p{Script=Latin}\p{Nd}\p{P}\p{Sm}\p{Zs}\r\n]*$/u;
  const textWithin=(value,limit,pattern)=>[...value].length<=limit&&pattern.test(value);
  const shortText=value=>!!value&&!/[\s（）]/u.test(value)&&textWithin(value,35,plainText);
  const money=value=>/^\d+(?:\.\d{1,2})?$/.test(value)&&Number.isFinite(Number(value));
  const invalidCell=(key,line)=>{
    const index=indexes[columns.findIndex(([field])=>field===key)];
    const label=columns.find(([field])=>field===key)[1];
    if(index<0){errors.push('第'+line+'行缺少'+label+'列');return;}
    let address='';
    for(let n=index+1;n>0;n=Math.floor((n-1)/26))address=String.fromCharCode(65+(n-1)%26)+address;
    errors.push(address+line+'单元格不符合输入要求。');
  };
  for(const [i,row] of matrix.slice(1).entries()){
    if(!row.some(value=>String(value??'').trim()))continue;
    const line=row.rowNumber??i+2;
    const values=Object.fromEntries(columns.map(([key],n)=>{
      const raw=String(row[indexes[n]]??'');
      return [key,key==='name'||key==='method'?raw:raw.trim()];
    }));
    const {name,method,source,publicPrice,fixedPrice,price,formula,remark,limit,cycleDays}=values;
    const specialQuote=values.specialQuote==='是';
    const validName=shortText(name),validMethod=shortText(method),errorStart=errors.length;
    const checks={
      name:validName,method:validMethod,source:agencyProjectSources.includes(source),
      'item-type':['','单项','套餐'].includes(values['item-type']),
      publicPrice:money(publicPrice)&&Number(publicPrice)>0,
      fixedPrice:['是','否'].includes(fixedPrice),
      price:!specialQuote||money(price),
      formula:(fixedPrice!=='否'||!!formula)&&textWithin(formula,100,generalText),
      specialQuote:['','是','否'].includes(values.specialQuote),
      limit:textWithin(limit,100,generalText),
      cycleDays:/^\d+$/.test(cycleDays)&&Number.isSafeInteger(Number(cycleDays))&&Number(cycleDays)>0,
      remark:(!specialQuote||!!remark)&&textWithin(remark,PROJECT_REMARK_MAX_LENGTH,generalText)
    };
    for(const [key,valid] of Object.entries(checks))if(!valid)invalidCell(key,line);
    const suppliedCategory=String(row[categoryIndex]??'').trim();
    if(suppliedCategory&&suppliedCategory!==category)errors.push('第'+line+'行：服务品类与当前机构不一致。');
    if(validName&&validMethod){
      const key=agencyProjectKey({name,method});
      if(known.has(key))errors.push(line+'行检测项目和检测方法重复已有数据。');
      known.add(key);
    }
    if(errors.length!==errorStart)continue;
    const error={textContent:''};
    const project=validateAgencyCatalogFields({...values,itemType:values['item-type'],specialQuote},error,agency,category);
    if(project)rows.push({...project,category});
    else errors.push('第'+line+'行：'+error.textContent);
  }
  if(!rows.length&&!errors.length)errors.push('文件没有项目数据');
  return {rows,errors};
}
async function importAgencyProjects(event){
  event.preventDefault();
  const identity=agencyProjectPageIdentity('importProject');
  if(!identity)return;
  const form=event.currentTarget,error=form.querySelector('.error'),submit=form.querySelector('[type="submit"]');
  if(submit.disabled)return;
  const files=form.elements.file.files;
  if(files.length!==1){error.textContent='请选择一个导入文件';return;}
  const [file]=files;
  submit.disabled=true;error.textContent='';
  try{
    const ext=file.name.split('.').pop().toLowerCase();
    if(ext!=='xlsx'&&ext!=='csv')throw Error('请选择 .xlsx 或 .csv 文件');
    const matrix=ext==='xlsx'?await parseXlsx(file,true):parseCsv(await file.text(),true);
    const active=agencyProjectPageIdentity('importProject');
    if(!form.isConnected||active?.member!==identity.member||active.agency!==identity.agency||active.category!==identity.category)return;
    const {agency,config,category}=active;
    const {rows,errors}=agencyProjectImportRows(matrix,category,agency);
    if(errors.length){error.textContent=errors.join('\n');return;}
    const flows=rows.map(project=>newAgencyProjectFlow(project,null));
    const incoming=flows.map(flow=>({...flow.project,id:flow.projectId,reviewStatus:'pending',enabled:false,createdAt:flow.createdAt,createdBy:flow.submittedBy}));
    if(!writeAgencyProjectData(config,[...config.projects,...incoming],[...agencyProjectFlows(config),...flows]))return;
    showAgencyProjects();
    toast('已导入'+incoming.length+'个项目，均已提交审核。');
  }catch(cause){error.textContent=cause.message;}
  finally{submit.disabled=false;}
}
function agencyProjectCanDelete(project,config){return !!project&&!project.deletedAt&&!agencyProjectLocked(project,config);}
function agencyProjectLocked(project,config){
  return !!project&&agencyProjectFlows(config).some(flow=>flow.projectId===project.id&&flow.status==='pending');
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
let agencyManagementSource='';
let agencyManagementMethod='';
let agencyManagementName='';
let agencyManagementAgency=[];
let agencyManagementStatus='';
function showAgencyProjectManagement(tab='all'){
  discardPendingSubtasks();clearDetailImageThumbnails();closeModal();
  portalMode='business';view='agency-project-management';currentId='';
  resetManagementPage('agencyManagement');
  agencyManagementTab=agencyManagementTabs.some(([id])=>id===tab)?tab:'all';
  syncPortalNavigation();syncNotes();renderAgencyProjectManagement();
}
function filterAgencyProjectManagement(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  agencyManagementName=String(data.get('projectName')||'').trim();
  agencyManagementAgency=data.getAll('agency');
  agencyManagementSource=String(data.get('source')||'');
  agencyManagementMethod=String(data.get('method')||'').trim();
  if(agencyManagementTab==='all')agencyManagementStatus=String(data.get('status')||'');
  resetManagementPage('agencyManagement');
  renderAgencyProjectManagement();
}
function resetAgencyProjectManagement(){
  agencyManagementName='';agencyManagementAgency=[];agencyManagementSource='';agencyManagementMethod='';agencyManagementStatus='';resetManagementPage('agencyManagement');
  renderAgencyProjectManagement();
}
function agencyProjectStatusLabel(project){
  if(project.deletedAt)return '已删除';
  return (project.enabled??(project.reviewStatus==='approved'))?'启用':'禁用';
}
function agencyProjectColumns(management=false,tab='all'){
  return [
    ...(management?[['检测机构',(p,agency)=>agencyProjectAgencyLabel(agency,p)]]:[]),
    ['检测项目',p=>p.name],
    ['检测方法',p=>p.method],
    ['项目来源',p=>p.contractSource],
    ['项目类型',p=>p.itemType],
    ['机构公开价（元）',p=>p.publicPrice==null?'':Number(p.publicPrice).toFixed(2)],
    ['是否为固定单价',p=>p.fixedPrice],
    ['机构参考报价（元）',p=>p.price==null?'':Number(p.price).toFixed(2)],
    ['项目计算公式',p=>p.calculationFormula],
    ['特殊报价',p=>p.publicPrice==null?'':p.specialQuote?'是':'否'],
    ...(management?[['合同折扣',(p,agency)=>agencyCatalogDiscountLabel(agencyCatalogDiscount(agency,agencyProjectCategory(agency,p))*10)]]:[]),
    ['实际折扣',p=>agencyCatalogDiscountLabel(p.actualDiscount)],
    ['判定依据 / 限值',p=>p.limit],
    ['检测周期（天）',p=>p.cycleDays],
    ['项目备注',p=>p.remark],
    ...(!management||tab==='all'?[[management?'状态':'启用状态',agencyProjectStatusLabel]]:[]),
    ...(tab!=='all'?[['审核状态',agencyProjectReviewLabel]]:[]),
    ...(tab==='rejected'?[['审核备注',p=>agencyProjectReviewStatus(p)==='rejected'?p.reviewRemark||'':'']]:[]),
    ...(tab==='all'?[['创建人',p=>p.createdBy]]:[['提交人',p=>p.submittedBy]]),
    ...(tab!=='all'&&(management||tab==='rejected')?[['审核人',p=>p.reviewedBy]]:[]),
    [!management&&tab!=='all'?'提交时间':'创建时间',p=>formatDetailUpdateTime(p.createdAt).slice(0,16)],
    ...(management||tab!=='pending'?[[
      !management&&tab==='all'?'最新审核通过时间':'审核时间',
      p=>formatDetailUpdateTime(!management&&tab==='all'?p.latestApprovedAt:p.reviewedAt).slice(0,16)
    ]]:[])
  ];
}
const agencyProjectApprovalFields=new Set([
  '检测项目','项目类型','检测方法','项目来源','机构公开价（元）','是否为固定单价',
  '机构参考报价（元）','项目计算公式','特殊报价','实际折扣','判定依据 / 限值','检测周期（天）','项目备注'
]);
function agencyProjectFieldChange(label,value,agency,flow){
  if(!flow||!agencyProjectApprovalFields.has(label))return null;
  const before=String(value(flow.before||{},agency)??'');
  const after=String(value(flow.project,agency)??'');
  if(before===after)return null;
  return {before:flow.before===undefined?'':before||'—',after:after||'—'};
}
function agencyProjectValueCell(label,value,agency,project,flow){
  const change=agencyProjectFieldChange(label,value,agency,flow);
  if(!change)return '<td>'+esc(value(project,agency)??'')+'</td>';
  const {before,after}=change,summary=before?before+' → '+after:after;
  const previous=before?'<del>'+esc(before)+'</del><span aria-hidden="true"> → </span>':'';
  return '<td><div class="agency-project-field-change" title="'+esc(summary)+'">'+previous+'<strong>'+esc(after)+'</strong></div></td>';
}
function agencyProjectTableHTML(rows,actions,management=false,tab='all'){
  const columns=agencyProjectColumns(management,tab);
  const showActions=management||tab==='all';
  const headings=(management?'<th scope="col">选择</th>':'')+columns.map(([label])=>'<th scope="col">'+esc(label)+'</th>').join('')+(showActions?'<th scope="col">操作</th>':'');
  const entries=rows.map(({agency,project,flow,base})=>{
    const cells=columns.map(([label,value])=>agencyProjectValueCell(label,value,agency,project,flow)).join('');
    const selection=management?'<td><input type="checkbox" name="reviewProject" value="'+esc(JSON.stringify([agency,project.id,flow?.id]))+'" aria-label="选择'+esc(project.name)+'"></td>':'';
    return '<tr>'+selection+cells+(showActions?'<td>'+actions({agency,project,flow,base})+'</td>':'')+'</tr>';
  }).join('');
  return '<div class="tablewrap"><table class="project-management-table'+(management?' managed-project-table':'')+'"><thead><tr>'+headings+'</tr></thead><tbody>'+(entries||'<tr><td class="empty" colspan="'+(columns.length+Number(management)+Number(showActions))+'">暂无符合条件的项目。</td></tr>')+'</tbody></table></div>';
}
function renderAgencyProjectManagement(){
  const agencies=Object.keys(agencyDirectory);
  const keyword=agencyManagementName.toLowerCase();
  const allProjects=agencies.flatMap(agency=>agencyProjectListRows(agency,agencyDirectory[agency],'all'));
  const rowsFor=tab=>(tab==='all'?allProjects:agencies.flatMap(agency=>agencyProjectListRows(agency,agencyDirectory[agency],tab)))
    .filter(({agency,project})=>(!agencyManagementAgency.length||agencyManagementAgency.includes(agencyProjectAgencyLabel(agency,project)))
      && (!keyword||project.name.toLowerCase().includes(keyword))
      && (tab!=='all'||!agencyManagementStatus||agencyProjectStatusLabel(project)===agencyManagementStatus)
      && (!agencyManagementSource||project.contractSource===agencyManagementSource)
      && (!agencyManagementMethod||String(project.method||'').toLowerCase().includes(agencyManagementMethod.toLowerCase())));
  const page=managementPage(rowsFor(agencyManagementTab),'agencyManagement',renderAgencyProjectManagement);
  const table=agencyProjectTableHTML(page.rows,({agency,project,flow,base})=>{
    const decision=flow?.status==='pending'
      ? '<div class="actions project-review-actions" data-agency="'+esc(agency)+'" data-id="'+esc(project.id)+'" data-flow-id="'+esc(flow.id)+'"><button type="button" class="link" onclick="reviewAgencyProject(this.parentElement.dataset,true)">审核通过</button><button type="button" class="link" onclick="reviewAgencyProject(this.parentElement.dataset,false)">审核不通过</button></div>' : '';
    const key=esc(JSON.stringify([agency,project.id,flow?.id]));

    const source=agencyManagementTab!=='all'||base?.deletedAt?'':'<button type="button" class="link" data-project="'+key+'" onclick="openAgencySourceEditor([this.dataset.project])">调整项目来源</button>';
    const toggle=agencyManagementTab==='all'&&!base?.deletedAt&&base?.reviewStatus==='approved'
      ? '<button type="button" class="link" data-project="'+key+'" onclick="toggleManagedAgencyProjectEnabled(this.dataset.project)">'+(base.enabled===false?'启用':'禁用')+'</button>' : '';
    const edit=agencyManagementTab==='all'&&base&&!base.deletedAt
      ? '<button type="button" class="link" data-agency="'+esc(agency)+'" data-id="'+esc(base.id)+'"'+(agencyProjectLocked(base,agencyDirectory[agency])?' disabled':'')+' onclick="openAgencyProjectEditor(this.dataset.id,\'\',this.dataset.agency)">编辑</button>' : '';
    return '<div class="actions project-review-actions">'+decision+edit+source+toggle+'</div>';
  },true,agencyManagementTab);
  const agencyNames=['食品','日用'].flatMap(category=>inspectionAgencyNames(category).map(name=>category+'-'+name));
  const tabs=agencyProjectStatusTabs(agencyManagementTab,'showAgencyProjectManagement',tab=>rowsFor(tab).length,agencyManagementTabs);
  const sourceOptions=agencyProjectSources.map(value=>'<option value="'+value+'"'+(value===agencyManagementSource?' selected':'')+'>'+value+'</option>').join('');
  const statusFilter=agencyManagementTab==='all'
    ?'<label>状态<select name="status">'+opts(['启用','禁用','已删除'],agencyManagementStatus,'全部状态')+'</select></label>':'';
  const reviewButtons=agencyManagementTab==='pending'?'<button class="primary" type="submit" value="approved">批量审核通过</button><button type="submit" value="rejected">批量审核不通过</button>':'';
  const sourceBatchButton=agencyManagementTab==='all'?'<button type="button" onclick="openAgencySourceEditor(selectedAgencyManagementProjects(this.form))">调整项目来源</button>':'';
  const reviewTable='<form onsubmit="reviewAgencyProjectsBatch(event)"><div class="toolbar"><label><input type="checkbox" onchange="selectAgencyProjectReviews(this)">全选当前页</label>'+reviewButtons+sourceBatchButton+'<button type="button" onclick="exportAgencyManagementProjects(this.form)">批量导出</button><span class="error" role="alert"></span></div>'+table+'</form>';
  document.getElementById('app').innerHTML='<h1>机构项目管理</h1><form class="project-management-filters" onsubmit="filterAgencyProjectManagement(event)"><label>项目名称<input name="projectName" value="'+esc(agencyManagementName)+'" placeholder="输入项目名称" oninput="limitAgencyInput(this,35,null,true)"></label><span>检测机构</span>'+agencyMultiFilter('agency',agencyNames,agencyManagementAgency,'全部机构')+'<label>项目来源<select name="source"><option value="">全部来源</option>'+sourceOptions+'</select></label><label>检测方法<input name="method" value="'+esc(agencyManagementMethod)+'" placeholder="输入检测方法" oninput="limitAgencyInput(this,35,null,true)"></label>'+statusFilter+'<button class="primary">查询</button><button type="button" onclick="resetAgencyProjectManagement()">重置</button></form><div class="tabs">'+tabs+'</div>'+reviewTable+page.footer;
}
function selectAgencyProjectReviews(input){
  for(const checkbox of input.form.querySelectorAll('[name="reviewProject"]'))checkbox.checked=input.checked;
}
function selectedAgencyManagementProjects(form){
  return new FormData(form).getAll('reviewProject');
}
function agencyManagementProjectRows(keys){
  return [...new Set(keys)].map(key=>{
    const [agency,id,flowId]=JSON.parse(key),config=agencyDirectory[agency];
    if(!config)return {agency};
    if(!flowId)return agencyProjectListRows(agency,config,'all').find(({project})=>project.id===id)||{agency};
    const flow=agencyProjectFlows(config).find(item=>item.id===flowId&&item.projectId===id);
    return flow?agencyProjectListRows(agency,config,flow.status).find(item=>item.flow?.id===flowId)||{agency}:{agency};
  });
}
function toggleManagedAgencyProjectEnabled(key){
  if(portalMode!=='business'||view!=='agency-project-management'||agencyManagementTab!=='all')return;
  const row=agencyManagementProjectRows([key])[0],project=row?.base;
  if(project?.reviewStatus!=='approved'||project.deletedAt)return;
  const previous=project.enabled;
  project.enabled=previous===false;
  if(!persistAgencyDirectory()){project.enabled=previous;return;}
  renderAgencyProjectManagement();toast(project.enabled?'项目已启用':'项目已禁用');
}
async function exportAgencyManagementProjects(form){
  if(view!=='agency-project-management')return;
  const rows=agencyManagementProjectRows(selectedAgencyManagementProjects(form));
  if(!rows.length||rows.some(({project})=>!project)){form.querySelector('.error').textContent='请选择要导出的项目';return;}
  const columns=agencyProjectColumns(true,agencyManagementTab);
  const csv=[columns.map(([label])=>label),...rows.map(({agency,project,flow})=>columns.map(([label,value])=>{
    const change=agencyProjectFieldChange(label,value,agency,flow);
    return change?(change.before?change.before+' → '+change.after:change.after):value(project,agency);
  }))];
  await downloadTableWorkbook(csv,'机构项目数据');
  form.querySelector('.error').textContent='';
}
function openAgencySourceEditor(keys){
  if(view!=='agency-project-management'||agencyManagementTab!=='all')return;
  const rows=agencyManagementProjectRows(keys);
  if(!rows.length||rows.some(({project,base})=>!project||base?.deletedAt)){
    const error=document.querySelector('#app form[onsubmit="reviewAgencyProjectsBatch(event)"] .error');
    if(error)error.textContent='请选择未删除的项目调整来源';
    return;
  }
  const title=rows.length===1?'调整项目来源':'批量调整项目来源';
  const bulk=rows.length>1
    ?'<div class="project-management-filters"><label>统一设置项目来源<select onchange="applyAgencyProjectSource(this)">'+opts(agencyProjectSources,'','请选择')+'</select></label><span>已选 '+rows.length+' 个项目</span></div>':'';
  const projectKeys=[...new Set(keys)];
  const entries=rows.map(({agency,project},index)=>{
    const agencyLabel=agencyProjectAgencyLabel(agency,project);
    const source=project.contractSource||'';
    return '<tr><td>'+esc(agencyLabel)+'</td><td>'+esc(project.name)+'</td><td>'+esc(project.method||'')+'</td><td>'+esc(source)+'</td>'
      +'<td><input type="hidden" name="project" value="'+esc(projectKeys[index])+'"><select required name="source" aria-label="'+esc(agencyLabel+' '+project.name+' '+(project.method||'')+' 新项目来源')+'">'+opts(agencyProjectSources,source,'请选择')+'</select></td></tr>';
  }).join('');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-source-title" style="width:920px"><div class="dialoghead"><h2 id="agency-source-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div>'
    +'<form class="agency-project-dialog-form" onsubmit="saveAgencyProjectSources(event)"><div class="dialogbody">'+bulk
    +'<div class="tablewrap"><table class="project-management-table"><thead><tr><th>检测机构</th><th>检测项目</th><th>检测方法</th><th>当前项目来源</th><th><span class="required-star" aria-hidden="true">*</span>新项目来源</th></tr></thead><tbody>'+entries+'</tbody></table></div>'
    +'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">保存</button></div></form></section></div>';
}
function applyAgencyProjectSource(select){
  if(!agencyProjectSources.includes(select.value))return;
  for(const field of select.form.querySelectorAll('select[name="source"]'))field.value=select.value;
}
function saveAgencyProjectSources(event){
  event.preventDefault();
  if(view!=='agency-project-management'||agencyManagementTab!=='all')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const sources=data.getAll('source'),rows=agencyManagementProjectRows(data.getAll('project'));
  if(sources.length!==rows.length||sources.some(source=>!agencyProjectSources.includes(source))){error.textContent='请为每个项目选择项目来源';return;}
  if(!rows.length||rows.some(({project})=>!project)){error.textContent='项目已变化，请重新选择';return;}
  if(rows.some(({agency,base,flow})=>base?.deletedAt||(flow||!base||agencyProjectLocked(base,agencyDirectory[agency])))){
    error.textContent='所选项目已删除或已有待审核审批流，无法调整项目来源';return;
  }
  const rollback=[];
  for(const [index,{agency,base,project}] of rows.entries()){
    const value=sources[index];
    if(project.contractSource===value)continue;
    const previous=base.contractSource;
    rollback.push(()=>{base.contractSource=previous;});
    base.contractSource=value;
  }
  if(!rollback.length){closeModal();toast('项目来源未变更');return;}
  if(!persistAgencyDirectory()){rollback.reverse().forEach(restore=>restore());return;}
  closeModal();renderAgencyProjectManagement();
  toast('项目来源已更新');
}
function reviewAgencyProjectsBatch(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const selected=data.getAll('reviewProject').map(value=>JSON.parse(value));
  if(!selected.length){error.textContent='请先勾选待审核项目。';return;}
  const decision=event.submitter?.value;
  if(!['approved','rejected'].includes(decision)){error.textContent='请选择审核结果';return;}
  if(decision==='approved')applyAgencyProjectReview(selected,true);
  else openAgencyProjectRejection(selected);
}
function reviewAgencyProject({agency,id,flowId},approved){
  const selected=[[agency,id,flowId]];
  if(approved)applyAgencyProjectReview(selected,true);
  else openAgencyProjectRejection(selected);
}
function updateAgencyReviewRemark(input){
  const allowed=Array.from(input.value.replace(/[^\p{Script=Han}\p{Script=Latin}\p{N}\p{P}\p{Zs}\r\n]/gu,''));
  const overLimit=allowed.length>200;
  const value=allowed.slice(0,200).join('');
  if(value!==input.value)input.value=value;
  input.form.querySelector('.error').textContent=overLimit?'超出200字限制，不可输入。':'';
  return value.trim();
}
function openAgencyProjectRejection(selected,notice=''){
  if(portalMode!=='business'||view!=='agency-project-management')return;
  const rows=agencyManagementProjectRows(selected.map(key=>JSON.stringify(key)));
  if(!rows.length||rows.some(({base,flow})=>!base||base.deletedAt||flow?.status!=='pending')){
    renderAgencyProjectManagement();toast('审批流状态已变化，请重新选择。');return;
  }
  const keys=[...new Set(selected.map(key=>JSON.stringify(key)))];
  const bulk=rows.length>1?'<label class="label" for="agency-project-common-remark">统一审核备注</label><div class="actions"><textarea id="agency-project-common-remark" name="commonRemark" rows="2" style="flex:1" oninput="updateAgencyReviewRemark(this)"></textarea><button type="button" onclick="fillAgencyProjectReviewRemarks(this.form)">应用到全部</button></div>':'';
  const entries=rows.map(({agency,flow},index)=>{
    const project=flow.project;
    return '<tr><td>'+esc(agencyProjectAgencyLabel(agency,project))+'</td><td>'+esc(project.name)+'</td><td>'+esc(project.method||'')+'</td>'
      +'<td><input type="hidden" name="project" value="'+esc(keys[index])+'"><textarea name="remark" aria-label="第'+(index+1)+'行 '+esc(project.name)+'审核备注" rows="2" style="width:100%;min-width:220px" placeholder="请输入审核备注" oninput="updateAgencyReviewRemark(this)"></textarea></td></tr>';
  }).join('');
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="agency-project-reject-title" style="width:880px"><div class="dialoghead"><h2 id="agency-project-reject-title">项目审核不通过</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div>'
    +'<form class="agency-project-dialog-form" onsubmit="submitAgencyProjectRejection(event)"><div class="dialogbody">'+(notice?'<p>'+esc(notice)+'</p>':'')+bulk
    +'<div class="tablewrap"><table class="project-management-table"><thead><tr><th>检测机构</th><th>项目名称</th><th>检测方法</th><th>审核备注</th></tr></thead><tbody>'+entries+'</tbody></table></div><p class="error" role="status"></p></div>'
    +'<div class="dialogfooter"><button type="button" onclick="closeModal()">'+(notice?'关闭':'取消')+'</button><button class="primary">确认不通过</button></div></form></section></div>';
}
function fillAgencyProjectReviewRemarks(form){
  const value=updateAgencyReviewRemark(form.elements.commonRemark);
  for(const input of form.querySelectorAll('textarea[name="remark"]'))input.value=value;
}
function submitAgencyProjectRejection(event){
  event.preventDefault();
  const form=event.currentTarget,keys=new FormData(form).getAll('project');
  const inputs=[...form.querySelectorAll('textarea[name="remark"]')];
  if(keys.length!==inputs.length){toast('项目列表已变化，请重新选择');return;}
  const remarks=new Map(keys.map((key,index)=>[key,updateAgencyReviewRemark(inputs[index])]));
  applyAgencyProjectReview(keys.map(key=>JSON.parse(key)),false,remarks);
}
function applyAgencyProjectReview(selected,approved,remarks=new Map()){
  if(portalMode!=='business'||view!=='agency-project-management')return;
  const rows=agencyManagementProjectRows(selected.map(key=>JSON.stringify(key)));
  if(!rows.length||rows.some(({base,flow})=>!base||base.deletedAt||flow?.status!=='pending')){
    renderAgencyProjectManagement();toast('审批流状态已变化，请重新选择。');return;
  }
  if(approved&&rows.some(({agency,base,flow})=>
    agencyProjectConflictKeys(agency,agencyProjectCategory(agency,flow.project),base.id).has(agencyProjectKey(flow.project)))){
    openAgencyProjectRejection(selected,'同一机构下，同名项目的检测方法重复，无法通过。请审核不通过后联系机构重新提交。');return;
  }
  const now=new Date().toISOString(),rollback=[];
  for(const {agency,base,flow} of rows){
    const previousProject={...base},previousFlow={...flow};
    rollback.push(()=>{
      for(const key of Object.keys(base))if(!Object.hasOwn(previousProject,key))delete base[key];
      for(const key of Object.keys(flow))if(!Object.hasOwn(previousFlow,key))delete flow[key];
      Object.assign(base,previousProject);Object.assign(flow,previousFlow);
    });
    flow.status=approved?'approved':'rejected';flow.reviewedAt=now;flow.reviewedBy=currentOperator;flow.reviewRemark=approved?'':remarks.get(JSON.stringify([agency,base.id,flow.id]))||'';
    if(approved){
      const {id,createdAt,createdBy}=base;
      const data={...flow.project};
      if(!data.specialQuote&&data.publicPrice>0){
        data.price=agencyCatalogReferencePrice(data.publicPrice,agencyCatalogDiscount(agency,agencyProjectCategory(agency,data)));
        data.actualDiscount=agencyCatalogActualDiscount(data.price,data.publicPrice);
      }
      const enabled=base.reviewStatus==='approved'?base.enabled!==false:true;
      Object.assign(base,data,{id,createdAt,createdBy,approvedAt:now,reviewedAt:now,reviewStatus:'approved',enabled});
    }else if(base.reviewStatus==='pending'){
      base.reviewStatus='rejected';base.reviewedAt=now;base.enabled=false;
    }
  }
  if(!persistAgencyDirectory()){rollback.reverse().forEach(restore=>restore());return;}
  if(approved){for(const {agency,base} of rows)syncAgencyTaskPrices(agency,agencyProjectCategory(agency,base),base.id);}
  if(!approved)closeModal();
  renderAgencyProjectManagement();
  toast(approved?'已审核通过'+rows.length+'条审批流。':'已驳回'+rows.length+'条审批流。');
}
function agencyButtonAllowed(button){
  const handler=button.getAttribute('onclick')||'';
  const name=handler.match(/^\s*(\w+)\(/)?.[1];
  if(!name||agencyNavigationHandlers.has(name))return true;
  const page=view==='detail'?'taskDetail':tabFilter;
  if(agencyViewHandlers.has(name))return agencyAllowed(page);
  if(name==='openDetail')return agencyAllowed('taskDetail')&&(tabFilter==='全部任务'||agencyAllowed(agencyButtonKey(tabFilter,'detail')));
  if(name==='searchList'||name==='clearSearch')return AGENCY_TABS.includes(page)&&agencyAllowed(page);
  let action=agencyHandlerActions.get(name);
  if(name==='openBatchAcceptance')action=agencyBatchActions[handler.match(/openBatchAcceptance\('([^']+)'\)/)?.[1]];
  if(name==='applyBatchAcceptance')action=agencyBatchActions[batchAction];
  if(agencyIdentity()?.member.role==='platform')return false;
  if((page==='全部任务'||page==='taskDetail')&&acceptanceButtons.includes(action)){
    return agencyAllowed(page)&&agencyAllowed(agencyButtonKey('确认接单中',action));
  }
  if(page==='全部任务'&&reportButtons.includes(action)){
    return agencyAllowed(page)&&agencyAllowed(agencyButtonKey('已进单',action));
  }
  return action?agencyAllowed(agencyButtonKey(page,action)):agencyIdentity()?.member.role==='admin';
}
function refreshAgencyButtons(){
  if(portalMode!=='agency'||view==='agency-page')return;
  for(const button of document.querySelectorAll('#app button[onclick],#modal button[onclick]'))button.classList.toggle('agency-permission-hidden',!agencyButtonAllowed(button));
  if(view==='detail'){
    const canSaveMain=agencyButtonAllowed({getAttribute:()=> 'saveMainTaskInfo()'}), canSaveSub=agencyButtonAllowed({getAttribute:()=> 'saveSubtask()'});
    for(const field of document.querySelectorAll('#app input,#app select,#app textarea')){
      const inSub=!!field.closest('[data-subtask]');
      if(inSub?!canSaveSub:!canSaveMain||!/^main-sampling-(amount|fee|remark)$/.test(field.id))field.disabled=true;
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
  if(portalMode==='agency'&&agencyPhone&&!agencyIdentity())logoutAgency();
});
syncPortalNavigation();
