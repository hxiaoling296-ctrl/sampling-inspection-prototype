let inspectionAgencyCategory='食品';
let inspectionAgencyPage='agencies';
let inspectionAgencyMemberFilters={agency:'',name:'',phone:'',status:''};

function inspectionAgencyNames(category){
  const listed=category==='食品'?FOOD_AGENCIES:DAILY_AGENCIES;
  return [...new Set([...listed,...Object.keys(agencyDirectory).filter(agency=>agencyProjectCategories(agency).includes(category))])];
}

function showInspectionAgencies(category='食品'){
  discardPendingSubtasks();clearDetailImageThumbnails();closeModal();
  portalMode='business';view='inspection-agencies';currentId='';
  inspectionAgencyCategory=category==='日用'?'日用':'食品';
  inspectionAgencyPage='agencies';
  resetManagementPage('inspectionAgencies');syncPortalNavigation();syncNotes();renderInspectionAgencies();
}
function inspectionAgencyAdmins(agency,category){
  return (agencyDirectory[agency]?.members||[]).filter(member=>
    member.role==='admin'&&member.status!=='deleted'&&agencyMemberCategory(agency,member)===category);
}
function renderInspectionAgencies(){
  if(inspectionAgencyPage==='members'){renderInspectionAgencyMembers();return;}
  const category=inspectionAgencyCategory;
  const page=managementPage(inspectionAgencyNames(category),'inspectionAgencies',renderInspectionAgencies);
  const tabs=['食品','日用'].map(label=>'<button type="button" class="'+(category===label?'selected':'')+'" data-category="'+label+'" onclick="showInspectionAgencies(this.dataset.category)">'+label+'</button>').join('');
  const rows=page.rows.map(agency=>{
    const attr=' data-agency="'+esc(agency)+'"';
    const admins=inspectionAgencyAdmins(agency,category).map(admin=>'<div>'+esc(admin.name)+' · '+esc(admin.phone)+' <button type="button" class="link"'+attr+' data-phone="'+esc(admin.phone)+'" onclick="openInspectionAgencyAdmin(this.dataset.agency,this.dataset.phone)">编辑</button> <button type="button" class="link"'+attr+' data-phone="'+esc(admin.phone)+'" onclick="openInspectionAgencyAdminDelete(this.dataset.agency,this.dataset.phone)">删除</button></div>').join('');
    return '<tr><td>'+esc(category+'-'+agency)+'</td><td>'+esc(agencyNumberCode(agency,category==='食品'?'SP':'RY')||'未配置')+'</td><td>'+esc(agencyCatalogDiscountLabel(agencyCatalogDiscount(agency,category)*10))+'</td><td>'+admins+'</td><td>'+agencyAuthorizationPreview(agencyDirectory[agency]?.authorizationImages?.[category]||(agencyProjectCategories(agency)[0]===category?agencyDirectory[agency]?.authorizationImage:null))+'</td><td><div class="actions project-review-actions"><button type="button" class="link"'+attr+' onclick="openInspectionAgencyDiscount(this.dataset.agency)">编辑合同折扣</button><button type="button" class="link"'+attr+' onclick="openInspectionAgencyAdmin(this.dataset.agency)">新增管理员</button></div></td></tr>';
  }).join('');
  document.getElementById('app').innerHTML='<h1>抽检机构管理</h1>'+inspectionAgencyTabs()+'<div class="tabs">'+tabs+'</div><div class="tablewrap"><table class="project-management-table"><thead><tr><th scope="col">抽检机构</th><th scope="col">机构缩写</th><th scope="col">合同折扣</th><th scope="col">机构管理员</th><th scope="col">授权文件图片</th><th scope="col">操作</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6" class="empty">暂无符合条件的机构</td></tr>')+'</tbody></table></div>'+page.footer;
}

