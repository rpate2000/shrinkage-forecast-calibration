const ids=['window','region','channel','shift','bucket','policy','threshold'];
const labels=['Holdout window','Region','Channel','Shift','Lost-time bucket','Forecast policy','Review threshold'];
const nodes=ids.map(id=>document.getElementById(id));
const by=id=>document.getElementById(id), pct=x=>x.toFixed(2), n=x=>x.toLocaleString('en-IN');
const windows=['81–95','96–110','111–125'];
let prior, evidence=[];
function audit(id){
 const values=nodes.map(e=>e.value),weight=Number(values[5]),cutoff=Number(values[6]);
 const source=facts.rows.filter(r=>values.slice(0,5).every((v,i)=>v===''||+v===r[i]));
 evidence=source.map(r=>{
  const forecast=r[5]*(r[7]*weight+facts.pooled*(1-weight));
  return [...r.slice(0,7),forecast,100*Math.abs(r[6]-forecast)/r[5],100*Math.abs(r[6]-forecast)/r[5]>cutoff];
 });
 const total=(rows,i)=>rows.reduce((a,r)=>a+r[i],0),paid=total(evidence,5),loss=total(evidence,6),prediction=total(evidence,7);
 const now=[100*loss/paid,100*prediction/paid,evidence.reduce((a,r)=>a+Math.abs(r[6]-r[7]),0)*100/paid,evidence.filter(r=>r[9]).length];
 const fields=['Actual loss','Forecast loss','Weighted absolute error','Review flags'];
 by('metrics').innerHTML=fields.map((f,i)=>'<div>'+f+' <strong>'+(i===3?n(now[i]):pct(now[i])+'%')+'</strong></div>').join('');
 const which=ids.indexOf(id), title=which>=0?labels[which]+': '+nodes[which].selectedOptions[0].text+' ('+(which<5?'scope filter; different groups may not be directly comparable':'scenario policy')+')':id==='reset'?'Reset to baseline':'Baseline: all holdout windows and cohort forecast';
 by('delta').textContent=title+'. '+now.map((v,i)=>{const fmt=i===3?n:pct,u=i===3?' cohorts':'%',diff=i===3?v-(prior?.[i]??v):+(Number(pct(v))-Number(pct(prior?.[i]??v))).toFixed(2);return fields[i]+' '+(prior?fmt(prior[i])+u+' → ':'')+fmt(v)+u+(prior?(diff?' ('+(diff>0?'+':'')+diff+(i===3?' cohorts':' pp')+')':' (unchanged)'):'');}).join(' · ')+'.';
 const scores=[[1,'Cohort rate'],[0,'Blended rate'],[.5,'50/50 blend']].map(([w,label])=>{
  const gaps=source.map(r=>Math.abs(r[6]-r[5]*(r[7]*w+facts.pooled*(1-w))));
  return {w,label,err:100*gaps.reduce((a,b)=>a+b,0)/paid,flags:gaps.filter((g,i)=>100*g/source[i][5]>cutoff).length};
 });
 const low=Math.min(...scores.map(s=>s.err));
 const high=Math.max(...scores.map(s=>s.err));
 by('policies').innerHTML=scores.map(s=>'<button type="button" data-policy="'+s.w+'" aria-pressed="'+(s.w===weight)+'"><span>'+s.label+'</span><strong>'+pct(s.err)+'%</strong><span class="error-track" aria-hidden="true"><i style="--share:'+((high>0)?Math.round(100*s.err/high):0)+'%"></i></span><small>'+n(s.flags)+' flags'+(s.err===low?' · lowest error':'')+'</small></button>').join('');
 prior=now;
 const groups=windows.map((name,i)=>{const g=evidence.filter(r=>r[0]===i),p=total(g,5);return [name,p?100*total(g,6)/p:null,p?100*total(g,7)/p:null]});
 const x=v=>114+v*9.4;
 by('graphic').innerHTML='<svg viewBox="0 0 620 182" role="img" aria-label="Observed and forecast lost-time rates by window. Exact values below.">'+[0,10,20,30,40,50].map(v=>'<path d="M'+x(v)+' 16v130" stroke="#cbc2b5"/><text x="'+x(v)+'" y="169" text-anchor="middle" font-size="13">'+v+'%</text>').join('')+groups.map(([name,a,b],i)=>{const y=35+i*43;return '<text x="8" y="'+(y+5)+'" font-size="15">'+name+'</text>'+(a===null?'<text x="117" y="'+(y+5)+'" font-size="14">Outside scope</text>':'<line x1="'+x(a)+'" x2="'+x(b)+'" y1="'+y+'" y2="'+y+'" stroke="#222333" stroke-width="4"/><circle cx="'+x(a)+'" cy="'+y+'" r="8" fill="#623c79"/><path d="M'+x(b)+' '+(y-10)+'l10 10 -10 10 -10 -10z" fill="#00685b" stroke="white"/>')}).join('')+'</svg>';
 by('readout').innerHTML=groups.map(([name,a,b])=>'<li>Days '+name+': '+(a===null?'not in scope':pct(a)+'% actual / '+pct(b)+'% forecast')+'</li>').join('');
 by('csv').disabled=!evidence.length;
 const cohortRegions=['North','East','South','West'], channels=['Voice','Chat','Email'], shifts=['Day','Evening'], buckets=['Admin','Coaching'];
 const ranked=evidence.filter(r=>r[9]).sort((a,b)=>b[8]-a[8]);
 by('cases').innerHTML=ranked.length?'<p class="muted">'+n(ranked.length)+' flagged · showing '+Math.min(8,ranked.length)+'</p>'+ranked.slice(0,8).map(r=>{
  const observed=pct(100*r[6]/r[5]),forecast=pct(100*r[7]/r[5]);
  return '<details><summary>'+cohortRegions[r[1]]+' · '+channels[r[2]]+' <b>'+pct(r[8])+' pp</b></summary><p>Days '+windows[r[0]]+' · '+shifts[r[3]]+' · '+buckets[r[4]]+'</p><p>'+observed+'% actual vs '+forecast+'% forecast. Review observed lost-time inputs before changing staffing.</p></details>';
 }).join(''):'<p>No cohort exceeds this review threshold in the selected scope.</p>';
 document.querySelectorAll?.('[data-window]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.window===values[0])));

}
by('policies').addEventListener('click',e=>{const b=e.target.closest('[data-policy]');if(!b)return;by('policy').value=b.dataset.policy;audit('policy');document.querySelector('[data-policy="'+b.dataset.policy+'"]')?.focus();});
by('scope').addEventListener('change',e=>audit(e.target.id));
by('scope').addEventListener('reset',()=>setTimeout(()=>audit('reset'),0));
by('csv').onclick=()=>{const url=URL.createObjectURL(new Blob(['window_zero_based,region,channel,shift,bucket,paid_minutes,actual_lost_minutes,expected_lost_minutes,absolute_error_pp,review\n'+evidence.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='productive-time-holdout.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
document.querySelectorAll?.('[data-window]').forEach(b=>b.addEventListener('click',()=>{by('window').value=b.dataset.window;audit('window');}));
audit();
