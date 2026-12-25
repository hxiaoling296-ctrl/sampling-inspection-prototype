const DISPATCH_IMPORT_HEADERS=['商品编码','任务类型','抽检类型','费用支出方','开票信息-商家发票信息','开票信息-邮箱','寄样方式','立项SKU','计划专场','计划检测规格','项目备注','派单备注'];
const DISPATCH_IMPORT_REQUIRED=['商品编码','任务类型','抽检类型','费用支出方','寄样方式','立项SKU'];
const DISPATCH_IMPORT_MAIN=DISPATCH_IMPORT_HEADERS.filter(header=>!['寄样方式','立项SKU','项目备注'].includes(header));
const DISPATCH_PROJECT_TYPES={'国抽项':'国抽项','国抽':'国抽项','国抽风险':'国抽风险','与辉要求':'与辉要求','宣称':'宣称','宣称项目':'宣称'};
let dispatchImportRows=[];
function dispatchImportRecords(matrix){
  const head=(matrix[0]||[]).map(v=>String(v??'').trim().replace(/（.*$/, ''));
  const indexes=Object.fromEntries([...DISPATCH_IMPORT_HEADERS,'立项要求分类'].map(h=>[h,head.indexOf(h)]));
  const missing=DISPATCH_IMPORT_REQUIRED.filter(h=>indexes[h]<0);
  if(missing.length)throw Error('缺少模板字段：'+missing.join('、'));
  const notePrefixes=['除必填项目以外','文件导入后校验','系统内商品编码','当所有输入符合要求时'];
  return matrix.slice(1).map((row,i)=>({line:i+2,...Object.fromEntries(Object.keys(indexes).map(h=>[h,indexes[h]<0?'':String(row[indexes[h]]??'').trim()]))})).filter(r=>DISPATCH_IMPORT_HEADERS.some(h=>r[h])&&!notePrefixes.some(prefix=>r['商品编码'].startsWith(prefix)));
}
function validateDispatchImport(rows){
  const errors=[],products=new Map(),skuKeys=new Set();
  if(!rows.length)errors.push('表格中没有任务数据');
  for(const r of rows){
    for(const h of DISPATCH_IMPORT_REQUIRED)if(!r[h])errors.push(`第${r.line}行：请填写${h}`);
    const code=r['商品编码'],sku=r['立项SKU'];
    if(r['立项要求分类']&&!requirementTaskCategories({code}).some(({path})=>path.join('-')===r['立项要求分类'])){
      errors.push('第'+r.line+'行：立项要求分类须为当前品类已保存且含检测项目的末级分类。');
    }
    if(code&&!/^(ry|sp)/i.test(code))errors.push(`第${r.line}行：商品编码须以 ry 或 SP 开头`);
    if(r['抽检类型']&&!TYPES.includes(r['抽检类型']))errors.push(`第${r.line}行：抽检类型不在当前选项中`);
    if(r['任务类型']&&!TASK_TYPES.includes(r['任务类型']))errors.push(`第${r.line}行：任务类型不在当前选项中`);
    if(r['寄样方式']&&!['商家寄样','机构采样','与辉寄样'].includes(r['寄样方式']))errors.push(`第${r.line}行：寄样方式不在当前选项中`);
    if(r['费用支出方']&&!PAYERS.includes(r['费用支出方']))errors.push(`第${r.line}行：费用支出方不在当前选项中`);
    const invoice={title:r['开票信息-商家发票信息'],taxNumber:r['开票信息-邮箱']};
    if(!invoiceLengthValid(invoice.title,invoice.taxNumber))errors.push(`第${r.line}行：开票信息每项不得超过200字`);
    if(requiresInvoiceInfo(r['费用支出方'])&&(!invoice.title||!invoice.taxNumber))errors.push(`第${r.line}行：请填写商家发票信息和邮箱`);
    for(const [field,limit] of [['计划专场',35],['计划检测规格',100],['项目备注',PROJECT_REMARK_MAX_LENGTH]]){
      if(r[field].length>limit)errors.push('第'+r.line+'行：'+field+'最多'+limit+'字');
    }
    if(r['派单备注'].length>200)errors.push(`第${r.line}行：派单备注最多200字`);
    if(code){
      const previous=products.get(code);
      if(previous){for(const h of DISPATCH_IMPORT_MAIN)if(previous[h]!==r[h])errors.push(`第${r.line}行：同一商品编码的${h}须一致`);}
      else products.set(code,r);
      if(sku){
        const key=JSON.stringify([code,sku]);
        if(skuKeys.has(key))errors.push('第'+r.line+'行：同一商品的立项SKU重复');
        skuKeys.add(key);
      }
    }
  }
  return [...new Set(errors)];
}
function openDispatchImport(){
  if(tabFilter!=='全部任务')return;
  dispatchImportRows=[];
  document.getElementById('modal').innerHTML=`<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dispatch-import-title" style="width:1000px"><div class="dialoghead"><h2 id="dispatch-import-title">导入数据创建</h2><button aria-label="关闭弹窗" onclick="closeModal()">×</button></div><div class="dialogbody"><p>请使用下方 Excel 模板填写。每行对应一个立项 SKU。同一商品编码的多行合并为一个主任务，每个 SKU 分别生成子任务。同一商品的主任务信息须一致。商家或二者皆有支出费用时，商家发票信息和邮箱均须填写。导入后按已保存的末级分类生成草稿并勾选检测项目。填写立项要求分类时请用“-”分隔各级分类。</p><button onclick="downloadDispatchImportTemplate()">下载 Excel 模板</button><label class="label" for="dispatch-import-file">选择 Excel 或 CSV 文件</label><input id="dispatch-import-file" type="file" accept=".xlsx,.csv" onchange="readDispatchImport(this.files[0])"><div id="dispatch-import-preview" class="tablewrap"></div><div id="dispatch-import-error" class="error" role="alert"></div></div><div class="dialogfooter"><button onclick="closeModal()">取消</button><button class="primary" onclick="applyDispatchImport()">确认导入并创建</button></div></section></div>`;
}
function downloadDispatchImportTemplate(){
  const a=document.createElement('a');a.href='./导入数据派单模板.xlsx';a.download='导入数据派单模板.xlsx';a.click();
}
async function readDispatchImport(file){
  const error=document.getElementById('dispatch-import-error'),preview=document.getElementById('dispatch-import-preview');
  dispatchImportRows=[];error.textContent='';preview.innerHTML='';if(!file)return;
  try{
    if(!/\.(csv|xlsx)$/i.test(file.name))throw Error('请选择 CSV 或 Excel（.xlsx）文件');
    const matrix=/\.xlsx$/i.test(file.name)?await parseXlsx(file):parseCsv(await file.text());
    dispatchImportRows=dispatchImportRecords(matrix);
    const issues=validateDispatchImport(dispatchImportRows);
    error.textContent=issues.slice(0,8).join('；');
    preview.innerHTML=`<p>读取 ${dispatchImportRows.length} 行，预计生成 ${new Set(dispatchImportRows.map(r=>r['商品编码']).filter(Boolean)).size} 个主任务。${issues.length?`发现 ${issues.length} 个问题，请修改表格后重新上传。`:'校验通过，可确认导入。'}</p><table><thead><tr>${DISPATCH_IMPORT_HEADERS.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${dispatchImportRows.slice(0,20).map(r=>`<tr>${DISPATCH_IMPORT_HEADERS.map(h=>`<td>${esc(r[h])}</td>`).join('')}</tr>`).join('')}</tbody></table>${dispatchImportRows.length>20?'<p>仅预览前20行</p>':''}`;
  }catch(e){error.textContent=e.message;}
}
function applyDispatchImport(){
  const error=document.getElementById('dispatch-import-error');if(!error)return;
  const issues=validateDispatchImport(dispatchImportRows);if(issues.length){error.textContent=issues.slice(0,8).join('；');return;}
  const products=new Map();for(const row of dispatchImportRows){const list=products.get(row['商品编码'])||[];list.push(row);products.set(row['商品编码'],list);}
  const fresh=[...products.values()].map(rows=>{
    const first=rows[0],task=newTask(first['商品编码'],first['抽检类型'],first['任务类型'],rows.map(row=>row['立项SKU']));
    task.reason='';
    task.payer=first['费用支出方'];
    setInvoiceFields(task,first['开票信息-商家发票信息'],first['开票信息-邮箱']);
    task.dispatchRemark=first['派单备注'];
    task.plannedSession=first['计划专场'];
    task.plannedInspectionSpec=first['计划检测规格'];
    task.subs.forEach((sub,index)=>{
      draftRequirement(task,sub,rows[index]['立项要求分类']);
      sub.shippingMethod=rows[index]['寄样方式'];
      sub.importedProjectRemark=rows[index]['项目备注'];
    });
    return task;
  });
  tasks.unshift(...fresh);save();dispatchImportRows=[];closeModal();tabFilter='待派单';query='';showList();
  toast('已导入并创建 '+fresh.length+' 个草稿主任务');
}