function inspectionAgencyDialog(agency,title,fields,handler,confirmLabel='保存'){
  const category=inspectionAgencyCategory;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="inspection-agency-title" style="width:500px"><div class="dialoghead"><h2 id="inspection-agency-title">'+title+'</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" onsubmit="'+handler+'"><div class="dialogbody"><p>'+esc(category+'-'+agency)+'</p><input type="hidden" name="agency" value="'+esc(agency)+'"><input type="hidden" name="category" value="'+category+'">'+fields+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">'+confirmLabel+'</button></div></form></section></div>';
}
function canEditInspectionAgency(agency,category){
  return portalMode==='business'&&view==='inspection-agencies'&&category===inspectionAgencyCategory&&inspectionAgencyNames(category).includes(agency);
}
function openInspectionAgencyDiscount(agency){
  if(!canEditInspectionAgency(agency,inspectionAgencyCategory))return;
  const discount=(agencyCatalogDiscount(agency,inspectionAgencyCategory)*10).toFixed(2);
  const field=agencyField('合同折扣（折）','discount',discount,'type="number" min="0" max="10" step="0.01" required');
  inspectionAgencyDialog(agency,'编辑合同折扣',field+'<p>3 折表示机构公开价乘以 0.3。</p>','saveInspectionAgencyDiscount(event)');
}
function saveInspectionAgencyDiscount(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const agency=data.get('agency'),category=data.get('category'),value=String(data.get('discount')||'').trim();
  if(!canEditInspectionAgency(agency,category))return;
  if(!/^\d+(?:\.\d{1,2})?$/.test(value)||Number(value)>10){error.textContent='请输入 0 到 10 之间的折扣，最多两位小数';return;}
  const current=agencyDirectory[agency];
  const rate=Number((Number(value)/10).toFixed(3));
  const config=current||{members:[],projects:[],permissionLayout:3};
  const projects=config.projects.map(project=>{
    if(agencyProjectCategory(agency,project)!==category||project.specialQuote||!(project.publicPrice>0))return project;
    const price=agencyCatalogReferencePrice(project.publicPrice,rate);
    return {...project,price,actualDiscount:agencyCatalogActualDiscount(price,project.publicPrice)};
  });
  agencyDirectory[agency]={...config,projects,projectDiscounts:{...config.projectDiscounts,[category]:rate}};
  if(!persistAgencyDirectory()){
    if(current)agencyDirectory[agency]=current;else delete agencyDirectory[agency];
    return;
  }
  closeModal();renderInspectionAgencies();toast('合同折扣已保存');
}

function openInspectionAgencyAdmin(agency,phone=''){
  if(!canEditInspectionAgency(agency,inspectionAgencyCategory))return;
  const admin=inspectionAgencyAdmins(agency,inspectionAgencyCategory).find(member=>member.phone===phone);
  if(phone&&!admin)return;
  const fields='<div class="agency-form"><input type="hidden" name="oldPhone" value="'+esc(phone)+'">'
    +agencyField('管理员姓名','name',admin?.name,'maxlength="30" required')
    +agencyField('管理员手机号','phone',admin?.phone,'type="tel" inputmode="numeric" maxlength="11" required')+(admin?'':agencyAuthorizationField(null,false))+'</div>';
  inspectionAgencyDialog(agency,admin?'编辑机构管理员':'新增机构管理员',fields,'saveInspectionAgencyAdmin(event)');
}
async function saveInspectionAgencyAdmin(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const agency=data.get('agency'),category=data.get('category'),oldPhone=String(data.get('oldPhone')||'');
  if(!canEditInspectionAgency(agency,category))return;
  const phone=String(data.get('phone')||'').trim(),name=String(data.get('name')||'').trim();
  if(!name||name.length>30||!/^1\d{10}$/.test(phone)){error.textContent='请填写管理员姓名和有效的 11 位手机号';return;}
  const admin=inspectionAgencyAdmins(agency,category).find(member=>member.phone===oldPhone);
  if(oldPhone&&!admin){error.textContent='该管理员已变更，请重新打开弹窗';return;}
  if(phone!==oldPhone&&agencyMemberPhoneTaken(phone)){error.textContent='该手机号已登记';return;}
  const current=agencyDirectory[agency];
  const config=current||{members:[],projects:[],permissionLayout:3};
  const file=data.get('authorizationImage');
  let authorizationImage;
  if(!admin&&file?.size){
    authorizationImage=await uploadAgencyAuthorization(form,file);
    if(!authorizationImage)return;
    if(!form.isConnected||!canEditInspectionAgency(agency,category)||agencyDirectory[agency]!==current||agencyMemberPhoneTaken(phone)){
      discardAgencyAuthorization(authorizationImage);error.textContent='机构信息或手机号已变化，请重新检查';return;
    }
  }
  const next=admin?{...admin,name,phone}:{name,phone,role:'admin',category,rights:[],status:'active',authorizationImage};
  const members=admin?config.members.map(member=>member===admin?next:member):[...config.members,next];
  agencyDirectory[agency]={...config,members};
  if(!persistAgencyDirectory()){
    if(current)agencyDirectory[agency]=current;else delete agencyDirectory[agency];
    discardAgencyAuthorization(authorizationImage);return;
  }
  if(oldPhone&&agencyPhone===oldPhone&&phone!==oldPhone){
    agencyPhone=phone;
    try{sessionStorage.setItem(agencySessionKey,phone);}catch(error){}
  }
  closeModal();renderInspectionAgencies();toast('机构管理员已保存');
}

