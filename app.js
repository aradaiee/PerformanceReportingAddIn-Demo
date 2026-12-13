(() => {
'use strict';
const D=window.PRA_WORKBOOK_DATA;
if(!D){document.body.insertAdjacentHTML('beforeend','<p>خطا: داده‌های Workbook بارگذاری نشد.</p>');return;}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fa=v=>String(v??'—').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const actions=D.actions, domains=D.domains, objectives=D.objectives, strategies=D.strategies, staff=D.staff;
const staffByCode=Object.fromEntries(staff.map(x=>[x.code,x]));
const strategyByCode=Object.fromEntries(strategies.map(x=>[x.code,x]));
const objectiveByCode=Object.fromEntries(objectives.map(x=>[x.code,x]));
function fillSelect(id,values,label='همه موارد'){const el=$('#'+id);if(!el)return;const old=el.value;el.innerHTML=`<option value="">${label}</option>`+values.map(x=>`<option value="${esc(x.value??x)}">${esc(x.label??x)}</option>`).join('');el.value=old;}
['overview-domain-filter','admin-domain-filter','report-domain-filter'].forEach(id=>fillSelect(id,domains));
fillSelect('admin-status-filter',[...new Set(actions.map(a=>a.approvalStatus||'نامشخص'))]);
fillSelect('report-responsible-filter',[...new Set(actions.map(a=>a.owner).filter(Boolean))]);
fillSelect('report-strategy-filter',strategies.map(s=>({value:s.code,label:`${s.code} — ${s.shortTitle}`})));
function panel(view){$$('[data-panel]').forEach(p=>{const active=p.dataset.panel===view;p.hidden=!active;p.classList.toggle('active',active);});}
// The original navigation and SVG/icon markup are retained; only activate the requested panel.
const names={dashboard:'نمای کلی','admin-dashboard':'داشبورد مدیریتی',management:'مدیریت استراتژیک',performance:'ثبت عملکرد',reports:'گزارش',validation:'اعتبارسنجی',about:'درباره سامانه',settings:'تنظیمات'};
function renderCrumb(view,leaf=''){
 const path=$('#context-navbar-path'); if(!path)return;
 const items=[{label:'نمای کلی',view:'dashboard'}];
 if(view!=='dashboard')items.push({label:names[view]||'نمای کلی',view});
 if(Array.isArray(leaf))items.push(...leaf);else if(leaf)items.push({label:leaf});
 path.innerHTML=items.map((x,i)=>`${i?'<span class="context-path-separator">/</span>':''}${i<items.length-1&&(x.view||x.workspace)?`<button type="button" class="context-path-link" ${x.workspace?`data-breadcrumb-workspace="${x.workspace}" data-breadcrumb-label="${x.label}"`:`data-breadcrumb-go="${x.view}"`}>${x.label}</button>`:`<strong class="context-path-item is-current" aria-current="page">${x.label}</strong>`}`).join('');
}
const strategicWorkspaces=['objectives-workspace','strategies-workspace','actions-workspace','relationships-workspace'];
const childViewSnapshots=new Map();
function showChildOnly(parent,child){
 if(!parent||!child)return;
 restoreChildOnly(parent);
 const snapshot=[...parent.children].map(el=>[el,el.hidden]);
 childViewSnapshots.set(parent,snapshot);
 snapshot.forEach(([el])=>{el.hidden=el!==child;});
 child.hidden=false;
}
function restoreChildOnly(parent){
 const snapshot=childViewSnapshots.get(parent);
 if(!snapshot)return;
 snapshot.forEach(([el,wasHidden])=>{el.hidden=wasHidden;});
 childViewSnapshots.delete(parent);
}
function restoreAllChildViews(){[...childViewSnapshots.keys()].forEach(restoreChildOnly);}
function resetStrategicWorkspace(){const root=$('[data-panel="management"]');if(root)restoreChildOnly(root);strategicWorkspaces.forEach(x=>{const el=$('#'+x);if(el)el.hidden=true;});}
function setView(view){restoreAllChildViews();resetStrategicWorkspace();panel(view);$$('.nav-item[data-view]').forEach(b=>{const on=b.dataset.view===view;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});renderCrumb(view);}
$$('.nav-item[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.go)));
document.addEventListener('click',e=>{const workspace=e.target.closest('[data-breadcrumb-workspace]');if(workspace){openStrategicWorkspace(workspace.dataset.breadcrumbWorkspace,workspace.dataset.breadcrumbLabel);return;}const b=e.target.closest('[data-breadcrumb-go]');if(b)setView(b.dataset.breadcrumbGo);});
function openStrategicWorkspace(id,label){const root=$('[data-panel="management"]');restoreChildOnly($('#'+id));panel('management');$$('.nav-item[data-view]').forEach(b=>{const on=b.dataset.view==='management';b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});showChildOnly(root,$('#'+id));renderCrumb('management',label);}
[['open-objectives-button','objectives-workspace','مدیریت اهداف'],['open-strategies-button','strategies-workspace','مدیریت راهبردها'],['open-actions-button','actions-workspace','مدیریت اقدامات'],['open-relationships-button','relationships-workspace','روابط و وابستگی‌ها']].forEach(([id,panelId,label])=>$('#'+id)?.addEventListener('click',()=>openStrategicWorkspace(panelId,label)));
['objectives-back-button','strategies-back-button','actions-back-button','relationships-back-button'].forEach(id=>$('#'+id)?.addEventListener('click',()=>{resetStrategicWorkspace();renderCrumb('management');}));
[['objective-create-button','objectives-workspace','objective-form','ثبت هدف جدید','مدیریت اهداف'],['strategy-create-button','strategies-workspace','strategy-form','ثبت راهبرد جدید','مدیریت راهبردها'],['action-create-button','actions-workspace','action-wizard','ایجاد اقدام جدید','مدیریت اقدامات']].forEach(([buttonId,parentId,childId,leaf,parentLabel])=>$('#'+buttonId)?.addEventListener('click',()=>{const parent=$('#'+parentId),child=$('#'+childId);if(!parent||!child)return;if(childId==='objective-form'){$('#objective-form').reset();$('#objective-form-heading').textContent=leaf;}if(childId==='strategy-form'){$('#strategy-form').reset();$('#strategy-form-heading').textContent=leaf;}showChildOnly(parent,child);renderCrumb('management',[{label:parentLabel,workspace:parentId},{label:leaf}]);}));
[['objective-cancel-button','objectives-workspace','مدیریت اهداف'],['strategy-cancel-button','strategies-workspace','مدیریت راهبردها'],['action-wizard-cancel','actions-workspace','مدیریت اقدامات']].forEach(([buttonId,parentId,parentLabel])=>$('#'+buttonId)?.addEventListener('click',()=>{restoreChildOnly($('#'+parentId));renderCrumb('management',parentLabel);}));
function renderRelationships(){const ab=$('#action-strategy-relations-body'),sb=$('#strategy-objective-relations-body');if(ab)ab.innerHTML=actions.filter(x=>(x.strategies||[]).length).map(x=>`<tr><td>${esc(x.code)}</td><td>${esc(x.title)}</td><td>${esc(x.domain||'—')}</td><td>${esc(strategyNames(x))}</td></tr>`).join('')||'<tr><td colspan="4">رابطه‌ای ثبت نشده است.</td></tr>';if(sb)sb.innerHTML=strategies.map(x=>`<tr><td>${esc(x.code)}</td><td>${esc(x.title)}</td><td>${esc((x.objectives||[]).map(c=>objectiveByCode[c]?.shortTitle||c).join('، ')||'هدف مرتبط ثبت نشده')}</td></tr>`).join('');}


function kpi(label,value,sub){return `<article class="wb-kpi"><span>${esc(label)}</span><strong>${fa(value)}</strong><small>${esc(sub||'')}</small></article>`;}
function bar(label,value,max){const pct=max?Math.max(0,Math.round(value/max*100)):0;return `<div class="wb-bar-row"><span>${esc(label)}</span><div class="wb-bar-track"><i style="width:${pct}%"></i></div><strong>${fa(value)}</strong></div>`;}
function stat(label,value){return `<div class="wb-stat-row"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`;}
function approvalStatusOf(a){return a.approvalStatus||'نامشخص';}
function owner(a){return a.owner||'تعیین نشده';}
function participants(a){return (a.participants||[]).map(p=>p.name).join('، ')||'ثبت نشده';}
function strategyNames(a){return (a.strategies||[]).map(c=>strategyByCode[c]?.shortTitle||c).join('؛ ')||'راهبرد مرتبط ثبت نشده';}
function filtered(domain='',st=''){return actions.filter(a=>(!domain||a.domain===domain)&&(!st||approvalStatusOf(a)===st));}
function renderOverview(){if($('[data-panel="dashboard"]').classList.contains('standalone-replacement'))return;
 const d=$('#overview-domain-filter')?.value||'', rows=filtered(d);
 $('#overview-kpis').innerHTML=[kpi('اقدامات فعال',rows.length,'اقدامات حذف‌نشده در Workbook'),kpi('اهداف استراتژیک',objectives.length,'اهداف فعال'),kpi('راهبردهای استراتژیک',strategies.length,'راهبردهای فعال'),kpi('اقدامات دارای عملکرد ثبت‌شده',rows.filter(a=>a.actual!==null||a.achievement!==null).length,'حداقل یکی از فیلدهای عملکرد واقعی تکمیل شده')].join('');
 const counts=domains.map(x=>[x,rows.filter(a=>a.domain===x).length]);const max=Math.max(1,...counts.map(x=>x[1]));$('#overview-domain-bars').innerHTML=counts.map(x=>bar(x[0],x[1],max)).join('');
 $('#overview-strategy-summary').innerHTML=[stat('تعداد اهداف فعال',objectives.length),stat('تعداد راهبردهای فعال',strategies.length),stat('اقدامات دارای حداقل یک راهبرد مرتبط',rows.filter(a=>a.strategies.length).length),stat('اقدامات بدون مسئول ثبت‌شده',rows.filter(a=>!a.owner).length)].join('');
 $('#overview-attention').innerHTML=[['مسئول اقدام تعیین‌نشده',rows.filter(a=>!a.owner).length],['تاریخ برنامه ناقص',rows.filter(a=>!a.plannedStart||!a.plannedFinish).length],['بدون مشارکت‌کننده ثبت‌شده',rows.filter(a=>!a.participants.length).length],['فاقد داده عملکرد واقعی',rows.filter(a=>a.actual===null&&a.achievement===null).length]].map(x=>`<div class="wb-attention"><strong>${fa(x[1])}</strong><span>${esc(x[0])}</span></div>`).join('');
}
function renderAdmin(){if($('[data-panel="admin-dashboard"]').classList.contains('standalone-replacement'))return;
 const d=$('#admin-domain-filter')?.value||'',st=$('#admin-status-filter')?.value||'',rows=filtered(d,st);
 const perf=rows.filter(a=>a.actual!==null||a.achievement!==null).length;
 $('#admin-kpis').innerHTML=[kpi('تعداد اقدامات در فیلتر',rows.length,'بر اساس حوزه و وضعیت انتخابی'),kpi('دارای عملکرد واقعی',perf,'حداقل یک مقدار ثبت‌شده'),kpi('بدون مسئول اقدام',rows.filter(a=>!a.owner).length,'فیلد مسئول اقدام در Workbook خالی است'),kpi('دارای تاریخ برنامه',rows.filter(a=>a.plannedStart&&a.plannedFinish).length,'هر دو تاریخ شروع و پایان ثبت شده')].join('');
 const counts=domains.map(x=>[x,rows.filter(a=>a.domain===x).length]);const max=Math.max(1,...counts.map(x=>x[1]));$('#admin-domain-bars').innerHTML=counts.map(x=>bar(x[0],x[1],max)).join('');
 $('#admin-performance-state').innerHTML=[stat('دارای عملکرد واقعی',perf),stat('بدون عملکرد واقعی',rows.length-perf),stat('وضعیت تأیید غالب',mostCommon(rows.map(approvalStatusOf))),stat('دارای مشارکت‌کننده',rows.filter(a=>a.participants.length).length)].join('');
 const sample=rows.filter(a=>a.actual!==null||!a.owner||!a.plannedStart).slice(0,12);
 $('#admin-actions-table').innerHTML=sample.map(a=>`<tr><td>${esc(a.code)}</td><td>${esc(a.title)}</td><td>${esc(a.domain)}</td><td>${esc(owner(a))}</td><td>${a.actual===null?'ثبت نشده':fa(a.actual)}</td><td><span class="wb-pill">${esc(approvalStatusOf(a))}</span></td></tr>`).join('')||'<tr><td colspan="6" class="wb-empty">رکوردی برای نمایش وجود ندارد.</td></tr>';
}
function mostCommon(xs){const c={};xs.forEach(x=>c[x]=(c[x]||0)+1);return Object.entries(c).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';}
function renderReport(){if($('[data-panel="reports"]').classList.contains('standalone-replacement'))return;
 const d=$('#report-domain-filter')?.value||'',o=$('#report-responsible-filter')?.value||'',s=$('#report-strategy-filter')?.value||'',q=($('#report-search')?.value||'').trim().toLowerCase();
 const rows=actions.filter(a=>(!d||a.domain===d)&&(!o||a.owner===o)&&(!s||a.strategies.includes(s))&&(!q||(a.code+' '+a.title).toLowerCase().includes(q)));
 $('#report-summary').textContent=`تعداد رکوردهای منطبق: ${fa(rows.length)} از ${fa(actions.length)} اقدام`;
 $('#report-table-body').innerHTML=rows.map(a=>`<tr><td>${esc(a.code)}</td><td>${esc(a.title)}</td><td>${esc(a.domain||'—')}</td><td>${esc(owner(a))}</td><td>${esc(participants(a))}</td><td>${esc(strategyNames(a))}</td><td>${a.actual===null?'ثبت نشده':fa(a.actual)}</td><td><span class="wb-pill">${esc(approvalStatusOf(a))}</span></td></tr>`).join('')||'<tr><td colspan="8" class="wb-empty">رکوردی با فیلترهای انتخابی پیدا نشد.</td></tr>';
}
function renderValidation(){if($('[data-panel="validation"]').classList.contains('standalone-replacement'))return;
 const v=D.validation,mode=$('#validation-mode')?.value||'InProgress';
 const err=mode==='InProgress'?v.previousInProgress.errors:'ارزیابی نشده';const warn=mode==='InProgress'?v.previousInProgress.warnings:'ارزیابی نشده';
 $('#validation-summary').innerHTML=`<div class="wb-validation-tile"><strong>${fa(err)}</strong><span>خطاها در گزارش مرجع قبلی</span></div><div class="wb-validation-tile"><strong>${fa(warn)}</strong><span>هشدارها در گزارش مرجع قبلی</span></div><div class="wb-validation-tile"><strong>${mode==='InProgress'?'در حال تکمیل':'نیازمند اجرای کنترل'}</strong><span>وضعیت این حالت</span></div>`;
 $('#validation-checks').innerHTML=[stat('اقدامات فعال',v.activeActions),stat('مسئول اقدام ثبت‌نشده',v.missingOwner),stat('شروع یا پایان برنامه ثبت‌نشده',v.missingPlannedDates),stat('فاقد داده عملکرد واقعی',v.activeActions-v.withPerformanceData),stat('بدون مشارکت‌کننده ثبت‌شده',v.withoutParticipants)].join('');
 $('#validation-final').innerHTML=[stat('حالت جاری','FinalRegistration'),stat('نتیجه ثبت نهایی','هنوز ارزیابی نشده است'),stat('خطاهای ثبت نهایی','در این پروتوتایپ اجرا نمی‌شود'),stat('توضیح','کنترل نهایی باید روی Workbook و موتور اعتبارسنجی واقعی اجرا شود')].join('');
 const entries=Object.entries(v.domainCounts);const max=Math.max(1,...entries.map(x=>x[1]));$('#validation-domains').innerHTML=entries.map(x=>bar(x[0],x[1],max)).join('');
}
// Strategic management: workbook names/codes and classifications, no invented entities.
function renderObjectives(){const body=$('#objectives-table-body');if(!body)return;body.innerHTML=objectives.map((o,i)=>`<tr><td>${fa(i+1)}</td><td>${esc(o.code)}</td><td>${esc(o.title)}</td><td>${esc(o.shortTitle)}</td><td><span class="wb-pill">فعال</span></td><td><button class="button button-secondary" type="button" data-readonly>مشاهده</button></td></tr>`).join('');$('#objectives-message').textContent=`${fa(objectives.length)} هدف فعال از Workbook بارگذاری شد.`;}
function renderStrategies(){const body=$('#strategies-table-body');if(!body)return;body.innerHTML=strategies.map((s,i)=>`<tr><td>${fa(i+1)}</td><td>${esc(s.code)}</td><td>${esc(s.title)}</td><td>${esc(s.shortTitle)}</td><td>${esc(s.objectives.map(c=>objectiveByCode[c]?.shortTitle||c).join('، ')||'هدف مرتبط ثبت نشده')}</td><td><span class="wb-pill">فعال</span></td><td><button class="button button-secondary" type="button" data-readonly>مشاهده</button></td></tr>`).join('');$('#strategies-message').textContent=`${fa(strategies.length)} راهبرد فعال از Workbook بارگذاری شد.`;}
function displayDate(value){if(!value)return '—';const d=new Date(value+'T00:00:00');if(Number.isNaN(d.getTime()))return '—';return new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
function renderActions(){const body=$('#actions-table-body');if(!body)return;const d=$('#action-domain-filter')?.value||'',q=($('#action-search')?.value||'').trim().toLowerCase(),rows=actions.filter(a=>(!d||a.domain===d)&&(!q||(a.code+' '+a.title).toLowerCase().includes(q)));body.innerHTML=rows.map(a=>`<tr><td class="action-code-cell">${esc(a.code||'—')}</td><td class="action-title-cell">${esc(a.title)}</td><td class="action-domain-cell">${esc(a.domain||'—')}</td><td>${esc(owner(a))}</td><td>${esc(a.actionType||'—')}</td><td class="action-date-cell">${esc(displayDate(a.plannedStart))}</td><td class="action-date-cell">${esc(displayDate(a.plannedFinish))}</td><td>${esc(a.planned??'—')}</td><td><span class="wb-pill">${esc(approvalStatusOf(a))}</span></td><td class="action-operation-cell"><button class="button button-secondary action-view-button" type="button" data-action-open="${esc(a.code)}">مشاهده</button></td></tr>`).join('');$('#actions-message').textContent=`${fa(rows.length)} اقدام از ${fa(actions.length)} اقدام فعال؛ مسئول اقدام برای ${fa(rows.filter(a=>!a.owner).length)} مورد در Workbook تعیین نشده است.`;const sm=$('#actions-summary');if(sm)sm.textContent=`کل: ${fa(actions.length)} | نمایش: ${fa(rows.length)} | حذف‌شده: ۰`;}
function renderPerformance(){const body=$('#performance-table-body');if(!body)return;const d=$('#performance-domain-filter')?.value||'',q=($('#performance-search')?.value||'').trim().toLowerCase(),rows=actions.filter(a=>(!d||a.domain===d)&&(!q||(a.code+' '+a.title).toLowerCase().includes(q)));body.innerHTML=rows.map(a=>`<tr><td>${esc(a.code)}</td><td>${esc(a.title)}</td><td>${esc(a.domain||'—')}</td><td>${esc(owner(a))}</td><td>${esc(a.planned??'—')}</td><td>${a.actual===null?'ثبت نشده':fa(a.actual)}</td><td><span class="wb-pill">${esc(approvalStatusOf(a))}</span></td><td><button class="button button-secondary" type="button" data-performance-open="${esc(a.code)}">مشاهده</button></td></tr>`).join('');const s=$('#performance-status');if(s)s.textContent=`${fa(rows.length)} اقدام در فهرست ثبت عملکرد`;}
function openPerformanceForm(code){const a=actions.find(x=>x.code===code);if(!a)return;const root=$('[data-panel="performance"]'),editor=$('#performance-editor');showChildOnly(root,editor);$('#performance-editor-title').textContent='فرم ثبت عملکرد اقدام';$('#performance-editor-subtitle').textContent=`${a.code} ـ ${a.title}`;$('#performance-readonly').innerHTML=`<div><b>کد اقدام</b><span>${esc(a.code)}</span></div><div><b>عنوان اقدام</b><span>${esc(a.title)}</span></div><div><b>حوزه</b><span>${esc(a.domain||'—')}</span></div><div><b>مسئول اقدام</b><span>${esc(owner(a))}</span></div><div><b>برنامه</b><span>${esc(a.planned??'—')}</span></div>`;$('#performance-form-domain').innerHTML=`<option>${esc(a.domain||'تعیین نشده')}</option>`;$('#performance-form-action').innerHTML=`<option>${esc(a.code+' ـ '+a.title)}</option>`;$('#performance-progress').value=a.achievement??'';$('#performance-execution-status').value=a.actual!==null?'در حال اجرا':'آغاز نشده';$('#performance-period-description').value=a.performanceDescription||'';$('#performance-obstacles').value=a.varianceReason||'';renderCrumb('performance','فرم ثبت عملکرد اقدام');editor?.scrollIntoView({behavior:'smooth',block:'start'});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-performance-open]');if(b)openPerformanceForm(b.dataset.performanceOpen);});
function openActionEditor(code){const a=actions.find(x=>x.code===code);if(!a)return;const parent=$('#actions-workspace'),editor=$('#action-editor');showChildOnly(parent,editor);const values={'ae-code':a.code,'ae-title':a.title,'ae-domain':a.domain,'ae-responsible':owner(a),'ae-external':a.externalOwner,'ae-type':a.actionType,'ae-start':displayDate(a.plannedStart),'ae-finish':displayDate(a.plannedFinish),'ae-duration':a.plannedDuration,'ae-unit':a.unit,'ae-planned':a.planned,'ae-indicator':a.performanceIndicator,'ae-activities':a.activities,'ae-impact':a.impactIndicator,'ae-actual':a.actual,'ae-achievement':a.achievement===null?'':`${fa(a.achievement*100)}٪`,'ae-actual-start':displayDate(a.actualStart),'ae-actual-finish':displayDate(a.actualFinish),'ae-actual-duration':a.actualDuration,'ae-start-variance':a.startVariance,'ae-finish-variance':a.finishVariance,'ae-variance-reasons':a.varianceReason,'ae-notes':a.notes};Object.entries(values).forEach(([id,value])=>{const el=$('#'+id);if(el)el.value=value??'—';});$('#ae-strategies').textContent=strategyNames(a);$('#ae-participants').textContent=participants(a);$('#ae-dependencies').textContent=a.prerequisites||'وابستگی ثبت نشده';$('#action-editor-title').textContent='مشاهده اقدام';$('#action-editor-subtitle').textContent=`${a.code} ـ ${a.title}`;renderCrumb('management',[{label:'مدیریت اقدامات',workspace:'actions-workspace'},{label:'مشاهده اقدام'}]);editor?.scrollIntoView({behavior:'smooth',block:'start'});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action-open]');if(b)openActionEditor(b.dataset.actionOpen);});
$('#action-editor-close')?.addEventListener('click',()=>{restoreChildOnly($('#actions-workspace'));renderCrumb('management','مدیریت اقدامات');});

$('#performance-editor-close')?.addEventListener('click',()=>{restoreChildOnly($('[data-panel="performance"]'));renderCrumb('performance');});
function renderDirectory(){const db=$('#domain-reference-body');if(db)db.innerHTML=[...D.topDomains.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.code)}</td><td>${esc(x.lead||'ثبت نشده')}</td><td>—</td></tr>`),...domains.map(x=>`<tr><td>—</td><td>—</td><td>—</td><td>${esc(x)}</td></tr>`) ].join('');const eb=$('#employee-reference-body');if(eb)eb.innerHTML=staff.map(x=>`<tr><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${esc(x.position||'ثبت نشده')}</td><td>${esc(x.topDomain||'ثبت نشده')}</td><td>${esc(x.supervisor||'ثبت نشده')}</td></tr>`).join('');const rb=$('#system-role-reference-body');if(rb)rb.innerHTML=(D.systemRoles||[]).map(x=>`<tr><td>${esc(x.code)}</td><td>${esc(x.name)}</td><td>${esc(x.roleClass||'—')}</td><td>${esc(x.description||'—')}</td></tr>`).join('');}
// Make original workbook-specific domain controls use exact category values.
['action-domain-filter','performance-domain-filter'].forEach(id=>fillSelect(id,domains));

$('#overview-domain-filter')?.addEventListener('change',renderOverview);
['admin-domain-filter','admin-status-filter'].forEach(id=>$('#'+id)?.addEventListener('change',renderAdmin));
['report-domain-filter','report-responsible-filter','report-strategy-filter'].forEach(id=>$('#'+id)?.addEventListener('change',renderReport));
$('#report-search')?.addEventListener('input',renderReport);
$('#action-domain-filter')?.addEventListener('change',renderActions);$('#action-search')?.addEventListener('input',renderActions);
$('#performance-domain-filter')?.addEventListener('change',renderPerformance);$('#performance-search')?.addEventListener('input',renderPerformance);
$('#report-export')?.addEventListener('click',()=>{const d=$('#report-domain-filter')?.value||'',o=$('#report-responsible-filter')?.value||'',s=$('#report-strategy-filter')?.value||'',q=($('#report-search')?.value||'').trim().toLowerCase();const rows=actions.filter(a=>(!d||a.domain===d)&&(!o||a.owner===o)&&(!s||a.strategies.includes(s))&&(!q||(a.code+' '+a.title).toLowerCase().includes(q)));const csv=[['کد اقدام','عنوان اقدام','حوزه','مسئول اقدام','مشارکت‌کنندگان','راهبردها','عملکرد واقعی','وضعیت تأیید'],...rows.map(a=>[a.code,a.title,a.domain,owner(a),participants(a),strategyNames(a),a.actual??'',approvalStatusOf(a)])].map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='گزارش-اقدامات-نمونه.csv';a.click();URL.revokeObjectURL(url);});
$('#validation-mode')?.addEventListener('change',renderValidation);$('#validation-refresh-button')?.addEventListener('click',()=>{renderValidation();const p=$('#validation-page-status');if(p)p.textContent='نمایش اطلاعات Workbook و گزارش مرجع بازخوانی شد؛ موتور اعتبارسنجی واقعی اجرا نشده است.';});
// Buttons that would write to the workbook are explicitly simulation-only.
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(['objective-create-button','strategy-create-button','action-create-button','performance-save-button','objective-save-button','strategy-save-button'].includes(b.id)){e.preventDefault();}});
['objective-form','strategy-form','action-draft-form','performance-form','holiday-add-form'].forEach(id=>$('#'+id)?.addEventListener('submit',e=>{e.preventDefault();}));

$$('#view-reports button, [data-panel="reports"] button').forEach(b=>{if(b.id==='export-report')b.addEventListener('click',()=>alert('گزارش نمونه آماده دریافت است.'));});
$$('[data-panel="validation"] [data-mode]').forEach(b=>b.addEventListener('click',()=>{const final=b.dataset.mode==='FinalRegistration';$('#error-count').textContent=final?'۱۲':'۰';$('#warning-count').textContent='۳۴۶';$('#final-status').textContent=final?'دارای مانع':'ارزیابی نشده';$('#validation-caption').textContent=`حالت ${b.dataset.mode} · خطا: ${final?'۱۲':'۰'} · هشدار: ۳۴۶`;}));
$('#run-validation')?.addEventListener('click',()=>alert('اعتبارسنجی نمونه اجرا شد؛ داده‌ای در Workbook تغییر نمی‌کند.'));

renderOverview();renderAdmin();renderReport();renderValidation();renderObjectives();renderStrategies();renderActions();renderPerformance();renderRelationships();renderDirectory();
window.PRA_initGlobalTables?.();
const status=$('#status');if(status)status.textContent='داده‌های ساختاری از Workbook بارگذاری شده‌اند؛ مقادیر عملکردی صرفاً مطابق داده‌های ثبت‌شده نمایش داده می‌شوند.';
const conn=$('#connection-label');if(conn)conn.textContent='محیط شبیه‌سازی مستقل';
})();