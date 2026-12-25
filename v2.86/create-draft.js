function applyCreatePlan(field){const id=field==='plannedSession'?'batch-create-planned-session':'batch-create-planned-spec',value=document.getElementById(id)?.value||'',limit=field==='plannedSession'?35:100;if(value.length>limit){document.getElementById(id).value=value.slice(0,limit);return;}for(const row of createRows)row[field]=value;for(const input of document.querySelectorAll(`[data-create-plan="${field}"]`))input.value=value;}
function setCreatePlan(index,field,value){const row=createRows[index];if(!row)return;row[field]=value;}

function createSkuInputHTML(row,index){
  const options=PRODUCT_SKUS[row.code]?.length?PRODUCT_SKUS[row.code]:[row.code];
  const listId='create-sku-options-'+index;
  const suggestions=options.map(sku=>'<option value="'+esc(sku)+'"></option>').join('');
  return '<input class="create-sku-input" aria-label="'+esc(row.code)+' 立项 SKU" list="'+listId+'" maxlength="35" required value="'+esc(row.sku)+'" oninput="createRows['+index+'].sku=this.value">'
    +'<datalist id="'+listId+'">'+suggestions+'</datalist>';
}