function openInspectionAgencyAdminDelete(agency,phone){
  const category=inspectionAgencyCategory;
  if(!canEditInspectionAgency(agency,category))return;
  const admin=inspectionAgencyAdmins(agency,category).find(member=>member.phone===phone);
  if(!admin)return;
  inspectionAgencyDialog(agency,'删除机构管理员','<p>确定删除「'+esc(admin.name)+'」？删除后该管理员无法登录。</p><input type="hidden" name="phone" value="'+esc(phone)+'">','deleteInspectionAgencyAdmin(event)','确认删除');
}
function deleteInspectionAgencyAdmin(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const agency=data.get('agency'),category=data.get('category'),phone=data.get('phone');
  if(!canEditInspectionAgency(agency,category))return;
  const admin=inspectionAgencyAdmins(agency,category).find(member=>member.phone===phone);
  if(!admin)return;
  const previous=admin.status;
  admin.status='deleted';
  if(!persistAgencyDirectory()){
    if(previous===undefined)delete admin.status;else admin.status=previous;
    return;
  }
  if(agencyPhone===phone){
    agencyPhone='';
    try{sessionStorage.removeItem(agencySessionKey);}catch(error){}
  }
  closeModal();renderInspectionAgencies();toast('机构管理员已删除');
}

function inspectionAgencyTabs(){
  const pages=[['agencies','机构管理'],['members','机构成员管理']];
  return '<div class="tabs">'+pages.map(([key,label])=>'<button type="button" class="'+(inspectionAgencyPage===key?'selected':'')+'" data-page="'+key+'" onclick="switchInspectionAgencyPage(this.dataset.page)">'+label+'</button>').join('')+'</div>';
}
function switchInspectionAgencyPage(page){
  if(portalMode!=='business'||view!=='inspection-agencies'||!['agencies','members'].includes(page))return;
  inspectionAgencyPage=page;
  resetManagementPage(page==='members'?'inspectionAgencyMembers':'inspectionAgencies');
  renderInspectionAgencies();
}
function applyInspectionAgencyMemberFilters(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  inspectionAgencyMemberFilters=Object.fromEntries(Object.keys(inspectionAgencyMemberFilters).map(key=>[key,String(data.get(key)||'').trim()]));
  resetInspectionAgencyMemberPage();
}
function resetInspectionAgencyMemberFilters(){
  inspectionAgencyMemberFilters={agency:'',name:'',phone:'',status:''};
  resetInspectionAgencyMemberPage();
}
function resetInspectionAgencyMemberPage(){
  resetManagementPage('inspectionAgencyMembers');
  renderInspectionAgencyMembers();
}
function renderInspectionAgencyMembers(){
  const entries=Object.entries(agencyDirectory).flatMap(([agency,config])=>config.members.map(member=>{
    const candidate=member.status==='deleted'?member:member.pendingApproval||member;
    return {agency,config,member,candidate,label:agencyMemberCategory(agency,candidate)+'-'+agency,status:agencyMemberStatusLabel(member)};
  }));
  const {agency:agencyFilter,name,phone,status:statusFilter}=inspectionAgencyMemberFilters;
  const agencyOptions=[...new Set(entries.map(entry=>entry.label))];
  const filters='<form class="project-management-filters" onsubmit="applyInspectionAgencyMemberFilters(event)"><label>机构<select name="agency">'+opts(agencyOptions,agencyFilter,'全部机构')+'</select></label><label>成员姓名<input name="name" value="'+esc(name)+'" placeholder="输入成员姓名"></label><label>手机号<input name="phone" type="tel" inputmode="numeric" maxlength="11" value="'+esc(phone)+'" placeholder="输入手机号"></label><label>状态<select name="status">'+opts(['待审核','已启用','审核不通过','已删除'],statusFilter,'全部状态')+'</select></label><button class="primary">查询</button><button type="button" onclick="resetInspectionAgencyMemberFilters()">重置</button></form>';
  const matching=entries.filter(({label,member,candidate,status})=>
    (!agencyFilter||label===agencyFilter)
    &&(!name||String(candidate.name||'').toLowerCase().includes(name.toLowerCase()))
    &&(!phone||String(member.phone||'').includes(phone)||String(candidate.phone||'').includes(phone))
    &&(!statusFilter||status===statusFilter));
  matching.sort((a,b)=>Number(!!b.member.pendingApproval&&b.member.status!=='deleted')-Number(!!a.member.pendingApproval&&a.member.status!=='deleted'));
  const page=managementPage(matching,'inspectionAgencyMembers',renderInspectionAgencyMembers);
  const rows=page.rows.map(({agency,config,member,candidate,label,status})=>{
    const role=config.roles?.find(item=>item.id===candidate.roleId)?.name||agencyRoleNames[candidate.role];
    const actions=member.status!=='deleted'&&member.pendingApproval
      ?'<div class="actions project-review-actions" data-agency="'+esc(agency)+'" data-member="'+esc(agencyMemberKey(member))+'"><button type="button" class="link" onclick="reviewInspectionAgencyMember(this.parentElement.dataset,true)">审核通过</button><button type="button" class="link" onclick="openInspectionAgencyMemberRejection(this.parentElement.dataset)">审核不通过</button></div>':'';
    const result=member.status==='deleted'?'':member.reviewStatus==='rejected'?'审核不通过':member.reviewStatus==='approved'?'审核通过':'';
    return '<tr><td>'+esc(label)+'</td><td>'+esc(candidate.name)+'</td><td>'+esc(member.phone)+(candidate.phone!==member.phone?' → '+esc(candidate.phone):'')+'</td><td>'+esc(role||'')+'</td><td>'+status+'</td><td>'+agencyAuthorizationPreview(candidate.authorizationImage)+'</td><td>'+result+'</td><td>'+esc(member.reviewStatus==='rejected'?member.reviewRemark||'':'')+'</td><td>'+actions+'</td></tr>';
  }).join('');
  document.getElementById('app').innerHTML='<h1>抽检机构管理</h1>'+inspectionAgencyTabs()+filters+'<div class="tablewrap"><table class="project-management-table"><thead><tr><th>抽检机构</th><th>姓名</th><th>手机号</th><th>角色</th><th>状态</th><th>授权文件图片</th><th>审核结果</th><th>审核备注</th><th>操作</th></tr></thead><tbody>'+(rows||'<tr><td colspan="9" class="empty">暂无符合条件的机构成员</td></tr>')+'</tbody></table></div>'+page.footer;
}
function openInspectionAgencyMemberRejection({agency,member:key}){
  if(portalMode!=='business'||view!=='inspection-agencies'||inspectionAgencyPage!=='members')return;
  const member=agencyDirectory[agency]?.members.find(item=>agencyMemberKey(item)===key);
  if(!member?.pendingApproval||member.status==='deleted')return;
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="member-rejection-title" style="width:480px"><div class="dialoghead"><h2 id="member-rejection-title">成员审核不通过</h2><button type="button" aria-label="关闭弹窗" onclick="closeModal()">×</button></div><form class="agency-project-dialog-form" data-agency="'+esc(agency)+'" data-member="'+esc(key)+'" onsubmit="submitInspectionAgencyMemberRejection(event)"><div class="dialogbody"><p>'+esc(member.pendingApproval.name)+'</p><label for="member-rejection-remark">审核备注</label><textarea id="member-rejection-remark" name="remark" rows="3" style="width:100%"></textarea></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">确认不通过</button></div></form></section></div>';
}
function submitInspectionAgencyMemberRejection(event){
  event.preventDefault();
  const form=event.currentTarget;
  reviewInspectionAgencyMember(form.dataset,false,form.elements.remark.value.trim());
}
function reviewInspectionAgencyMember({agency,member:key},approved,remark=''){
  if(portalMode!=='business'||view!=='inspection-agencies'||inspectionAgencyPage!=='members')return;
  const config=agencyDirectory[agency],members=config?.members;
  const index=members?.findIndex(member=>agencyMemberKey(member)===key)??-1;
  const current=members?.[index],proposal=current?.pendingApproval;
  if(!proposal||current.status==='deleted')return;
  if(approved&&agencyEnabledPhoneTaken(proposal.phone,current)){toast('申请手机号已存在启用记录，无法通过');return;}
  const approvedRole=!proposal.roleId||config.roles?.some(role=>role.id===proposal.roleId&&role.category===proposal.category);
  if(approved&&!approvedRole){toast('权限角色已变更，请退回后重新提交');return;}
  const next=approved
    ?{...current,...proposal,status:'active',reviewStatus:'approved'}
    :{...current,status:current.status==='pending'?'rejected':current.status,reviewStatus:'rejected',authorizationImage:current.authorizationImage||proposal.authorizationImage};
  delete next.pendingApproval;
  if(approved)delete next.reviewRemark;
  else next.reviewRemark=remark;
  members[index]=next;
  if(!persistAgencyDirectory()){members[index]=current;return;}
  if(!approved)closeModal();
  renderInspectionAgencyMembers();
  toast(approved?'审核通过，成员已启用':'已标记为审核不通过');
}
