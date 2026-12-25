const filterState={text:{query:'',idquery:'',subquery:'',brandquery:'',plannedSessionQuery:'',reviewDateFrom:'',reviewDateTo:'',entryDateFrom:'',entryDateTo:'',plannedDateFrom:'',plannedDateTo:''},multi:{typequery:[], 'main-status-query':[], 'sub-status-query':[], 'agency-query':[], 'dispatcher-query':[], 'reviewer-query':[], 'category-query':[], 'task-type-query':[], 'billing-month-query':[]}};
const REMEMBER_FILTERS_KEY='sampling-remember-filters-v1-v286';
let rememberFiltersEnabled=false;
try{const remembered=JSON.parse(localStorage.getItem(REMEMBER_FILTERS_KEY)||'null');if(remembered?.enabled){rememberFiltersEnabled=true;for(const key of Object.keys(filterState.text))filterState.text[key]=String(remembered.text?.[key]||'');if(remembered.text?.similarquery)filterState.text.query=[filterState.text.query,remembered.text.similarquery].filter(Boolean).join(',');for(const key of Object.keys(filterState.multi))filterState.multi[key]=Array.isArray(remembered.multi?.[key])?remembered.multi[key].filter(v=>typeof v==='string'):[];}}catch(e){}
function persistRememberedFilters(){try{if(rememberFiltersEnabled)localStorage.setItem(REMEMBER_FILTERS_KEY,JSON.stringify({enabled:true,text:filterState.text,multi:filterState.multi}));else localStorage.removeItem(REMEMBER_FILTERS_KEY);}catch(e){toast('筛选条件保存失败');}}
function toggleRememberFilters(checked){readMultiFilters();rememberFiltersEnabled=checked;persistRememberedFilters();}
function filterTextValues(value){return String(value||'').split(/[\s,，、;；]+/).map(x=>x.trim()).filter(Boolean);}
function taskAgencyFilterOptions(t){
  const category=productCategoryGroup(t)||(agenciesForTask(t)===DAILY_AGENCIES?'日用':'食品');
  return [t.agency,...t.subs.map(s=>s.agency)].filter(Boolean).map(name=>`${category}-${agencyFullName(name)}`);
}
function agencyFilterOptions(){
  const options=[...new Set([
    ...(typeof inspectionAgencyNames==='function'?inspectionAgencyNames('食品'):FOOD_AGENCIES).map(name=>`食品-${name}`),
    ...(typeof inspectionAgencyNames==='function'?inspectionAgencyNames('日用'):DAILY_AGENCIES).map(name=>`日用-${name}`),
    ...tasks.flatMap(taskAgencyFilterOptions)
  ])];
  const selected=filterState.multi['agency-query'];
  if(selected.some(value=>!/^(食品|日用)-/.test(value))){
    // 旧版按机构名称筛选，升级后保留该机构的全部类别。
    const previousNames=selected.map(agencyFullName);
    filterState.multi['agency-query']=options.filter(option=>selected.includes(option)||previousNames.includes(option.slice(3)));
  }
  return options;
}
const agencyHiddenTaskStatuses={
  'main-status-query':['草稿','接单失败'],
  'sub-status-query':['草稿','接单失败','报告合格','报告不合格','内部比对','AB货','报告作废-合格','报告作废-不合格']
};
function isAgencyHiddenFilter(id){
  return portalMode==='agency'&&['plannedSessionQuery','agency-query'].includes(id);
}
function agencyHiddenTaskStatus(id,status){
  return portalMode==='agency'&&!!agencyHiddenTaskStatuses[id]?.includes(status);
}
function activeFilterChoices(id){
  return isAgencyHiddenFilter(id)?[]:filterState.multi[id].filter(status=>!agencyHiddenTaskStatus(id,status));
}
function filterMultiHTML(id,title,options){
  const selected=activeFilterChoices(id);
  const unique=[...new Set(options.filter(option=>option&&!agencyHiddenTaskStatus(id,option)))];
  const searchLimit=id==='agency-query'?30:['main-status-query','sub-status-query','dispatcher-query','reviewer-query','billing-month-query'].includes(id)?10:30;
  const choices=unique.map(value=>`<button type="button" class="multi-filter-choice" value="${esc(value)}" aria-pressed="${selected.includes(value)}" onclick="toggleMultiFilterOption(this)">${esc(value)}</button>`).join('');
  const selectedText=selected.length?selected.join('、'):'全部';
  return `<details class="multi-filter" data-filter="${id}"><summary><span class="multi-filter-title">${esc(title)}</span><span class="multi-filter-value">${esc(selectedText)}</span></summary><div class="multi-filter-options"><input type="search" aria-label="搜索${esc(title)}选项" maxlength="${searchLimit}" placeholder="输入后筛选选项" oninput="filterMultiChoices(this)">${choices||'<span class="muted">暂无选项</span>'}</div></details>`;
}
function toggleMultiFilterOption(button){
  button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
  updateMultiFilterLabel(button.closest('[data-filter]').dataset.filter);
}
function filterMultiChoices(input){
  const keyword=input.value.trim().toLocaleLowerCase();
  input.parentElement.querySelectorAll('.multi-filter-choice').forEach(option=>{
    option.hidden=!!keyword&&!option.textContent.toLocaleLowerCase().includes(keyword);
  });
}
function updateMultiFilterLabel(id){
  const root=document.querySelector(`[data-filter="${id}"]`);
  if(!root)return;
  const selected=[...root.querySelectorAll('.multi-filter-choice[aria-pressed="true"]')].map(option=>option.value);
  root.querySelector('.multi-filter-value').textContent=selected.length?selected.join('、'):'全部';
}
function dateRangeSummary(kind){const from=filterState.text[`${kind}DateFrom`],to=filterState.text[`${kind}DateTo`];return from||to?`${from||'不限'} 至 ${to||'不限'}`:'选择日期范围';}
function updateDateRangeLabel(kind){const root=document.querySelector(`[data-date-range="${kind}"]`);if(!root)return;const from=root.querySelector(`#${kind}DateFrom`)?.value||'',to=root.querySelector(`#${kind}DateTo`)?.value||'';root.querySelector('summary span').textContent=from||to?`${from||'不限'} 至 ${to||'不限'}`:'选择日期范围';}
function dateRangeHTML(kind,title){return `<details class="date-range-filter" data-date-range="${kind}"><summary>${title}<span>${dateRangeSummary(kind)}</span></summary><div class="date-range-options"><label>开始日期<input id="${kind}DateFrom" type="date" value="${esc(filterState.text[`${kind}DateFrom`]||'')}" onchange="updateDateRangeLabel('${kind}')"></label><span>至</span><label>结束日期<input id="${kind}DateTo" type="date" value="${esc(filterState.text[`${kind}DateTo`]||'')}" onchange="updateDateRangeLabel('${kind}')"></label></div></details>`;}
function filtersHTML(){const text=[['query','商品编码/名称/相似品编码','商品编码、名称或相似品编码'],['idquery','主任务单号','主任务单号'],['subquery','子任务单号','子任务单号'],['brandquery','品牌','请输入品牌'],['plannedSessionQuery','计划专场','请输入计划专场']].filter(([id])=>!isAgencyHiddenFilter(id)).map(([id,title,placeholder])=>`<label>${title}<input id="${id}" maxlength="1000" value="${esc(filterState.text[id]||'')}" placeholder="${placeholder}，多值用逗号或空格分隔"></label>`).join('');const dates=dateRangeHTML('entry','进单日期')+dateRangeHTML('review','审核日期')+dateRangeHTML('planned','计划出具报告日期');const multi=[['typequery','抽检类型',TYPES],['category-query','商品类目',[...new Set(tasks.map(productCategoryGroup).filter(Boolean))]],['task-type-query','任务类型',TASK_TYPES],['main-status-query','主任务状态',MAIN_STATUSES],['sub-status-query','子任务状态',SUB_STATUSES],...(!isAgencyHiddenFilter('agency-query')?[['agency-query','抽检机构',agencyFilterOptions()]]:[]),['dispatcher-query','派单人',[...new Set(tasks.map(t=>t.dispatcher).filter(Boolean))]],['reviewer-query','审核人',[...new Set([...REVIEWERS,...tasks.map(t=>t.reportReviewer)].filter(Boolean))]],['billing-month-query','账期月份',[...new Set([...tasks.map(t=>t.billingMonth),...filterState.multi['billing-month-query']].filter(Boolean))].sort().reverse()]].map(([id,title,options])=>filterMultiHTML(id,title,options)).join('');return text+dates+multi+`<label class="remember-filter"><input id="remember-filters" type="checkbox" ${rememberFiltersEnabled?'checked':''} onchange="toggleRememberFilters(this.checked)">记住筛选条件</label>`;}
function readMultiFilters(){
  for(const id of Object.keys(filterState.text)){
    if(!isAgencyHiddenFilter(id))filterState.text[id]=document.getElementById(id)?.value.trim()||'';
  }
  for(const id of Object.keys(filterState.multi)){
    if(isAgencyHiddenFilter(id))continue;
    const previousHidden=filterState.multi[id].filter(value=>agencyHiddenTaskStatus(id,value));
    const selected=[...document.querySelectorAll('[data-filter="'+id+'"] .multi-filter-choice[aria-pressed="true"]')].map(option=>option.value);
    filterState.multi[id]=[...selected,...previousHidden];
  }
  query=filterState.text.query;
  if(rememberFiltersEnabled)persistRememberedFilters();
}
function resetMultiFilters(){
  for(const id of Object.keys(filterState.text))if(!isAgencyHiddenFilter(id))filterState.text[id]='';
  for(const id of Object.keys(filterState.multi)){
    if(!isAgencyHiddenFilter(id))filterState.multi[id]=filterState.multi[id].filter(value=>agencyHiddenTaskStatus(id,value));
  }
  query='';
  if(rememberFiltersEnabled)persistRememberedFilters();
}
function prepareFilterTokens(){
  return Object.fromEntries(['query','idquery','subquery','brandquery','plannedSessionQuery'].map(id=>[id,isAgencyHiddenFilter(id)?[]:filterTextValues(filterState.text[id])]));
}
function matchesMultiFilters(t,tokens=prepareFilterTokens()){
  const text=filterState.text;
  const mainStatuses=activeFilterChoices('main-status-query'),subStatuses=activeFilterChoices('sub-status-query'),agencies=activeFilterChoices('agency-query');
  const any=(id,source)=>!tokens[id].length||tokens[id].some(token=>String(source||'').includes(token));
  const one=(id,value)=>!filterState.multi[id].length||filterState.multi[id].includes(value);
  if(tokens.query.length){
    const productCodes=[t.code,t.name,...t.subs.flatMap(s=>(s.similarProducts||[]).map(p=>p.code))];
    if(!tokens.query.some(token=>productCodes.some(value=>String(value||'').includes(token))))return false;
  }
  if(!any('idquery',t.id)||!any('brandquery',t.brand)||!any('plannedSessionQuery',t.plannedSession))return false;
  if(tokens.subquery.length&&!t.subs.some(s=>tokens.subquery.some(token=>s.id.includes(token))))return false;
  if(text.reviewDateFrom||text.reviewDateTo){
    if(!t.subs.some(s=>{const date=reviewDateText(s.reviewedAt);return date&&(!text.reviewDateFrom||date>=text.reviewDateFrom)&&(!text.reviewDateTo||date<=text.reviewDateTo);}))return false;
  }
  if(text.entryDateFrom||text.entryDateTo){
    const date=reviewDateText(t.enteredAt);
    if(!date||text.entryDateFrom&&date<text.entryDateFrom||text.entryDateTo&&date>text.entryDateTo)return false;
  }
  if(text.plannedDateFrom||text.plannedDateTo){
    if(!t.subs.some(s=>{const date=plannedReportDate(s);return date&&(!text.plannedDateFrom||date>=text.plannedDateFrom)&&(!text.plannedDateTo||date<=text.plannedDateTo);}))return false;
  }
  return one('typequery',t.type)&&one('category-query',productCategoryGroup(t))&&one('task-type-query',t.taskType)&&(!mainStatuses.length||mainStatuses.includes(t.status))
    &&(!subStatuses.length||t.subs.some(s=>subStatuses.includes(subtaskDisplayStatus(t,s))))
    &&(!agencies.length||taskAgencyFilterOptions(t).some(value=>agencies.includes(value)))
    &&one('dispatcher-query',t.dispatcher)&&one('reviewer-query',t.reportReviewer)&&one('billing-month-query',t.billingMonth||'');
}
