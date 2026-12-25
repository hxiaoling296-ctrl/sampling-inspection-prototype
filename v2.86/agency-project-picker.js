function canAddAgencyProject(t,s){return !!(t&&s?.sent&&['待接单','待采样','核样中','已进单'].includes(t.status)&&!isReviewed(s)&&!isCanceledDetection(s)&&(s.agencyProjects||[]).length<99);}
const PROJECT_REMARK_MAX_LENGTH=200;
const PROJECT_GROUP_LABELS={'国抽项':'国抽项','国抽风险':'国抽风险','与辉要求':'与辉要求','宣称':'宣称'};
const AGENCY_PROJECT_FIELDS=[
  ['name','检测项目',35,true],
  ['item-type','项目类型',['单项','套餐']],
  ['method','检测方法',35],
  ['limit','判定依据 / 限值',100],
  ['type','项目分类',Object.entries(PROJECT_GROUP_LABELS),true],
  ['source','项目来源',['合同内','合同外']],
  ['remark','项目备注',PROJECT_REMARK_MAX_LENGTH],
  ['formula','项目计算公式',100],
  ['attachment','机构附加物',35],
  ['price','机构参考报价（元）',null,true],
  ['actual','机构实际报价（元）',null,true]
];
function agencyProjectFieldsHTML(agency,project,subIndex){
  const values={...project,'item-type':project?.itemType,type:project?.group,source:project?.contractSource,formula:project?.calculationFormula,attachment:project?.agencyAttachment,actual:project?.actualPrice??project?.price};
  return AGENCY_PROJECT_FIELDS.map(([key,label,rule,required])=>{
    const id='agency-project-'+key,value=values[key]??'';
    const caption='<label class="label" for="'+id+'">'+(required?'<span class="required-star" aria-hidden="true">*</span>':'')+label+'</label>';
    if(Array.isArray(rule)){
      const options=rule.map(option=>{const [key,text]=Array.isArray(option)?option:[option,option];return '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(text)+'</option>';}).join('');
      return caption+'<select id="'+id+'" style="width:100%"><option value="">请选择</option>'+options+'</select>';
    }
    const constraints=rule?'maxlength="'+rule+'"':'type="number" min="0" step="0.01"';
    const behavior=key==='name'?' autocomplete="off" oninput="updateAgencyProjectMatches()"':key==='method'?' list="agency-project-method-options" oninput="applyAgencyProjectMethod()"':key==='price'?' oninput="syncAgencyActualQuote()"':key==='actual'?" oninput=\"this.dataset.edited='1'\"":'';
    const matches=key==='name'?'<div id="agency-project-matches" class="agency-project-matches" data-agency="' +esc(agency||'')+'" data-sub-index="'+subIndex+'" hidden></div><button type="button" class="link" id="agency-project-reselect" onclick="reselectAgencyCatalogProject()" hidden>重新选择项目</button>':'';
    return caption+'<input id="'+id+'" style="width:100%" value="'+esc(value)+'" '+constraints+behavior+'>'+matches+(key==='method'?'<datalist id="agency-project-method-options"></datalist>':'');
  }).join('');
}
function readAgencyProjectFields(error){
  const values=Object.fromEntries(AGENCY_PROJECT_FIELDS.map(([key])=>[key,document.getElementById('agency-project-'+key).value]));
  return validateAgencyProjectFields(values,error);
}
function validateAgencyProjectFields(values,error){
  const {name,method,limit,remark,price,actual}=values;
  const itemType=values['item-type'],group=values.type,contractSource=values.source,agencyAttachment=values.attachment.trim();
  const money=value=>/^\d+(?:\.\d{1,2})?$/.test(value.trim())&&Number.isFinite(Number(value));
  error.textContent='';
  if(!name.trim()||!method.trim())error.textContent='请选择检测项目和检测方法';
  else if(!Object.hasOwn(PROJECT_GROUP_LABELS,group))error.textContent='请选择项目分类';
  else if(itemType&&!['单项','套餐'].includes(itemType))error.textContent='请选择有效项目类型';
  else if(contractSource&&!['合同内','合同外'].includes(contractSource))error.textContent='请选择有效项目来源';
  else if(agencyAttachment.length>35)error.textContent='机构附加物最多输入35字';
  else if(AGENCY_PROJECT_FIELDS.some(([key,,rule])=>Number.isInteger(rule)&&values[key].length>rule))error.textContent='请按字段字数限制填写';
  else if(!money(price)||!money(actual))error.textContent='请填写机构参考报价和实际报价，金额最多两位小数';
  if(error.textContent)return null;
  return {name:name.trim(),price:Number(price),actualPrice:Number(actual),contractSource,group,itemType,method:method.trim(),limit:limit.trim(),calculationFormula:values.formula.trim(),remark:remark.trim(),agencyAttachment};
}
function catalogForAgency(agency,category){
  return (agencyDirectory[agency]?.projects||[]).filter(p=>p.reviewStatus==='approved'&&p.enabled!==false&&!p.deletedAt&&agencyProjectCategory(agency,p)===category);
}
function matchCatalogQuote(catalog,project){
  const matches=catalog.filter(p=>p.name===project.name);
  return matches.find(p=>p.method===project.method)||matches.sort((a,b)=>a.price-b.price)[0];
}
function bindQuote(project,agency,match){
  project.quotePrices||={};project.agencyMatches||={};
  project.quotePrices[agency]=Number(match?.price??0);
  project.agencyMatches[agency]=match?{id:match.id,method:match.method,source:match.contractSource,formula:match.calculationFormula,limit:match.limit}:null;
}
function refreshSubtaskCatalogQuotes(t,sub,agencies=agenciesForTask(t)){
  const selected=selectedProjects(sub);
  for(const agency of agencies){
    const catalog=catalogForAgency(agency,productCategoryGroup(t));
    for(const item of selected)bindQuote(item,agency,matchCatalogQuote(catalog,item));
  }
}
function syncAgencyTaskPrices(agency,category,projectId){
  const projects=agencyDirectory[agency]?.projects||[];
  const catalog=projects.filter(p=>agencyProjectCategory(agency,p)===category&&!p.deletedAt&&(!projectId||p.id===projectId));
  let changed=false;
  for(const t of tasks){
    if(t.paymentConfirmed||t.status.startsWith('已完成')||productCategoryGroup(t)!==category)continue;
    for(const sub of t.subs){
      if(sub.sent&&t.status!=='接单失败'&&(sub.agency||t.agency)!==agency)continue;
      for(const p of sub.projects){
        const linked=p.agencyMatches?.[agency];
        const match=catalog.find(item=>linked?item.id===linked.id:item.reviewStatus==='approved'&&item.enabled!==false&&item.name===p.name&&item.method===p.method);
        if(!match||!linked&&!sub.sent&&!sub.quotesLoaded)continue;
        bindQuote(p,agency,match);changed=true;
      }
      for(const p of sub.agencyProjects||[]){
        if((p.agency||sub.agency||t.agency)!==agency)continue;
        const match=catalog.find(item=>item.id===p.catalogProjectId);if(!match)continue;
        const manual=p.actualOverridden??(p.actualPrice!=null&&p.actualPrice!==p.price);
        p.price=match.price;
        if(!manual)p.actualPrice=match.price;
        changed=true;
      }
    }
  }
  if(changed)save();
}
function approvedAgencyProjectsForTask(t,s){
  const agency=s.agency||t.agency;
  const category=productCategoryGroup(t);
  return catalogForAgency(agency,category);
}
function currentAgencyProjectCatalog(list){
  const t=task(),s=t?.subs[Number(list.dataset.subIndex)];
  return s?approvedAgencyProjectsForTask(t,s):[];
}
function clearAgencyProjectCatalogValues(method){
  if(!method.dataset.catalogId)return;
  delete method.dataset.catalogId;
  document.getElementById('agency-project-reselect').hidden=true;
  document.getElementById('agency-project-name').disabled=false;
  method.disabled=false;
  for(const key of ['limit','formula','source','remark','item-type','attachment','type','price','actual']){
    const field=document.getElementById('agency-project-'+key);
    field.value='';field.disabled=false;
  }
}
function lockTaskCatalogFields(locked){
  for(const key of ['limit','formula','source','item-type','price','type','actual','remark','attachment']){
    const field=document.getElementById('agency-project-'+key);
    field.disabled=locked||!['actual','remark','attachment','type'].includes(key);
    if(locked)field.value='';
  }
}
function initializeTaskCatalogFields(current){
  const method=document.getElementById('agency-project-method');
  if(!current){
    method.disabled=true;lockTaskCatalogFields(true);return;
  }
  const match=currentAgencyProjectCatalog(document.getElementById('agency-project-matches'))
    .find(p=>current.catalogProjectId?p.id===current.catalogProjectId:p.name===current.name&&p.method===current.method);
  if(!match){reselectAgencyCatalogProject();return;}
  document.getElementById('agency-project-name').value=match.name;
  method.value=match.method;
  applyAgencyProjectMethod();
  const actual=document.getElementById('agency-project-actual');
  if(current.actualOverridden??(current.actualPrice!=null&&current.actualPrice!==current.price)){
    actual.value=current.actualPrice;actual.dataset.edited='1';
  }
  for(const [key,value] of [['type',current.group],['remark',current.remark],['attachment',current.agencyAttachment]]){
    if(value!=null)document.getElementById('agency-project-'+key).value=value;
  }
}
function reselectAgencyCatalogProject(){
  const name=document.getElementById('agency-project-name'),method=document.getElementById('agency-project-method');
  clearAgencyProjectCatalogValues(method);
  name.value='';method.value='';delete document.getElementById('agency-project-actual').dataset.edited;
  updateAgencyProjectMatches();name.focus();
}
function updateAgencyProjectMatches(){
  const input=document.getElementById('agency-project-name'),list=document.getElementById('agency-project-matches');
  if(!input||!list)return;
  const method=document.getElementById('agency-project-method'),options=document.getElementById('agency-project-method-options');
  if(method.dataset.catalogId){clearAgencyProjectCatalogValues(method);method.value='';}
  const name=input.value.trim(),query=name.toLowerCase(),catalog=currentAgencyProjectCatalog(list);
  delete document.getElementById('agency-project-actual').dataset.edited;
  const sameName=catalog.filter(p=>p.name===name);
  options.innerHTML=sameName.filter(p=>p.method).map(p=>'<option value="'+esc(p.method)+'"></option>').join('');
  const names=query?[...new Set(catalog.filter(p=>p.name.toLowerCase().includes(query)).map(p=>p.name))]:[];
  list.innerHTML=names.map(item=>'<button type="button" class="agency-project-match" data-project-name="'+esc(item)+'" onclick="selectAgencyProjectMatch(this.dataset.projectName)">'+esc(item)+'</button>').join('');
  list.hidden=!names.length;
  method.disabled=!sameName.length;
  method.value='';
  lockTaskCatalogFields(true);
}
function selectAgencyProjectMatch(name){
  const list=document.getElementById('agency-project-matches');
  document.getElementById('agency-project-name').value=name;
  updateAgencyProjectMatches();list.hidden=true;
  document.getElementById('agency-project-method').focus();
}
function applyAgencyProjectMethod(){
  const list=document.getElementById('agency-project-matches');
  const name=document.getElementById('agency-project-name').value.trim(),method=document.getElementById('agency-project-method');
  const value=method.value.trim();
  const project=currentAgencyProjectCatalog(list).find(item=>item.name===name&&(item.method||'')===value&&value);
  if(!project){clearAgencyProjectCatalogValues(method);lockTaskCatalogFields(true);return;}
  method.dataset.catalogId=project.id;
  lockTaskCatalogFields(false);
  list.hidden=true;
  fillAgencyProjectMatch(project,list.dataset.agency,project.price);
  for(const key of ['name','method','limit','formula','source','price']){
    document.getElementById('agency-project-'+key).disabled=true;
  }
  for(const [key,field] of [['remark','remark'],['item-type','itemType'],['attachment','agencyAttachment'],['type','group']]){
    const input=document.getElementById('agency-project-'+key);
    if(project[field]||key!=='type')input.value=project[field]||'';
    input.disabled=key==='item-type'||!!project[field]&&key!=='remark';
  }
  document.getElementById('agency-project-reselect').hidden=false;
}
function fillAgencyProjectMatch(p,agency,catalogPrice){document.getElementById('agency-project-method').value=p.method||'';document.getElementById('agency-project-limit').value=p.limit||'';document.getElementById('agency-project-formula').value=p.calculationFormula||'';document.getElementById('agency-project-source').value=catalogPrice===undefined?(p.contractSource||'合同内'):(p.contractSource||'');for(const id of ['agency-project-method','agency-project-source','agency-project-price'])document.getElementById(id).disabled=!!p;const reference=catalogPrice??quotePrice(p,agency),price=document.getElementById('agency-project-price'),actual=document.getElementById('agency-project-actual');if(reference!=null){price.value=Number(reference).toFixed(2);actual.value=price.value;}else{price.value='';actual.value='';price.disabled=false;}}
function syncAgencyActualQuote(){const price=document.getElementById('agency-project-price'),actual=document.getElementById('agency-project-actual');if(!price||!actual)return;if(!actual.dataset.edited)actual.value=price.value;}
function projectsLocked(s){const t=task();return !t||isCanceledDetection(s)||!['草稿','接单失败'].includes(t.status);}
function projectSelectionLocked(s){const t=task();return !t||isCanceledDetection(s)||!['草稿','接单失败'].includes(t.status);}
function applyAcceptanceLocks(t){t.subs.forEach((s,i)=>{const el=document.querySelector(`[data-subtask="${i}"]`);if(!el)return;if(s.createdByAgency&&t.status!=='已进单'){el.querySelectorAll('.subbody input,.subbody select,.subbody button,.subbody textarea').forEach(control=>{const quote=control.closest('.quote-section');const rush=control.matches(`[name="rush-${i}"]`);const sku=control.matches(`[aria-label="子任务${i+1}立项SKU"]`);const category=control.matches(`[aria-label="子任务${i+1}立项要求分类"]`);const project=control.closest('.form-line')?.querySelector('.form-caption')?.textContent==='检测项目';if(!quote&&!rush&&!sku&&!category&&!project&&!control.closest('.subtask-review-notes')&&!control.matches('.subtask-save-button'))control.disabled=true;});}});}
