(function(){
  const workspace=window.xenophonAdminWorkspace;
  if(!workspace?.isAdmin || !workspace.shell)return;
  const {shell,escape,request}=workspace;
  const iso=d=>d.toISOString().slice(0,10);
  const now=new Date();
  let from=iso(new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1))),to=iso(now),report;
  const money=v=>'$'+Number(v||0).toFixed(6);
  const count=v=>Number(v||0).toLocaleString();
  const columns=[['period','Period'],['requests','Checks'],['ai_requests','AI requests'],['answer_key_checks','Answer-key checks'],['sentences','Sentences'],['estimated_usd','Estimated cost (USD)'],['reserved_usd','Reserved allowance (USD)'],['unpriced','Unpriced requests'],['completed','Completed'],['failed','Failed'],['pending','Pending'],['input_tokens','Input tokens'],['cached_input_tokens','Cached input'],['cache_write_tokens','Cache writes'],['output_tokens','Output tokens']];
  const table=(title,rows)=>`<section class="card admin-card"><h2>${title}</h2>${rows.length?`<div class="ai-usage-table" tabindex="0" role="region" aria-label="${title}"><table><thead><tr>${columns.map(([,label])=>`<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${columns.map(([key])=>`<td>${key==='period'?escape(row[key]):key.endsWith('_usd')?money(row[key]):count(row[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p>No translation requests in this period.</p>'}</section>`;
  function render(){
    shell.innerHTML=`<section class="card admin-card"><form data-usage-filter class="admin-form"><div class="admin-grid"><label class="admin-field"><span>From (UTC)</span><input type="date" name="from" value="${from}" required></label><label class="admin-field"><span>Through (UTC)</span><input type="date" name="to" value="${to}" required></label></div><div class="admin-actions"><button class="primary-button">Show report</button><button type="button" class="secondary-button" data-this-month>This month</button><button type="button" class="secondary-button" data-this-year>This year</button><button type="button" class="secondary-button" data-export ${report?'':'disabled'}>Download CSV</button></div></form><p data-usage-status role="status"></p></section><div data-usage-results></div>`;
    const form=shell.querySelector('form');
    form.addEventListener('submit',e=>{e.preventDefault();if(form.reportValidity()){from=form.elements.from.value;to=form.elements.to.value;load();}});
    shell.querySelector('[data-this-month]').addEventListener('click',()=>{from=iso(new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)));to=iso(new Date());render();load();});
    shell.querySelector('[data-this-year]').addEventListener('click',()=>{from=now.getUTCFullYear()+'-01-01';to=iso(new Date());render();load();});
    shell.querySelector('[data-export]').addEventListener('click',()=>{
      if(!report)return;
      const rows=[['Breakdown',...columns.map(([,label])=>label)],...['daily','monthly'].flatMap(kind=>report[kind].map(row=>[kind,...columns.map(([key])=>row[key]??'')]))];
      const csv=rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      const link=document.createElement('a');link.href=url;link.download=`xenophon-ai-usage-${report.from}-to-${report.to}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
  }
  async function load(){
    const status=shell.querySelector('[data-usage-status]'),results=shell.querySelector('[data-usage-results]');
    const controls=[...shell.querySelectorAll('input,button')];controls.forEach(c=>c.disabled=true);status.textContent='Loading usage report…';results.innerHTML='';report=undefined;
    try{
      report=await request('/api/ai-usage',{from,to});
      const t=report.totals;
      results.innerHTML=`<section class="card admin-card"><h2>${escape(report.from)} through ${escape(report.to)}</h2><div class="admin-grid"><p><strong>${count(t.requests)}</strong> checks · ${count(t.sentences)} sentences</p><p>${count(t.ai_requests)} AI requests · ${count(t.answer_key_checks)} answer-key checks</p><p><strong>${money(t.estimated_usd)}</strong> estimated API cost</p><p><strong>${money(t.reserved_usd)}</strong> reserved allowance</p><p><strong>${count(t.unpriced)}</strong> request${Number(t.unpriced)===1?'':'s'} with unknown cost</p></div><p>Days and months use UTC, matching the course allowance. Checks include AI checks and quick answer-key checks. Answer-key checks use no API tokens and cost $0. Reusing saved feedback creates no new check or API request.</p><p>Costs are estimates from OpenAI-reported tokens and the rates saved with each request. They exclude hosting, taxes, billing adjustments, and credits. Check <a href="https://platform.openai.com/usage" target="_blank" rel="noopener">OpenAI Usage</a> for billed totals. Missing historical usage and interrupted requests remain unknown, not zero. Allowance reservations are separate from costs and are retained after failed checks.</p><p>Monthly rows show only the portion of each month within the selected dates.</p></section>${table('Daily usage',report.daily)}${table('Monthly usage',report.monthly)}`;
      status.textContent='Report loaded.';
    }catch(error){status.textContent=error.message;}
    finally{controls.forEach(c=>c.disabled=false);shell.querySelector('[data-export]').disabled=!report;}
  }
  render();load();
})();
