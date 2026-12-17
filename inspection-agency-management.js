let inspectionAgencyCategory='食品';
let inspectionAgencyQuery='';

function inspectionAgencyNames(category){
  const listed=category==='食品'?FOOD_AGENCIES:DAILY_AGENCIES;
  return [...new Set([...listed,...Object.keys(agencyDirectory).filter(agency=>agencyProjectCategories(agency).includes(category))])];
}

function showInspectionAgencies(category='食品'){
  discardPendingSubtasks();clearDetailImageThumbnails();closeModal();
  portalMode='business';view='inspection-agencies';currentId='';
  inspectionAgencyCategory=category==='日用'?'日用':'食品';
  resetManagementPage('inspectionAgencies');syncPortalNavigation();syncNotes();renderInspectionAgencies();
}
function filterInspectionAgencies(event){
  event.preventDefault();
  inspectionAgencyQuery=String(new FormData(event.currentTarget).get('query')||'').trim().toLowerCase();
  resetManagementPage('inspectionAgencies');renderInspectionAgencies();
}
function resetInspectionAgencies(){
  inspectionAgencyQuery='';resetManagementPage('inspectionAgencies');renderInspectionAgencies();
}

function inspectionAgencyAdmins(agency,category){
  return (agencyDirectory[agency]?.members||[]).filter(member=>
    member.role==='admin'&&member.status!=='deleted'&&(!member.category||member.category===category));
}
function renderInspectionAgencies(){
  const category=inspectionAgencyCategory;
  const matching=inspectionAgencyNames(category).filter(name=>name.toLowerCase().includes(inspectionAgencyQuery));
  const page=managementPage(matching,'inspectionAgencies',renderInspectionAgencies);
  const tabs=['食品','日用'].map(label=>'<button type="button" class="'+(category===label?'selected':'')+'" data-category="'+label+'" onclick="showInspectionAgencies(this.dataset.category)">'+label+'</button>').join('');
  const rows=page.rows.map(agency=>{
    const attr=' data-agency="'+esc(agency)+'"';
    const admins=inspectionAgencyAdmins(agency,category).map(admin=>'<div>'+esc(admin.name)+' · '+esc(admin.phone)+' <button type="button" class="link"'+attr+' data-phone="'+esc(admin.phone)+'" onclick="openInspectionAgencyAdmin(this.dataset.agency,this.dataset.phone)">编辑</button> <button type="button" class="link"'+attr+' data-phone="'+esc(admin.phone)+'" onclick="openInspectionAgencyAdminDelete(this.dataset.agency,this.dataset.phone)">删除</button></div>').join('');
    return '<tr><td>'+esc(category+'-'+agency)+'</td><td>'+esc(agencyCatalogDiscountLabel(agencyCatalogDiscount(agency,category)*10))+'</td><td>'+admins+'</td><td><div class="actions project-review-actions"><button type="button" class="link"'+attr+' onclick="openInspectionAgencyDiscount(this.dataset.agency)">编辑合同折扣</button><button type="button" class="link"'+attr+' onclick="openInspectionAgencyAdmin(this.dataset.agency)">新增管理员</button></div></td></tr>';
  }).join('');
  document.getElementById('app').innerHTML='<h1>抽检机构管理</h1><form class="project-management-filters" onsubmit="filterInspectionAgencies(event)"><label>机构名称<input name="query" value="'+esc(inspectionAgencyQuery)+'" placeholder="输入机构名称"></label><button class="primary">查询</button><button type="button" onclick="resetInspectionAgencies()">重置</button></form><div class="tabs">'+tabs+'</div><div class="tablewrap"><table class="project-management-table"><thead><tr><th scope="col">抽检机构</th><th scope="col">合同折扣</th><th scope="col">机构管理员</th><th scope="col">操作</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4" class="empty">暂无符合条件的机构</td></tr>')+'</tbody></table></div>'+page.footer;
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
    +agencyField('管理员手机号','phone',admin?.phone,'type="tel" inputmode="numeric" maxlength="11" required')+'</div>';
  inspectionAgencyDialog(agency,admin?'编辑机构管理员':'新增机构管理员',fields,'saveInspectionAgencyAdmin(event)');
}
function saveInspectionAgencyAdmin(event){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const agency=data.get('agency'),category=data.get('category'),oldPhone=String(data.get('oldPhone')||'');
  if(!canEditInspectionAgency(agency,category))return;
  const phone=String(data.get('phone')||'').trim(),name=String(data.get('name')||'').trim();
  if(!name||name.length>30||!/^1\d{10}$/.test(phone)){error.textContent='请填写管理员姓名和有效的 11 位手机号';return;}
  const admin=inspectionAgencyAdmins(agency,category).find(member=>member.phone===oldPhone);
  if(oldPhone&&!admin){error.textContent='该管理员已变更，请重新打开弹窗';return;}
  if(phone!==oldPhone&&findAgencyAccount(phone)){error.textContent='该手机号已登记';return;}
  const current=agencyDirectory[agency];
  const config=current||{members:[],projects:[],permissionLayout:3};
  const next=admin?{...admin,name,phone}:{name,phone,role:'admin',category,rights:[],status:'active'};
  const members=admin?config.members.map(member=>member===admin?next:member):[...config.members,next];
  agencyDirectory[agency]={...config,members};
  if(!persistAgencyDirectory()){
    if(current)agencyDirectory[agency]=current;else delete agencyDirectory[agency];
    return;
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
