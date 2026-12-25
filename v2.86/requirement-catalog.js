const requirementCatalogKey='sampling-requirement-catalog-v1-v286';
let requirementCatalog;
let requirementDraft;
const stagedCategoryDeletes=new Set();
let requirementCategory='食品';
let requirementQuery='';
let requirementSelectedId='';
const collapsedRequirementNodes=new Set();

function loadRequirementCatalog(){
  if(requirementCatalog)return requirementCatalog;
  try{requirementCatalog=JSON.parse(localStorage.getItem(requirementCatalogKey)||'null');}catch(error){}
  if(requirementCatalog)return requirementCatalog;
  const seedPath=(group,path,projectSeed)=>{
    let nodes=requirementCatalog[group];
    for(const [i,name] of path.entries()){
      let node=nodes.find(item=>item.name===name);
      if(!node){node={id:JSON.stringify([group,...path.slice(0,i+1)]),name,projects:i===path.length-1?structuredClone(projectSeed??categoryProjectExamples(name)):[],children:[]};nodes.push(node);}
      nodes=node.children;
    }
  };
  requirementCatalog={食品:[],日用:[]};
  for(const [group,items] of Object.entries(NATIONAL_CATEGORIES)){
    for(const item of items)seedPath('食品',[group,item]);
  }
  for(const [code,product] of Object.entries(CATALOG)){
    const category=product.category?.split(' / ').at(-1);
    if(category)seedPath(/^ry/i.test(code)?'日用':'食品',[category]);
  }
  for(const task of tasks){
    for(const sub of task.subs){
      if(sub.category)seedPath(productCategoryGroup(task)==='日用'?'日用':'食品',sub.category.split(/\s*\/\s*/).slice(0,4),sub.projects||[]);
    }
  }
  return requirementCatalog;
}
function requirementId(){return 'req-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
function requirementNodes(nodes,path=[],parent=null){
  return nodes.flatMap(node=>{
    const names=[...path,node.name];
    return [{node,path:names,parent},...requirementNodes(node.children,names,node)];
  });
}
function requirementLeaf(node){return !!node&&!node.children.length;}
function requirementTaskCategories(task){
  const group=productCategoryGroup(task)==='日用'?'日用':'食品';
  return requirementNodes(loadRequirementCatalog()[group]).filter(({node})=>requirementLeaf(node)&&node.projects.length);
}
function requirementTaskSelection(task,sub){
  const entries=requirementTaskCategories(task);
  return entries.find(({node,path})=>sub.categoryCatalogId?node.id===sub.categoryCatalogId:path.join(' / ')===sub.category?.trim())
    ||(!sub.categoryCatalogId&&entries.find(({node})=>node.name===sub.category?.trim()));
}
function requirementCategoryOptions(task,sub){
  const selected=requirementTaskSelection(task,sub);
  const initial=selected?'<option value="">请选择</option>':sub.category
    ?'<option value="'+esc(sub.category)+'" selected disabled>'+esc(sub.category)+'（原分类）</option>':'<option value="" selected>请选择</option>';
  return initial+requirementTaskCategories(task).map(({node,path})=>{
    const name=esc(path.join(' / '));
    return '<option value="'+name+'"'+(node.id===selected?.node.id?' selected':'')+'>'+name+'</option>';
  }).join('');
}
function requirementProjectsForTask(task,sub){
  return requirementTaskSelection(task,sub)?.node.projects||[];
}
function draftRequirement(task,sub,path=''){
  const entries=requirementTaskCategories(task);
  const sku=sub.fields?.sku||'';
  const known=PRODUCT_SKUS[task.code]?.includes(sku);
  const category=known?CATALOG[task.code]?.category?.split(' / ').at(-1):'';
  const entry=path?entries.find(item=>item.path.join('-')===path):
    entries.find(item=>item.node.name===sku)||entries.find(item=>item.node.name===category);
  sub.category=entry?.path.join(' / ')||'';
  if(entry)sub.categoryCatalogId=entry.node.id;else delete sub.categoryCatalogId;
  sub.projects=(entry?.node.projects||[]).map(p=>({...p,selected:true}));
}
function missingDispatchClassification(task){
  return task.subs.some(sub=>!sub.category?.trim());
}
function editableRequirementCatalog(){
  return requirementDraft||(requirementDraft=structuredClone(loadRequirementCatalog()));
}
function showRequirementCatalog(category='食品'){
  discardPendingSubtasks();clearDetailImageThumbnails();closeModal();
  portalMode='business';view='requirement-catalog';currentId='';
  const group=category==='日用'?'日用':'食品';
  if(group!==requirementCategory){requirementSelectedId='';requirementQuery='';resetManagementPage('requirements');}
  requirementCategory=group;
  syncPortalNavigation();syncNotes();renderRequirementCatalog();
}
function filterRequirementCatalog(event){
  event.preventDefault();
  requirementSelectedId='';
  requirementQuery=String(new FormData(event.currentTarget).get('query')||'').trim();
  resetManagementPage('requirements');
  renderRequirementCatalog();
}
function selectRequirementNode(id){
  if(!requirementCatalogEntry(id))return;
  requirementSelectedId=id;
  resetManagementPage('requirements');
  renderRequirementCatalog();
}
function toggleRequirementNode(id){
  if(collapsedRequirementNodes.has(id))collapsedRequirementNodes.delete(id);
  else collapsedRequirementNodes.add(id);
  renderRequirementCatalog();
}
function resetRequirementQuery(){
  requirementSelectedId='';collapsedRequirementNodes.clear();
  requirementQuery='';
  resetManagementPage('requirements');
  renderRequirementCatalog();
}
function renderRequirementTree(nodes,visible,selection,searching,level=1){
  return '<ul class="requirement-tree">'+nodes.filter(node=>visible.has(node.id)).map(node=>{
    const hasChildren=node.children.some(child=>visible.has(child.id));
    const expanded=hasChildren&&(searching||!collapsedRequirementNodes.has(node.id));
    const toggle=hasChildren?'<button class="requirement-branch" type="button" data-category="'+esc(node.id)+'" aria-label="'+(expanded?'收起':'展开')+esc(node.name)+'" aria-expanded="'+expanded+'" onclick="toggleRequirementNode(this.dataset.category)">'+(expanded?'−':'+')+'</button>':'<span class="requirement-branch-spacer"></span>';
    const selected=node.id===selection;
    const label='<button type="button" class="requirement-node'+(selected?' selected':'')+'" aria-pressed="'+selected+'" data-category="'+esc(node.id)+'" onclick="selectRequirementNode(this.dataset.category)"><span>'+esc(node.name)+'</span>'+(requirementLeaf(node)?'<small>'+node.projects.length+'</small>':'')+'</button>';
    const actions=(level<4&&requirementLeaf(node)?requirementIconButton('新增下级','child','openRequirementCategory(this.dataset.category,true)',node.id):'')
      +requirementIconButton('新增同级','sibling','openRequirementCategory(this.dataset.category,true,true)',node.id)
      +requirementIconButton('编辑分类','edit','openRequirementCategory(this.dataset.category,false)',node.id)
      +requirementIconButton('删除分类','delete','openRequirementDelete(this.dataset.category)',node.id);
    return '<li><div class="requirement-tree-row">'+toggle+label+'<div class="requirement-tree-actions">'+actions+'</div></div>'
      +(expanded?renderRequirementTree(node.children,visible,selection,searching,level+1):'')+'</li>';
  }).join('')+'</ul>';
}
function renderRequirementCatalog(){
  const query=requirementQuery.toLowerCase();
  const nodes=editableRequirementCatalog()[requirementCategory];
  const entries=requirementNodes(nodes);
  const matches=entries.filter(({path})=>path.join(' / ').toLowerCase().includes(query));
  const visible=new Set(matches.map(({node})=>node.id));
  if(query){
    for(const {path,node} of entries){
      if(matches.some(match=>path.length<match.path.length&&path.every((name,i)=>name===match.path[i])))visible.add(node.id);
    }
  }
  const selected=entries.find(({node})=>node.id===requirementSelectedId&&visible.has(node.id))
    ||matches.find(({node})=>requirementLeaf(node))||matches[0];
  if((selected?.node.id||'')!==requirementSelectedId)resetManagementPage('requirements');
  requirementSelectedId=selected?.node.id||'';
  const node=requirementLeaf(selected?.node)?selected.node:null;
  const categoryActions='<button type="button" class="primary" onclick="openRequirementCategory(&quot;&quot;,true)">新增一级类目</button>';
  const tree=visible.size?renderRequirementTree(nodes,visible,requirementSelectedId,!!query):'<p class="empty">暂无符合条件的分类</p>';
  const page=managementPage(node?.projects||[],'requirements',renderRequirementCatalog);
  const start=page.start;
  const rows=page.rows.map((project,i)=>{
    const index=start+i;
    const data=[project.name,projectTypeLabel(project),project.itemType,project.detectionType||'固定项',project.method,project.limit,project.remark];
    const actions=requirementButton('编辑项目','openRequirementProject(this.dataset.category,Number(this.dataset.index))',node.id,index)
      +requirementButton('删除项目','openRequirementDelete(this.dataset.category,Number(this.dataset.index))',node.id,index);
    return '<tr>'+data.map(value=>'<td>'+esc(value||'')+'</td>').join('')+'<td><div class="actions project-review-actions">'+actions+'</div></td></tr>';
  }).join('');
  const headings=['检测项目','项目分类','项目类型','检测类型','检测方法','判定依据/限制','项目备注','操作'];
  const tabs=['食品','日用'].map(category=>'<button type="button" class="'+(category===requirementCategory?'selected':'')+'" data-category="'+category+'" onclick="showRequirementCatalog(this.dataset.category)">'+category+'</button>').join('');
  const toolbar='<div class="requirement-panel-head"><h2>'+esc(selected?selected.path.join(' / '):'检测项目')+'</h2>'+(node?'<button type="button" class="primary" data-category="'+esc(node.id)+'" onclick="openRequirementProject(this.dataset.category)">新增项目</button>':'')+'</div>';
  const table='<div class="tablewrap"><table class="project-management-table"><thead><tr>'+headings.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+(rows||'<tr><td class="empty" colspan="8">'+(node?'该类目暂无检测项目':'请选择类目')+'</td></tr>')+'</tbody></table></div>';
  document.getElementById('app').innerHTML='<h1>抽检分类管理</h1><form class="project-management-filters" onsubmit="filterRequirementCatalog(event)"><label>分类名称<input name="query" oninput="limitAgencyInput(this,20)" value="'+esc(requirementQuery)+'" placeholder="输入分类名称"></label><button class="primary">查询</button><button type="button" onclick="resetRequirementQuery()">重置</button></form><div class="tabs">'+tabs+'</div><div class="requirement-layout"><section class="requirement-category-panel" aria-label="类目"><div class="requirement-panel-head"><h2>类目</h2></div><div class="requirement-category-actions">'+categoryActions+'</div><div class="requirement-tree-scroll">'+tree+'</div></section>'+(node?'<section class="requirement-project-panel" aria-label="类目对应项目">'+toolbar+table+page.footer+'<div class="requirement-save-bar"><span class="error" id="requirement-save-error" role="alert"></span><button class="primary" type="button" onclick="commitRequirementCategory()">保存分类</button></div></section>':'')+'</div>';
}
const requirementActionIconPaths={"child":"M7 4v15m-4-4 4 4 4-4m6-7v8m-4-4h8","sibling":"M3 12h9m-4-4 4 4-4 4m10-8v8m-4-4h8","edit":"m4 16 12-12 4 4L8 20H4zM14 6l4 4","delete":"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"};
function requirementIconButton(label,icon,handler,id){
  return '<button class="requirement-icon-button'+(icon==='delete'?' requirement-icon-delete':'')+'" type="button" title="'+label+'" aria-label="'+label+'" data-category="'+esc(id)+'" onclick="'+handler+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+requirementActionIconPaths[icon]+'"></path></svg></button>';
}
function requirementButton(label,handler,id,index=''){
  return '<button class="link" type="button" data-category="'+esc(id)+'" data-index="'+index+'" onclick="'+handler+'">'+label+'</button>';
}
function requirementDialog(title,fields,handler,label='保存'){
  document.getElementById('modal').innerHTML='<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="requirement-dialog-title" style="width:580px"><div class="dialoghead"><h2 id="requirement-dialog-title">'+title+'</h2><button type="button" onclick="closeModal()" aria-label="关闭弹窗">×</button></div><form class="agency-project-dialog-form" onsubmit="'+handler+'"><div class="dialogbody">'+fields+'<p class="error" role="alert"></p></div><div class="dialogfooter"><button type="button" onclick="closeModal()">取消</button><button class="primary">'+label+'</button></div></form></section></div>';
}
function requirementCatalogEntry(id,catalog=editableRequirementCatalog()){
  return requirementNodes(catalog[requirementCategory]).find(({node})=>node.id===id);
}
function openRequirementCategory(id,add,sibling=false){
  const entry=id?requirementCatalogEntry(id):null;
  if(id&&(!entry||(add&&!sibling&&(!requirementLeaf(entry.node)||entry.path.length>=4))))return;
  const node=entry?.node;
  const context=entry?'<p>'+esc(entry.path.join(' / '))+'</p>':'';
  const note=add&&!sibling&&node?.projects.length?'<p>新分类会复制上一级的 '+node.projects.length+' 个检测项目。</p>':'';
  requirementDialog(add?(sibling?'新增同级类目':id?'新增下级类目':'新增一级类目'):'编辑分类',context+note+'<input type="hidden" name="id" value="'+esc(id)+'"><label class="label"><span class="required-star" aria-hidden="true">*</span>分类名称<input name="name" oninput="limitAgencyInput(this,20,&quot;请填写不含斜杠和空格且不超过20字的分类名称。&quot;);this.value=this.value.replace(/\\s/g,&quot;&quot;)" required value="'+esc(add?'':node.name)+'"></label>','saveRequirementCategory(event,'+add+','+sibling+')');
}
function saveRequirementCategory(event,add,sibling=false){
  event.preventDefault();
  if(view!=='requirement-catalog')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const id=String(data.get('id')||''),name=String(data.get('name')||'').trim();
  if(!name||name.length>20||/[\s/]/.test(name)){error.textContent='请填写不含斜杠和空格且不超过20字的分类名称。';return;}
  const catalog=editableRequirementCatalog(),entry=requirementCatalogEntry(id,catalog);
  if((id&&!entry)||(add&&!sibling&&entry&&(!requirementLeaf(entry.node)||entry.path.length>=4)))return;
  if(!add&&!entry)return;
  const siblings=add&&!sibling&&entry?entry.node.children:entry?.parent?.children||catalog[requirementCategory];
  if(requirementNodes(catalog[requirementCategory]).some(({node})=>node.name===name&&(add||node.id!==id))){error.textContent='已存在该分类名称。';return;}
  if(add){
    const node={id:requirementId(),name,children:[],projects:structuredClone(sibling?[]:entry?.node.projects||[])};
    siblings.push(node);
    if(entry&&!sibling){collapsedRequirementNodes.delete(entry.node.id);entry.node.projects=[];}
    requirementSelectedId=node.id;requirementQuery='';resetManagementPage('requirements');
  }else{
    entry.node.name=name;
    requirementSelectedId=id;requirementQuery='';
  }
  closeModal();renderRequirementCatalog();
}
function requirementProjectNeedsRemark(type){return type==='选做项'||type==='待定项';}
function openRequirementProject(id,index=-1){
  const entry=requirementCatalogEntry(id);
  if(!requirementLeaf(entry?.node)||index>=entry.node.projects.length)return;
  const p=entry.node.projects[index]||{};
  const detectionTypes=['固定项','选做项','待定项'];
  const detectionType=detectionTypes.includes(p.detectionType)?p.detectionType:'固定项';
  const marker=required=>'<span class="required-star" aria-hidden="true"'+(required?'':' hidden')+'>*</span>';
  const input=(label,key,value,max,required=false)=>'<label class="requirement-project-field'+(key==='remark'?' requirement-project-field-wide':'')+'"><span>'+(required||key==='remark'?marker(required):'')+label+'</span><input name="'+key+'" value="'+esc(value||'')+'" oninput="limitAgencyInput(this,'+max+',null,'+(key==='name'||key==='method')+')" '+(required?'required':'')+'></label>';
  const select=(label,key,value,options,required=false)=>'<label class="requirement-project-field"><span>'+(required?marker(true):'')+label+'</span><select name="'+key+'"'+(required?' required':'')+(key==='detectionType'?' onchange="updateRequirementRemark(this)"':'')+'>'+options.map(([option,text])=>'<option value="'+option+'"'+(option===value?' selected':'')+'>'+text+'</option>').join('')+'</select></label>';
  requirementDialog(index<0?'新增检测项目':'编辑检测项目','<p class="requirement-project-path">'+esc(entry.path.join(' / '))+'</p><input type="hidden" name="id" value="'+esc(id)+'"><input type="hidden" name="index" value="'+index+'"><div class="requirement-project-fields">'
    +input('检测项目','name',p.name,35,true)
    +select('项目分类','group',p.group||'国抽项',Object.entries(PROJECT_GROUP_LABELS),true)
    +select('项目类型','itemType',p.itemType||'',[['','请选择'],['单项','单项'],['套餐','套餐']])
    +select('检测类型','detectionType',detectionType,detectionTypes.map(type=>[type,type]),true)
    +input('检测方法','method',p.method,35,true)+input('判定依据/限制','limit',p.limit,100)+input('项目备注','remark',p.remark,PROJECT_REMARK_MAX_LENGTH,requirementProjectNeedsRemark(detectionType))+'</div>','saveRequirementProject(event)');
}
function updateRequirementRemark(select){
  const remark=select.form.elements.remark;
  remark.required=requirementProjectNeedsRemark(select.value);
  remark.closest('label').querySelector('.required-star').hidden=!remark.required;
}
function saveRequirementProject(event){
  event.preventDefault();
  if(view!=='requirement-catalog')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const entry=requirementCatalogEntry(data.get('id'));
  const index=Number(data.get('index'));
  if(!requirementLeaf(entry?.node)||!Number.isInteger(index)||index< -1||index>=entry.node.projects.length)return;
  const values=Object.fromEntries(['name','group','itemType','detectionType','method','limit','remark'].map(key=>[key,String(data.get(key)||'').trim()]));
  if(!values.name||!values.method||/[\s（）]/.test(values.name+values.method)){error.textContent='请填写检测项目和检测方法';return;}
  if(requirementProjectNeedsRemark(values.detectionType)&&!values.remark){error.textContent=values.detectionType+'必须填写项目备注。';return;}
  if(values.name.length>35||values.method.length>35||values.limit.length>100||values.remark.length>PROJECT_REMARK_MAX_LENGTH){error.textContent='请按字段字数限制填写检测项目';return;}
  if(!Object.hasOwn(PROJECT_GROUP_LABELS,values.group)||!['','单项','套餐'].includes(values.itemType)||!['固定项','选做项','待定项'].includes(values.detectionType)){error.textContent='请选择有效的项目分类和类型';return;}
  const projects=entry.node.projects;
  if(projects.some((p,i)=>i!==index&&p.name===values.name&&p.method===values.method)){error.textContent='该分类下已存在相同的检测项目请修改。';return;}
  const project={...projects[index],...values,selected:true,contractSource:'合同内'};
  if(index<0)projects.push(project);else projects[index]=project;
  closeModal();renderRequirementCatalog();
}
function openRequirementDelete(id,index=-1){
  const entry=requirementCatalogEntry(id);
  if(!entry||(index>=0&&(!requirementLeaf(entry.node)||index>=entry.node.projects.length)))return;
  const text=index<0?'删除该分类及其下级分类和检测项目？':'删除检测项目「'+esc(entry.node.projects[index].name)+'」？';
  requirementDialog('确认删除','<p>'+text+'</p><input type="hidden" name="id" value="'+esc(id)+'"><input type="hidden" name="index" value="'+index+'">','deleteRequirementItem(event)','确认删除');
}
function deleteRequirementItem(event){
  event.preventDefault();
  if(view!=='requirement-catalog')return;
  const form=event.currentTarget,data=new FormData(form),error=form.querySelector('.error');
  const id=data.get('id'),index=Number(data.get('index'));
  const draft=editableRequirementCatalog(),entry=requirementCatalogEntry(id,draft);
  if(!entry||!Number.isInteger(index)||index< -1||(index>=0&&(!requirementLeaf(entry.node)||index>=entry.node.projects.length)))return;
  if(index>=0){
    entry.node.projects.splice(index,1);
    closeModal();renderRequirementCatalog();return;
  }
  if(entry.parent&&entry.parent.children.length===1&&!entry.parent.projects.length&&!data.has('warned')){
    requirementDialog('确认删除','<p>删除后上级将成为没有检测项目的最末级分类。</p><input type="hidden" name="warned" value="1"><input type="hidden" name="id" value="'+esc(id)+'"><input type="hidden" name="index" value="-1">','deleteRequirementItem(event)','确认删除');
    return;
  }
  stagedCategoryDeletes.add(id);
  requirementSelectedId='';requirementQuery='';
  const siblings=entry.parent?.children||draft[requirementCategory];
  siblings.splice(siblings.indexOf(entry.node),1);
  closeModal();renderRequirementCatalog();
}
function commitRequirementCategory(){
  if(view!=='requirement-catalog')return;
  const draft=editableRequirementCatalog(),entries=requirementNodes(draft[requirementCategory]);
  const selected=entries.find(({node})=>node.id===requirementSelectedId);
  const error=document.getElementById('requirement-save-error');
  if(!requirementLeaf(selected?.node)){error.textContent='该分类已有下级，请选择最末级分类。';return;}
  if(!selected.node.projects.length){error.textContent='最末级分类至少需要一个检测项目才能保存。';return;}
  const ancestry=[selected.node];
  for(let parent=selected.parent;parent;parent=entries.find(({node})=>node===parent)?.parent)ancestry.unshift(parent);
  const catalog=structuredClone(loadRequirementCatalog());
  for(const {node,parent} of requirementNodes(catalog[requirementCategory])){
    if(!stagedCategoryDeletes.has(node.id))continue;
    const list=parent?.children||catalog[requirementCategory];
    list.splice(list.indexOf(node),1);
  }
  let siblings=catalog[requirementCategory];
  for(const node of ancestry){
    let saved=siblings.find(item=>item.id===node.id);
    if(siblings.some(item=>item.id!==node.id&&item.name===node.name)){
      error.textContent='同一级下已存在该分类名称';return;
    }
    if(!saved){saved={id:node.id,name:node.name,projects:structuredClone(node.projects),children:[]};siblings.push(saved);}
    saved.name=node.name;
    if(node!==selected.node)saved.projects=[];
    if(node===selected.node){
      saved.name=node.name;saved.projects=structuredClone(node.projects);
    }
    siblings=saved.children;
  }
  if(saveRequirementCatalog(catalog,error)){for(const id of [...stagedCategoryDeletes])if(!requirementCatalogEntry(id,catalog))stagedCategoryDeletes.delete(id);renderRequirementCatalog();toast('分类已保存。');}
}
function saveRequirementCatalog(catalog,error){
  try{localStorage.setItem(requirementCatalogKey,JSON.stringify(catalog));}
  catch(failure){error.textContent='浏览器无法保存分类配置';return false;}
  requirementCatalog=catalog;
  return true;
}
