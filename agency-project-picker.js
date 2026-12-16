function canAddAgencyProject(t,s){return !!(t&&s?.sent&&['待接单','待采样','核样中','已进单'].includes(t.status)&&!isReviewed(s)&&!isCanceledDetection(s)&&(s.agencyProjects||[]).length<99);}
const AGENCY_PROJECT_FIELDS=[
  ['name','检测项目名称',35,true],
  ['item-type','项目类型',['单项','套餐']],
  ['method','检测方法',35],
  ['limit','判定依据 / 限值',100],
  ['type','项目分类',[['国抽项','国抽'],'与辉要求',['宣称','宣称项目']],true],
  ['source','项目来源',['合同内','合同外']],
  ['remark','项目备注',100],
  ['formula','项目计算公式',100],
  ['attachment','机构附加物',35],
  ['price','机构参考报价（元）',null,true],
  ['actual','机构实际报价（元）',null,true]
];
function agencyProjectFieldsHTML(agency,project){
  const values={...project,'item-type':project?.itemType,type:project?.group,source:project?.contractSource,formula:project?.calculationFormula,attachment:project?.agencyAttachment,actual:project?.actualPrice??project?.price};
  return AGENCY_PROJECT_FIELDS.map(([key,label,rule,required])=>{
    const id='agency-project-'+key,value=values[key]??'';
    const caption='<label class="label" for="'+id+'">'+(required?'<span class="required-star" aria-hidden="true">*</span>':'')+label+'</label>';
    if(Array.isArray(rule)){
      const options=rule.map(option=>{const [key,text]=Array.isArray(option)?option:[option,option];return '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(text)+'</option>';}).join('');
      return caption+'<select id="'+id+'" style="width:100%"><option value="">请选择</option>'+options+'</select>';
    }
    const constraints=rule?'maxlength="'+rule+'"':'type="number" min="0" step="0.01"';
    const behavior=key==='name'?' autocomplete="off" oninput="updateAgencyProjectMatches()"':key==='price'?' oninput="syncAgencyActualQuote()"':key==='actual'?" oninput=\"this.dataset.edited='1'\"":'';
    const matches=key==='name'?'<div id="agency-project-matches" class="agency-project-matches" data-agency="'+esc(agency||'')+'" hidden></div>':'';
    return caption+'<input id="'+id+'" style="width:100%" value="'+esc(value)+'" '+constraints+behavior+'>'+matches;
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
  if(!name.trim())error.textContent='请输入检测项目名称';
  else if(!['国抽项','与辉要求','宣称'].includes(group))error.textContent='请选择项目分类';
  else if(itemType&&!['单项','套餐'].includes(itemType))error.textContent='请选择有效项目类型';
  else if(contractSource&&!['合同内','合同外'].includes(contractSource))error.textContent='请选择有效项目来源';
  else if(agencyAttachment.length>35)error.textContent='机构附加物最多输入35字';
  else if(AGENCY_PROJECT_FIELDS.some(([key,,rule])=>Number.isInteger(rule)&&values[key].length>rule))error.textContent='请按字段字数限制填写';
  else if(!money(price)||!money(actual))error.textContent='请填写机构参考报价和实际报价，金额最多两位小数';
  if(error.textContent)return null;
  return {name:name.trim(),price:Number(price),actualPrice:Number(actual),contractSource,group,itemType,method:method.trim(),limit:limit.trim(),calculationFormula:values.formula.trim(),remark:remark.trim(),agencyAttachment};
}
function approvedAgencyProjectsForTask(t,s){
  const agency=s.agency||t.agency;
  const category=productCategoryGroup(t)==='日用'?'日用':'食品';
  return (agencyDirectory[agency]?.projects||[]).filter(project=>project.reviewStatus==='approved'&&agencyProjectCategory(agency,project)===category);
}
function approvedAgencyProjectSelectHTML(t,s,index){
  const projects=approvedAgencyProjectsForTask(t,s);
  if(!projects.length)return '';
  const options=projects.map(project=>'<option value="'+esc(project.id)+'">'+esc([project.name,project.method].filter(Boolean).join(' · '))+'</option>').join('');
  return '<label class="label" for="agency-approved-project">已审核机构项目</label><select id="agency-approved-project" data-sub-index="'+index+'" style="width:100%" onchange="selectApprovedAgencyProject(this)"><option value="">请选择机构项目</option>'+options+'</select>';
}
function selectApprovedAgencyProject(select){
  const t=task(),s=t?.subs[Number(select.dataset.subIndex)];
  if(!s)return;
  const project=approvedAgencyProjectsForTask(t,s).find(item=>item.id===select.value);
  const matches=document.getElementById('agency-project-matches');
  matches.hidden=true;
  const agency=s.agency||t.agency;
  if(!project){
    for(const key of ['name','method','limit','formula','source','remark','item-type','attachment','type','price','actual']){
      const field=document.getElementById('agency-project-'+key);
      field.value='';field.disabled=false;
    }
    return;
  }
  document.getElementById('agency-project-name').value=project.name;
  fillAgencyProjectMatch(project,agency,project.price);
  for(const [key,value] of [['remark',project.remark],['item-type',project.itemType],['attachment',project.agencyAttachment],['type',project.group]]){
    document.getElementById('agency-project-'+key).value=value||'';
  }
}
function agencyProjectMatches(value){const query=String(value||'').trim().toLowerCase();return query?REFERENCE_PROJECTS.filter(p=>p.name.toLowerCase().includes(query)):[];}
function updateAgencyProjectMatches(){const input=document.getElementById('agency-project-name'),list=document.getElementById('agency-project-matches');if(!input||!list)return;const catalog=document.getElementById('agency-approved-project');if(catalog)catalog.value='';const matches=agencyProjectMatches(input.value);list.innerHTML=matches.map(p=>`<button type="button" class="agency-project-match" data-project-name="${esc(p.name)}" onclick="selectAgencyProjectMatch(this.dataset.projectName)">${esc(p.name)}</button>`).join('');list.hidden=!matches.length;const matched=matches.find(p=>p.name===input.value.trim());for(const id of ['agency-project-method','agency-project-source','agency-project-price'])document.getElementById(id).disabled=!!matched;if(matched)fillAgencyProjectMatch(matched,list.dataset.agency);}
function selectAgencyProjectMatch(name){const list=document.getElementById('agency-project-matches'),p=REFERENCE_PROJECTS.find(p=>p.name===name);if(!list||!p)return;document.getElementById('agency-project-name').value=p.name;fillAgencyProjectMatch(p,list.dataset.agency);list.hidden=true;}
function fillAgencyProjectMatch(p,agency,catalogPrice){document.getElementById('agency-project-method').value=p.method||'';document.getElementById('agency-project-limit').value=p.limit||'';document.getElementById('agency-project-formula').value=p.calculationFormula||'';document.getElementById('agency-project-source').value=catalogPrice===undefined?(p.contractSource||'合同内'):(p.contractSource||'');for(const id of ['agency-project-method','agency-project-source','agency-project-price'])document.getElementById(id).disabled=!!p;const reference=catalogPrice??quotePrice(p,agency),price=document.getElementById('agency-project-price'),actual=document.getElementById('agency-project-actual');if(reference!=null){price.value=Number(reference).toFixed(2);actual.value=price.value;}else{price.value='';actual.value='';price.disabled=false;}}
function syncAgencyActualQuote(){const price=document.getElementById('agency-project-price'),actual=document.getElementById('agency-project-actual');if(!price||!actual)return;if(!actual.dataset.edited)actual.value=price.value;}
function projectsLocked(s){const t=task();return !t||isCanceledDetection(s)||!['草稿','接单失败'].includes(t.status);}
function projectSelectionLocked(s){const t=task();return !t||isCanceledDetection(s)||!['草稿','接单失败'].includes(t.status);}
function applyAcceptanceLocks(t){t.subs.forEach((s,i)=>{const el=document.querySelector(`[data-subtask="${i}"]`);if(!el)return;if(s.createdByAgency&&t.status!=='已进单'){el.querySelectorAll('.subbody input,.subbody select,.subbody button,.subbody textarea').forEach(control=>{const quote=control.closest('.quote-section');const rush=control.matches(`[name="rush-${i}"]`);const sku=control.matches(`[aria-label="子任务${i+1}立项SKU"]`);const category=control.matches(`[aria-label="子任务${i+1}立项要求分类"]`);const project=control.closest('.form-line')?.querySelector('.form-caption')?.textContent==='检测项目';if(!quote&&!rush&&!sku&&!category&&!project&&!control.closest('.subtask-review-notes')&&!control.matches('.subtask-save-button'))control.disabled=true;});}});}
