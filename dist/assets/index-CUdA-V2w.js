(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var dt=[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`,`Jul`,`Aug`,`Sep`,`Oct`,`Nov`,`Dec`],Y=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];function an(e){return`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,`0`)}-${String(e.getDate()).padStart(2,`0`)}`}function r(e=new Date){return an(e)}function i(e,t=new Date){return an(new Date(t.getFullYear(),t.getMonth(),t.getDate()+e))}function a(e){let t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);if(!t)return null;let n=Number(t[1]),r=Number(t[2]),i=Number(t[3]),a=new Date(n,r-1,i,12,0,0,0);return a.getFullYear()!==n||a.getMonth()!==r-1||a.getDate()!==i?null:a}function o(e){return typeof e==`string`&&a(e)!==null}function s(e,t=r()){let n=a(e),i=a(t);return!n||!i?0:Math.round((n.getTime()-i.getTime())/864e5)}function c(e,t={}){let n=a(e);if(!n)return{label:e,tone:`normal`,full:e};let i=t.today??r(),o=a(i)??new Date,c=s(e,i),u=`${Y[n.getDay()]}, ${dt[n.getMonth()]} ${n.getDate()}, ${n.getFullYear()}`;if(t.done)return{label:l(n,o),tone:`done`,full:u};if(c<0){let e=Math.abs(c);return{label:e===1?`1d overdue`:`${e}d overdue`,tone:`overdue`,full:u}}return c===0?{label:`Today`,tone:`today`,full:u}:c===1?{label:`Tomorrow`,tone:`soon`,full:u}:c>1&&c<=7?{label:Y[n.getDay()],tone:`soon`,full:u}:{label:l(n,o),tone:`normal`,full:u}}function l(e,t){let n=dt[e.getMonth()];return e.getFullYear()===t.getFullYear()?`${n} ${e.getDate()}`:`${n} ${e.getDate()}, ${e.getFullYear()}`}var u=[{id:`l-research`,name:`Research`,color:`sky`},{id:`l-design`,name:`Design`,color:`violet`},{id:`l-copy`,name:`Copy`,color:`rose`},{id:`l-eng`,name:`Engineering`,color:`teal`},{id:`l-growth`,name:`Growth`,color:`amber`},{id:`l-bugs`,name:`Bugs`,color:`coral`}],d=[{id:`m-maya`,name:`Maya Chen`,role:`Product Lead`,color:`#C85A3B`,initials:`MC`},{id:`m-jonas`,name:`Jonas Reed`,role:`Brand & Product Design`,color:`#3E7C6B`,initials:`JR`},{id:`m-priya`,name:`Priya Nair`,role:`Engineering`,color:`#6A5AA8`,initials:`PN`},{id:`m-theo`,name:`Theo Martins`,role:`Growth & Content`,color:`#A8762A`,initials:`TM`}];function f(e,t){let n=(e.checklist??[]).map(([t,n],r)=>({id:`${e.id}-step-${r+1}`,text:t,done:n}));return{id:e.id,title:e.title,description:e.description,labelIds:e.labels,priority:e.priority,dueDate:e.dueInDays===null?null:i(e.dueInDays,t),assigneeId:e.assignee,checklist:n,createdAt:new Date(t.getTime()-e.createdDaysAgo*24*60*60*1e3).toISOString()}}var p={backlog:[{id:`c-pillars`,title:`Define launch messaging pillars`,description:`Turn the positioning work into three crisp pillars the whole launch can rally behind.`,labels:[`l-copy`,`l-growth`],priority:`medium`,dueInDays:6,assignee:`m-theo`,checklist:[[`Audit competitor messages`,!0],[`Draft the three pillars`,!1],[`Pressure-test with sales`,!1]],createdDaysAgo:12},{id:`c-beta`,title:`Plan beta tester invite flow`,description:`Map the invite, onboarding and feedback loop for the first 50 beta testers.`,labels:[`l-research`,`l-design`],priority:`low`,dueInDays:9,assignee:`m-jonas`,checklist:[[`Outline invite touchpoints`,!1],[`Sketch the welcome email`,!1]],createdDaysAgo:10},{id:`c-pricing`,title:`Draft pricing FAQ`,description:`Answer the five questions prospects keep asking about plans and switching.`,labels:[`l-copy`],priority:`low`,dueInDays:null,assignee:`m-maya`,createdDaysAgo:8},{id:`c-partners`,title:`Explore launch-week partnerships`,description:`Shortlist five complementary tools for a co-marketing swap in launch week.`,labels:[`l-growth`],priority:`medium`,dueInDays:12,assignee:`m-theo`,checklist:[[`Longlist ten potential partners`,!1]],createdDaysAgo:6}],progress:[{id:`c-onboarding`,title:`Refine onboarding copy`,description:`Tighten the first-run experience so a new team reaches its first board in under two minutes.`,labels:[`l-copy`,`l-design`],priority:`high`,dueInDays:0,assignee:`m-maya`,checklist:[[`Map the current onboarding steps`,!0],[`Rewrite the welcome screen`,!0],[`Edit empty-state microcopy`,!1],[`Review with support team`,!1]],createdDaysAgo:14},{id:`c-tour`,title:`Build interactive product tour`,description:`A four-step tour that shows drag-and-drop, filtering and sharing in context.`,labels:[`l-eng`,`l-design`],priority:`urgent`,dueInDays:2,assignee:`m-priya`,checklist:[[`Finalize tour script`,!0],[`Implement step anchors`,!1],[`Add keyboard navigation`,!1],[`Polish transitions`,!1]],createdDaysAgo:9},{id:`c-email`,title:`Design launch email series`,description:`Three-email sequence for the waitlist: teaser, invite and launch-day reminder.`,labels:[`l-design`,`l-copy`],priority:`high`,dueInDays:3,assignee:`m-jonas`,checklist:[[`Wireframe email one`,!1],[`Illustrate the header art`,!1],[`Hand off to lifecycle`,!1]],createdDaysAgo:7}],review:[{id:`c-hero`,title:`Landing page hero section`,description:`New headline, product still and social proof strip. Ready for a final copy and design pass.`,labels:[`l-design`,`l-copy`],priority:`high`,dueInDays:1,assignee:`m-jonas`,checklist:[[`Hero headline options`,!0],[`Desktop and mobile layouts`,!0],[`Social proof strip`,!0],[`Final accessibility check`,!1]],createdDaysAgo:11},{id:`c-analytics`,title:`Set up launch analytics events`,description:`Track activation, invite opens and board creation without adding noise to the dashboard.`,labels:[`l-eng`],priority:`medium`,dueInDays:4,assignee:`m-priya`,checklist:[[`Define event taxonomy`,!0],[`Instrument signup flow`,!0],[`Validate dashboards`,!1]],createdDaysAgo:8},{id:`c-partner-post`,title:`Partner announcement post`,description:`Co-authored blog post with Northwind to introduce the integration.`,labels:[`l-copy`,`l-growth`],priority:`medium`,dueInDays:5,assignee:`m-theo`,checklist:[[`Collect quotes from Northwind`,!0],[`Legal review`,!1]],createdDaysAgo:5},{id:`c-qa`,title:`QA pass on signup flow`,description:`Check every validation state, error message and edge case before the tour ships.`,labels:[`l-eng`,`l-bugs`],priority:`urgent`,dueInDays:0,assignee:`m-priya`,checklist:[[`Test email validation`,!0],[`Verify error states`,!1],[`Check mobile browsers`,!1],[`Sign off with product`,!1]],createdDaysAgo:4}],done:[{id:`c-goals`,title:`Lock launch date and goals`,description:`Align leadership on the date, primary metric and the non-goals for launch.`,labels:[`l-research`],priority:`medium`,dueInDays:-3,assignee:`m-maya`,checklist:[[`Interview five stakeholders`,!0],[`Draft launch goals`,!0],[`Get final sign-off`,!0]],createdDaysAgo:21},{id:`c-brand`,title:`Create brand asset pack`,description:`Logos, color tokens and social templates packaged for partners and press.`,labels:[`l-design`],priority:`low`,dueInDays:-1,assignee:`m-jonas`,checklist:[[`Export logo variations`,!0],[`Prepare social templates`,!0]],createdDaysAgo:16},{id:`c-feedback-tool`,title:`Choose beta feedback tool`,description:`Compared three tools against security, pricing and in-app survey needs.`,labels:[`l-research`,`l-eng`],priority:`low`,dueInDays:-4,assignee:`m-priya`,createdDaysAgo:18},{id:`c-waitlist`,title:`Confirm waitlist incentive`,description:`Early-access teams get three months of the Growth plan. Copy is approved.`,labels:[`l-growth`,`l-copy`],priority:`medium`,dueInDays:-2,assignee:`m-theo`,checklist:[[`Draft incentive options`,!0],[`Confirm with finance`,!0]],createdDaysAgo:13}]};function m(e=new Date){let t={};for(let n of[`backlog`,`progress`,`review`,`done`])for(let r of p[n])t[r.id]=f(r,e);return{title:`Product Launch`,description:`Everything we need to take Tandem from waitlist to launch day.`,columns:[{id:`backlog`,title:`Backlog`,accent:`slate`,cardIds:p.backlog.map(e=>e.id)},{id:`progress`,title:`In Progress`,accent:`amber`,cardIds:p.progress.map(e=>e.id)},{id:`review`,title:`In Review`,accent:`violet`,cardIds:p.review.map(e=>e.id)},{id:`done`,title:`Done`,accent:`green`,cardIds:p.done.map(e=>e.id)}],cards:t,labels:u.map(e=>({...e})),members:d.map(e=>({...e}))}}function h(e){return`${e}-${typeof crypto<`u`&&typeof crypto.randomUUID==`function`?crypto.randomUUID():`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`}`}function g(e,t=`id`){if(typeof e==`string`){let t=e.trim().replace(/[^a-zA-Z0-9_-]/g,``).slice(0,64);if(t.length>0)return t}return h(t)}var _=[`coral`,`amber`,`lime`,`teal`,`sky`,`violet`,`rose`,`slate`],v=[`slate`,`amber`,`violet`,`green`],y=[`none`,`low`,`medium`,`high`,`urgent`];function b(e){return typeof e==`object`&&!!e&&!Array.isArray(e)}function x(e,t,n=``){if(typeof e!=`string`)return n;let r=e.trim();return r.length>0?r.slice(0,t):n}function S(e){return typeof e==`string`&&y.includes(e)}function C(e){let t=e.split(/\s+/).filter(Boolean);return t.length===0?`?`:(t.length===1?t[0].slice(0,2):`${t[0][0]}${t[t.length-1][0]}`).toUpperCase()}function w(e){if(!b(e))return{ok:!1,error:`That file doesn't contain a board.`};let t=`board`in e?e.board:e;if(!b(t))return{ok:!1,error:`That file doesn't contain a board.`};if(!Array.isArray(t.columns)||t.columns.length===0)return{ok:!1,error:`A board needs at least one column.`};if(!b(t.cards))return{ok:!1,error:`A board needs a cards list.`};if(t.columns.length>8)return{ok:!1,error:`A board can have at most 8 columns.`};let n=Object.entries(t.cards);if(n.length>500)return{ok:!1,error:`A board can hold at most 500 cards.`};let r=[],i=new Map,a=new Set;if(Array.isArray(t.labels))for(let e of t.labels.slice(0,24)){if(!b(e))continue;let t=typeof e.id==`string`?e.id:``,n=g(e.id,`label`);for(;a.has(n)||t&&i.has(t);)n=h(`label`);a.add(n),t&&i.set(t,n);let o=_.includes(e.color)?e.color:`slate`;r.push({id:n,name:x(e.name,28,`Untitled`),color:o})}let s=[],c=new Map,l=new Set;if(Array.isArray(t.members))for(let e of t.members.slice(0,50)){if(!b(e))continue;let t=typeof e.id==`string`?e.id:``,n=g(e.id,`member`);for(;l.has(n)||t&&c.has(t);)n=h(`member`);l.add(n),t&&c.set(t,n);let r=x(e.name,48,`Teammate`),i=typeof e.color==`string`&&/^#[0-9a-fA-F]{6}$/.test(e.color)?e.color:`#5B7A70`,a=x(e.initials,3,C(r)).toUpperCase();s.push({id:n,name:r,role:x(e.role,48,``),color:i,initials:a})}let u={},d=new Map,f=new Set,p=new Date().toISOString();for(let[e,t]of n){if(!b(t))continue;let n=typeof t.id==`string`&&t.id.trim()?t.id:e,r=g(n,`card`);for(;f.has(r)||n&&d.has(n);)r=h(`card`);f.add(r),n&&d.set(n,r),e&&!d.has(e)&&d.set(e,r);let a=x(t.title,160,`Untitled card`),s=typeof t.description==`string`?t.description.trim().slice(0,4e3):``,l=S(t.priority)?t.priority:`none`,m=o(t.dueDate)?t.dueDate:null,_=Array.isArray(t.labelIds)?t.labelIds:[],v=[];for(let e of _){if(typeof e!=`string`)continue;let t=i.get(e);t&&!v.includes(t)&&v.push(t)}let y=null;typeof t.assigneeId==`string`&&(y=c.get(t.assigneeId)??null);let C=[],w=Array.isArray(t.checklist)?t.checklist:[],T=new Set;for(let e of w.slice(0,60)){if(!b(e))continue;let t=x(e.text,140);if(!t)continue;let n=g(e.id,`step`);for(;T.has(n);)n=h(`step`);T.add(n),C.push({id:n,text:t,done:e.done===!0})}u[r]={id:r,title:a,description:s,labelIds:v,priority:l,dueDate:m,assigneeId:y,checklist:C,createdAt:typeof t.createdAt==`string`&&!Number.isNaN(Date.parse(t.createdAt))?t.createdAt:p}}let m=[],y=new Set,w=new Set;for(let[e,n]of t.columns.entries()){if(!b(n))continue;let t=g(n.id,`column`);for(;y.has(t);)t=h(`column`);y.add(t);let r=[],i=Array.isArray(n.cardIds)?n.cardIds:[];for(let e of i){if(typeof e!=`string`)continue;let t=d.get(e);t&&!w.has(t)&&(w.add(t),r.push(t))}m.push({id:t,title:x(n.title,32,`Stage ${e+1}`),accent:v.includes(n.accent)?n.accent:v[e%v.length],cardIds:r})}if(m.length===0)return{ok:!1,error:`A board needs at least one valid column.`};for(let e of Object.keys(u))w.has(e)||(m[0].cardIds.push(e),w.add(e));return{ok:!0,board:{title:x(t.title,60,`Untitled board`),description:x(t.description,160,``),columns:m,cards:u,labels:r,members:s}}}var T=`tandem.board.v1`,E=`tandem.theme`;function D(e){try{return window.localStorage.setItem(T,JSON.stringify(e)),!0}catch{return!1}}function O(e){return typeof structuredClone==`function`?structuredClone(e):JSON.parse(JSON.stringify(e))}function k(e,t,n,r=60){let i=[...e.past,{label:n,board:O(t)}];return i.length>r&&i.splice(0,i.length-r),{past:i,future:[]}}function A(e,t,n=60){let r=e.past[e.past.length-1];return r?{history:{past:e.past.slice(0,-1),future:[{label:r.label,board:O(t)},...e.future].slice(0,n)},board:O(r.board),label:r.label}:null}function ee(e,t,n=60){let r=e.future[0];if(!r)return null;let i=e.future.slice(1),a=[...e.past,{label:r.label,board:O(t)}];return a.length>n&&a.splice(0,a.length-n),{history:{past:a,future:i},board:O(r.board),label:r.label}}var te={light:`#F2ECDF`,dark:`#0F1715`};function j(e){return e===`light`||e===`dark`}function ne(e,t=new Date){let n={app:`Tandem`,version:1,exportedAt:t.toISOString(),board:e};return`${JSON.stringify(n,null,2)}
`}function re(e,t=new Date){return`tandem-${e.title.toLowerCase().trim().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,40)||`board`}-${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,`0`)}-${String(t.getDate()).padStart(2,`0`)}.json`}function ie(e,t=new Date){let n=re(e,t),r=new Blob([ne(e,t)],{type:`application/json`}),i=URL.createObjectURL(r),a=document.createElement(`a`);return a.href=i,a.download=n,a.rel=`noopener`,a.style.display=`none`,document.body.appendChild(a),a.click(),a.remove(),window.setTimeout(()=>URL.revokeObjectURL(i),1500),n}async function ae(e){if(e.size>2e6)return{ok:!1,error:`That file is larger than 2 MB, which is too big for a board.`};let t,n;try{t=await e.text()}catch{return{ok:!1,error:`The file couldn't be read. Please try again.`}}try{n=JSON.parse(t)}catch{return{ok:!1,error:`That file isn't valid JSON. Choose a Tandem export (.json).`}}return w(n)}var oe={"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`};function M(e){return String(e??``).replace(/[&<>"']/g,e=>oe[e])}function N(e){return e.target instanceof Element?e.target:null}var se={menu:`<path d="M4 7h16M4 12h16M4 17h16"/>`,search:`<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>`,plus:`<path d="M12 5v14M5 12h14"/>`,x:`<path d="M18 6 6 18M6 6l12 12"/>`,undo:`<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>`,redo:`<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>`,sun:`<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.4 19.6 6 18M18 6l1.6-1.6"/>`,moon:`<path d="M20.5 13.2A8.6 8.6 0 1 1 10.8 3.5a6.9 6.9 0 0 0 9.7 9.7Z"/>`,more:`<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>`,sliders:`<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`,download:`<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>`,upload:`<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>`,trash:`<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12M10 11v5.5M14 11v5.5"/>`,copy:`<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.2A1.7 1.7 0 0 0 13.8 4.5H6.2A1.7 1.7 0 0 0 4.5 6.2v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3"/>`,edit:`<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 7.5 3 3"/>`,calendar:`<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>`,flag:`<path d="M5.5 21V4M5.5 4.5h12l-2.4 4 2.4 4h-12"/>`,check:`<path d="m5 12.5 4.5 4.5L19 7"/>`,checkCircle:`<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.2"/>`,circle:`<circle cx="12" cy="12" r="8.5"/>`,inbox:`<path d="M4 13.5 6.2 5.5h11.6L20 13.5v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4Z"/><path d="M4 13.5h4.5l1.3 2.2h4.4l1.3-2.2H20"/>`,loader:`<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>`,eye:`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>`,tag:`<path d="M3.5 11.5V4.5h7l9.5 9.5-7 7-9.5-9.5Z"/><circle cx="7.8" cy="8" r="1.2" fill="currentColor" stroke="none"/>`,help:`<circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 1 1 4.2 2.3c-.9.6-1.6 1.1-1.6 2.2"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>`,keyboard:`<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7.5 14h9"/>`,refresh:`<path d="M4 11a8 8 0 0 1 13.8-5.3L20 8M20 4v4h-4M20 13a8 8 0 0 1-13.8 5.3L4 16M4 20v-4h4"/>`,chevronDown:`<path d="m6 9 6 6 6-6"/>`,alert:`<path d="M12 4 2.8 19.5h18.4L12 4Z"/><path d="M12 9.5v4.3"/><circle cx="12" cy="16.6" r="1" fill="currentColor" stroke="none"/>`,listChecks:`<path d="m4 7 1.4 1.4L8 5.8M4 13l1.4 1.4L8 11.8M4 19l1.4 1.4L8 17.8M11 7h9M11 13h9M11 19h9"/>`,user:`<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>`,arrowLeft:`<path d="M19 12H5M11 6l-6 6 6 6"/>`,arrowRight:`<path d="M5 12h14M13 6l6 6-6 6"/>`,sparkle:`<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>`,layers:`<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>`};function P(e,t=18,n=``){return`<svg class="${n?`icon ${n}`:`icon`}" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${se[e]}</svg>`}function F(e,t){return e.find(e=>e.id===t)}function ce(e,t=``){return`<span class="label-pill label-pill--${e.color}${t?` ${t}`:``}">${M(e.name)}</span>`}var le=[`urgent`,`high`,`medium`,`low`,`none`],I={urgent:`Urgent`,high:`High`,medium:`Medium`,low:`Low`,none:`No priority`},ue=[`urgent`,`high`,`medium`,`low`,`none`];function de(e){let t=new Set;for(let n of e.toLowerCase().split(/\s+/)){let e=n.trim();e&&t.add(e)}return[...t]}function et(e){return e.replace(/[.*+?^${}()|[\]\\]/g,`\\$&`)}function L(e,t){let n=de(t).sort((e,t)=>t.length-e.length);if(n.length===0)return M(e);let r=RegExp(`(${n.map(et).join(`|`)})`,`gi`);return e.split(r).map((e,t)=>t%2==1?`<mark>${M(e)}</mark>`:M(e)).join(``)}function R(e,t){if(t)return e.find(e=>e.id===t)}function z(e,t=`sm`){return`<span class="avatar avatar--${t}" style="--avatar-bg:${M(e.color)}" title="${M(e.name)}" aria-label="${M(e.name)}">${M(e.initials)}</span>`}function B(e,t){return e.data.columns.find(e=>e.cardIds.includes(t))?.id??null}var tt=[{value:`any`,label:`Any time`,hint:`No due-date filter`},{value:`overdue`,label:`Overdue`,hint:`Past due and not in the final column`},{value:`today`,label:`Today`,hint:`Due today`},{value:`week`,label:`Next 7 days`,hint:`Due today through the next seven days`},{value:`none`,label:`No due date`,hint:`Cards without a due date`}];function V(){return{labelIds:[],priorities:[],due:`any`}}function H(e,t=r()){let{data:n,ui:i}=e;return n.columns.map(e=>{let r=function(e,t){return t.columns.length>0&&t.columns[t.columns.length-1].id===e.id}(e,n),a=e.cardIds.map(e=>n.cards[e]).filter(e=>!!e);return{column:e,cards:a.filter(e=>function(e,t,n,r){let i=de(t);if(i.length===0)return!0;let a=e.labelIds.map(e=>n.find(t=>t.id===e)?.name??``).join(` `),o=r.find(t=>t.id===e.assigneeId)?.name??``,s=`${e.title} ${e.description} ${a} ${o}`.toLowerCase();return i.every(e=>s.includes(e))}(e,i.search,n.labels,n.members)&&function(e,t){let{done:n,filters:r,today:i}=t;return r.labelIds.length>0&&!r.labelIds.some(t=>e.labelIds.includes(t))||r.priorities.length>0&&!r.priorities.includes(e.priority)?!1:function(e,t,n,r){if(t===`any`)return!0;if(t===`none`)return e.dueDate===null;if(n||e.dueDate===null)return!1;let i=s(e.dueDate,r);return t===`overdue`?i<0:t===`today`?i===0:i>=0&&i<=7}(e,r.due,n,i)}(e,{done:r,filters:i.filters,today:t})),total:a.length,done:r}})}function nt(e,t=r()){return H(e,t).reduce((e,t)=>e+t.cards.length,0)}function U(e){return e.labelIds.length+e.priorities.length+(e.due===`any`?0:1)}function rt(e,t){return U(e)>0||t.trim().length>0}function it(e,t){let n=e.getState().ui.filters,r=n.labelIds.includes(t)?n.labelIds.filter(e=>e!==t):[...n.labelIds,t];e.setUI({filters:{...n,labelIds:r}})}function at(e,t){let n=e.getState().ui.filters,r=n.priorities.includes(t)?n.priorities.filter(e=>e!==t):[...n.priorities,t];e.setUI({filters:{...n,priorities:r}})}function ot(e,t){let n=e.getState().ui.filters;e.setUI({filters:{...n,due:t}})}function st(e){e.setUI({filters:V()})}function ct(e){e.setUI({search:``,filters:V(),filterOpen:!1})}var lt={slate:`inbox`,amber:`loader`,violet:`eye`,green:`checkCircle`};function ut(e,t,n=r()){let i=H(t,n),a=rt(t.ui.filters,t.ui.search),o=i.reduce((e,t)=>e+t.cards.length,0),s=Object.keys(t.data.cards).length;a&&o===0?(e.innerHTML=function(e,t){let n=e.ui.search.trim().length>0,r=U(e.ui.filters),i=n?`No cards match your search.`:`No cards match these filters.`,a=n?`Try a shorter keyword or clear the view to see all ${t} cards again.`:`None of your ${t} cards fit this combination. Loosen a filter to bring work back into view.`;return`
    <div class="board-empty">
      <div class="board-empty__art" aria-hidden="true">
        ${P(`search`,30)}
        <span class="board-empty__spark">${P(`sparkle`,18)}</span>
      </div>
      <p class="eyebrow">Nothing in this view${r>0?` · ${r} active`:``}</p>
      <h2 class="board-empty__title">${i}</h2>
      <p class="board-empty__text">${a}</p>
      <button type="button" class="btn btn--primary" data-action="clear-criteria">${P(`refresh`,16)}<span>Clear search &amp; filters</span></button>
    </div>
  `}(t,s),e.classList.add(`board--empty`)):(e.classList.remove(`board--empty`),e.innerHTML=i.map(e=>function(e,t,n,i){let{column:a,cards:o,total:s,done:l}=e,u=lt[a.accent]??`layers`,d=n?`${o.length} of ${s} cards shown`:`${s} ${s===1?`card`:`cards`}`,f=n&&o.length!==s?`${o.length}/${s}`:String(s),p=o.map(e=>function(e,t,n){var i;let a=n.today??r(),{column:o,done:s,search:l}=n,u=e.labelIds.map(e=>F(t.labels,e)).filter(e=>!!e).map(e=>ce(e)).join(``),d=e.dueDate?c(e.dueDate,{done:s,today:a}):null,f=e.checklist.filter(e=>e.done).length,p=e.checklist.length,m=p>0&&f===p,h=[],g=(i=e.priority)!==`high`&&i!==`urgent`?``:`<span class="priority-pill priority-pill--${i}">${P(`flag`,12)}<span>${M(I[i])}</span></span>`;g&&h.push(g),d&&h.push(`<span class="meta-chip meta-chip--${d.tone}" title="Due ${M(d.full)}">${P(`calendar`,13)}<span>${M(d.label)}</span></span>`),p>0&&h.push(`<span class="meta-chip meta-chip--steps${m?` is-complete`:``}" title="${f} of ${p} checklist steps done">${P(m?`checkCircle`:`listChecks`,13)}<span>${f}/${p}</span></span>`);let _=R(t.members,e.assigneeId),v=e.description.replace(/\s+/g,` `).trim();return`
    <article
      class="card${s?` card--done`:``}"
      data-card-id="${M(e.id)}"
      data-column-id="${M(o.id)}"
      tabindex="0"
      role="group"
      aria-roledescription="card"
      aria-label="${M(function(e,t,n,r){let i=[`Card: ${e.title}`],a=e.labelIds.map(e=>F(t.labels,e)?.name).filter(e=>!!e);if(a.length>0&&i.push(`labels ${a.join(`, `)}`),e.priority!==`none`&&i.push(`${e.priority} priority`),e.dueDate){let t=c(e.dueDate,{done:n,today:r});i.push(`due ${t.full}`)}let o=R(t.members,e.assigneeId);return o&&i.push(`assigned to ${o.name}`),i.join(`, `)}(e,t,s,a))}"
    >
      <div class="card__top">
        <div class="card__labels">${u}</div>
        <button
          type="button"
          class="card__menu-btn"
          data-action="card-menu"
          data-card-id="${M(e.id)}"
          aria-haspopup="menu"
          aria-label="Actions for ${M(e.title)}"
          title="Card actions"
        >${P(`more`,17)}</button>
      </div>
      <h3 class="card__title">${L(e.title,l)}</h3>
      ${v?`<p class="card__desc">${L(v,l)}</p>`:``}
      <div class="card__footer">
        <div class="card__meta">${h.join(``)}</div>
        ${_?z(_,`sm`):``}
      </div>
    </article>
  `}(e,t.data,{column:a,done:l,search:t.ui.search,today:i})).join(``);return`
    <section
      class="column"
      data-column-id="${M(a.id)}"
      data-accent="${a.accent}"
      aria-labelledby="column-title-${M(a.id)}"
    >
      <header class="column__head">
        <div class="column__heading">
          <span class="column__icon" aria-hidden="true">${P(u,15)}</span>
          <h2 class="column__title" id="column-title-${M(a.id)}">${M(a.title)}</h2>
          <span class="column__count" aria-label="${M(d)}">${M(f)}</span>
        </div>
        <button
          type="button"
          class="column__quick-add"
          data-action="add-card"
          data-column-id="${M(a.id)}"
          aria-label="Add card to ${M(a.title)}"
          title="Add card to ${M(a.title)}"
        >${P(`plus`,17)}</button>
      </header>
      <div class="column__cards" data-cards-container>
        ${o.length>0?p:n?`<div class="column__empty">
      <span class="column__empty-icon">${P(`search`,18)}</span>
      <p class="column__empty-title">No matches here</p>
      <p class="column__empty-text">Try another filter or drop a card in.</p>
    </div>`:`<div class="column__empty">
    <span class="column__empty-icon">${P(`inbox`,18)}</span>
    <p class="column__empty-title">Nothing here yet</p>
    <p class="column__empty-text">Add a card or drag one into this stage.</p>
  </div>`}
      </div>
      <button
        type="button"
        class="column__add"
        data-action="add-card"
        data-column-id="${M(a.id)}"
      >${P(`plus`,15)}<span>Add a card</span></button>
    </section>
  `}(e,t,a,n)).join(``))}var W=null;function G(){W&&=(window.clearTimeout(W.timer),W.dismissTimer!==null&&window.clearTimeout(W.dismissTimer),W.element.remove(),null)}function K(e,t={}){let n=document.getElementById(`toast-root`);if(!n)return;G();let r=t.kind??`default`,i=document.createElement(`div`);i.className=`toast toast--${r}`,i.setAttribute(`role`,r===`error`?`alert`:`status`);let a=t.actionLabel&&t.onAction?`<button type="button" class="toast__action">${M(t.actionLabel)}</button>`:``;i.innerHTML=`
    <span class="toast__icon">${P(r===`error`?`alert`:`check`,16)}</span>
    <span class="toast__message">${M(e)}</span>
    ${a}
    <button type="button" class="toast__close" aria-label="Dismiss notification">${P(`x`,14)}</button>
  `;let o=()=>{W&&W.element===i&&(window.clearTimeout(W.timer),i.classList.remove(`is-visible`),W.dismissTimer=window.setTimeout(()=>{W?.element===i&&G()},180))};i.querySelector(`.toast__action`)?.addEventListener(`click`,()=>{let e=t.onAction;G(),e?.()}),i.querySelector(`.toast__close`)?.addEventListener(`click`,o),n.appendChild(i),requestAnimationFrame(()=>i.classList.add(`is-visible`));let s=t.duration??(t.onAction?6500:3600);W={element:i,timer:window.setTimeout(o,s),dismissTimer:null}}var e=document.getElementById(`app`);if(!e)throw Error(`App root was not found`);var q=function(e){let t={data:e.board,ui:{search:``,filters:{labelIds:[],priorities:[],due:`any`},filterOpen:!1,sidebarOpen:!1},history:{past:[],future:[]},theme:e.theme,savedAt:e.savedAt??null},n=new Set,r=()=>{for(let e of n)e(t)};return{getState:()=>t,subscribe:e=>(n.add(e),()=>n.delete(e)),commit:(e,n)=>{let i=structuredClone(t.data),a=n(i)??i,o=k(t.history,t.data,e),s=D(a);return t={...t,data:a,history:o,savedAt:s?Date.now():null},r(),e},undo:()=>{let e=A(t.history,t.data);if(!e)return null;let n=D(e.board);return t={...t,data:e.board,history:e.history,savedAt:n?Date.now():null},r(),e.label},redo:()=>{let e=ee(t.history,t.data);if(!e)return null;let n=D(e.board);return t={...t,data:e.board,history:e.history,savedAt:n?Date.now():null},r(),e.label},setUI:e=>{let n={...t.ui,...e};(n.search!==t.ui.search||n.filterOpen!==t.ui.filterOpen||n.sidebarOpen!==t.ui.sidebarOpen||n.filters!==t.ui.filters)&&(t={...t,ui:n},r())},toggleTheme:()=>{let e=t.theme===`light`?`dark`:`light`;(function(e){document.documentElement.dataset.theme=e,document.documentElement.style.colorScheme=e;let t=document.querySelector(`meta[name="theme-color"]`);t&&(t.content=te[e])})(e),function(e){try{window.localStorage.setItem(E,e)}catch{}}(e),t={...t,theme:e},r()},nextUndoLabel:()=>{var e=t.history;return e.past[e.past.length-1]?.label??null},nextRedoLabel:()=>function(e){return e.future[0]?.label??null}(t.history)}}({board:function(){try{let e=window.localStorage.getItem(T);if(e){let t=w(JSON.parse(e));if(t.ok)return{board:t.board,persisted:!0}}}catch{}return{board:m(),persisted:!1}}().board,theme:function(){let e=document.documentElement.dataset.theme;if(j(e))return e;try{let e=window.localStorage.getItem(E);if(j(e))return e}catch{}return window.matchMedia?.(`(prefers-color-scheme: dark)`).matches?`dark`:`light`}()});e.innerHTML=`
  <div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <div class="brand"><span class="brand__mark">T</span><span>Tandem</span></div>
      <nav class="sidebar__nav" aria-label="Board views">
        <button type="button" class="nav-item" data-view="all">${P(`layers`,17)}<span>All cards</span></button>
        <button type="button" class="nav-item" data-view="due">${P(`calendar`,17)}<span>Due soon</span></button>
        <button type="button" class="nav-item" data-view="high">${P(`flag`,17)}<span>High priority</span></button>
      </nav>
      <div class="sidebar__summary">
        <p class="eyebrow">This board</p>
        <div id="board-summary"></div>
      </div>
      <div class="sidebar__footer">
        <button type="button" class="icon-btn" id="theme-button" aria-label="Switch theme"></button>
        <button type="button" class="icon-btn" id="export-button" aria-label="Export board" title="Export board">${P(`download`,18)}</button>
        <button type="button" class="icon-btn" id="import-button" aria-label="Import board" title="Import board">${P(`upload`,18)}</button>
      </div>
    </aside>

    <main class="workspace">
      <header class="topbar">
        <button type="button" class="icon-btn sidebar-toggle" id="sidebar-toggle" aria-label="Toggle sidebar">${P(`menu`,19)}</button>
        <div class="board-heading">
          <p class="eyebrow">Product launch</p>
          <h1 id="board-title"></h1>
        </div>
        <div class="topbar__actions">
          <div id="search-root" class="search-root"></div>
          <button type="button" class="icon-btn" id="undo-button" aria-label="Undo" title="Undo">${P(`undo`,18)}</button>
          <button type="button" class="icon-btn" id="redo-button" aria-label="Redo" title="Redo">${P(`redo`,18)}</button>
          <button type="button" class="btn btn--primary" id="add-card-button">${P(`plus`,17)}<span>Add card</span></button>
        </div>
      </header>
      <div class="filterbar" id="filterbar"></div>
      <section class="board" id="board" aria-label="Kanban board"></section>
    </main>
  </div>
  <div id="overlay-root"></div>
  <div id="toast-root" aria-live="polite"></div>
  <input type="file" id="import-file" accept="application/json,.json" hidden />
`;var J=document.getElementById(`board`),en=document.getElementById(`sidebar`),t=document.getElementById(`overlay-root`),tn=function(e,t){e.innerHTML=`
    <div class="search-box" role="search">
      <span class="search-box__icon" aria-hidden="true">${P(`search`,17)}</span>
      <input
        type="search"
        class="search-box__input"
        id="card-search"
        placeholder="Search cards…"
        aria-label="Search cards"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
      />
      <kbd class="search-box__kbd" aria-hidden="true">/</kbd>
      <button type="button" class="search-box__clear" aria-label="Clear search" hidden>${P(`x`,14)}</button>
    </div>
  `;let n=e.querySelector(`.search-box__input`),r=e.querySelector(`.search-box__clear`),i=e.querySelector(`.search-box__kbd`);if(!n||!r||!i)throw Error(`Search field failed to mount`);let a=()=>{let t=n.value.length>0;r.hidden=!t,i.hidden=t,e.classList.toggle(`has-value`,t)},o=()=>{a(),t.onInput(n.value)},s=()=>o(),c=()=>{n.value=``,o(),n.focus()},l=e=>{e.key===`Escape`&&(e.stopPropagation(),n.value.length>0?(e.preventDefault(),n.value=``,o()):n.blur())};return n.addEventListener(`input`,s),n.addEventListener(`keydown`,l),r.addEventListener(`click`,c),n.value=t.value,a(),{setValue(e){n.value!==e&&(n.value=e),a()},focus(){n.focus(),n.select()},destroy(){n.removeEventListener(`input`,s),n.removeEventListener(`keydown`,l),r.removeEventListener(`click`,c)}}}(document.getElementById(`search-root`),{value:q.getState().ui.search,onInput:e=>q.setUI({search:e})}),nn=function(e,t){e.innerHTML=`
    <div class="filterbar__labels" id="label-filter-list" role="group" aria-label="Filter by label"></div>
    <div class="filterbar__actions">
      <button type="button" class="filter-toggle" data-action="toggle-filters" aria-haspopup="dialog" aria-expanded="false" aria-controls="filter-popover">
        ${P(`sliders`,16)}
        <span>Filters</span>
        <span class="filter-toggle__badge" hidden>0</span>
      </button>
      <button type="button" class="filterbar__clear" data-action="clear-all" hidden>Clear all</button>
      <div class="filter-popover" id="filter-popover" role="dialog" aria-label="Filter cards" hidden></div>
    </div>
  `;let n=e.querySelector(`#label-filter-list`),r=e.querySelector(`.filter-toggle`),i=e.querySelector(`.filter-toggle__badge`),a=e.querySelector(`.filterbar__clear`),o=e.querySelector(`#filter-popover`);if(!n||!r||!i||!a||!o)throw Error(`Filter bar failed to mount`);let s=()=>{let e=t.getState(),{filters:s,search:c,filterOpen:l}=e.ui,u=new Set(s.labelIds);n.innerHTML=e.data.labels.length===0?`<span class="filterbar__hint">No labels on this board yet.</span>`:e.data.labels.map(e=>function(e,t){return`<button type="button" class="label-filter label-filter--${e.color}${t?` is-active`:``}" data-action="toggle-label-filter" data-label-id="${M(e.id)}" aria-pressed="${t}" title="${t?`Remove label filter: `:`Filter by label: `}${M(e.name)}"><span class="label-filter__dot" aria-hidden="true"></span><span>${M(e.name)}</span>${t?P(`check`,12,`label-filter__check`):``}</button>`}(e,u.has(e.id))).join(``);let d=U(s);i.textContent=String(d),i.hidden=d===0,r.classList.toggle(`is-active`,d>0||l),r.setAttribute(`aria-expanded`,String(l)),r.title=l?`Close filters`:`Filter by priority or due date`,a.hidden=!rt(s,c),o.hidden=!l,l&&(o.innerHTML=function(e){let{filters:t}=e.ui,n=U(t),r=nt(e),i=t.labelIds.map(t=>F(e.data.labels,t)).filter(e=>!!e),a=i.length>0?`<div class="filter-group">
          <div class="filter-group__title"><span>Labels</span><span class="filter-group__hint">any of</span></div>
          <div class="filter-popover__active-labels">
            ${i.map(e=>`<span class="label-pill label-pill--${e.color}">${M(e.name)}</span>`).join(``)}
          </div>
        </div>`:``,o=ue.map(e=>{let n=t.priorities.includes(e);return`<button type="button" class="filter-option${n?` is-active`:``}" data-action="toggle-priority" data-priority="${e}" aria-pressed="${n}">
      ${function(e){return`<span class="priority-dot priority-dot--${e}" aria-hidden="true"></span>`}(e)}<span>${M(I[e])}</span>
      <span class="filter-option__check" aria-hidden="true">${P(`check`,12)}</span>
    </button>`}).join(``),s=tt.map(e=>{let n=t.due===e.value;return`<button type="button" class="filter-option${n?` is-active`:``}" data-action="set-due" data-due="${e.value}" aria-pressed="${n}" title="${M(e.hint)}">
      <span>${M(e.label)}</span>
      <span class="filter-option__check" aria-hidden="true">${P(`check`,12)}</span>
    </button>`}).join(``),c=r===0?`No matches`:`Show ${r} ${r===1?`card`:`cards`}`;return`
    <div class="filter-popover__head">
      <div>
        <p class="eyebrow">Refine your view</p>
        <h3 class="filter-popover__title">Filter cards</h3>
      </div>
      <button type="button" class="icon-btn icon-btn--tiny" data-action="close-filters" aria-label="Close filters">${P(`x`,16)}</button>
    </div>
    ${a}
    <div class="filter-group">
      <div class="filter-group__title"><span>Priority</span><span class="filter-group__hint">any of</span></div>
      <div class="filter-options">${o}</div>
    </div>
    <div class="filter-group">
      <div class="filter-group__title"><span>Due date</span><span class="filter-group__hint">one</span></div>
      <div class="filter-options">${s}</div>
    </div>
    <div class="filter-popover__foot">
      <button type="button" class="btn btn--text btn--sm" data-action="reset-filters" ${n===0?`disabled`:``}>Reset filters</button>
      <button type="button" class="btn btn--primary btn--sm" data-action="close-filters">${M(c)}</button>
    </div>
  `}(e))},c=n=>{let i=N(n)?.closest(`[data-action]`);if(i&&e.contains(i))switch(i.dataset.action){case`toggle-filters`:t.setUI({filterOpen:!t.getState().ui.filterOpen});break;case`clear-all`:ct(t);break;case`reset-filters`:st(t);break;case`close-filters`:t.setUI({filterOpen:!1}),r.focus();break;case`toggle-label-filter`:{let e=i.dataset.labelId;e&&it(t,e);break}case`toggle-priority`:{let e=i.dataset.priority;e&&at(t,e);break}case`set-due`:{let e=i.dataset.due;e&&ot(t,e)}}},l=n=>{if(!t.getState().ui.filterOpen)return;let r=n.target;r instanceof Node&&e.contains(r)||t.setUI({filterOpen:!1})};return e.addEventListener(`click`,c),document.addEventListener(`pointerdown`,l),s(),{update:s,destroy(){e.removeEventListener(`click`,c),document.removeEventListener(`pointerdown`,l)}}}(document.getElementById(`filterbar`),q),X=function(e,t,n){let r=null,i=null,a=`create`,o=null,s=null,l=null,u=null,d=null,f=null,p=null,m=null,g=null,_=null,v=null,y=null,b=null,x=null,S=(e=!0)=>{r&&(r.remove(),r=null,s=null,o=null,document.body.classList.remove(`has-overlay`),e&&i?.isConnected&&i.focus(),i=null)},C=e=>{d&&f&&u&&(d.classList.toggle(`has-error`,e),f.hidden=!e,e?u.setAttribute(`aria-invalid`,`true`):u.removeAttribute(`aria-invalid`))},w=()=>{if(!s||(m&&(m.hidden=s.dueDate===null),!g))return;if(g.classList.remove(`is-overdue`,`is-today`),!s.dueDate){g.textContent=`Optional`;return}let e=c(s.dueDate);e.tone===`overdue`?(g.textContent=e.label,g.classList.add(`is-overdue`)):e.tone===`today`?(g.textContent=`Due today`,g.classList.add(`is-today`)):e.tone===`soon`&&(e.label===`Tomorrow`||e.label.length<=3)?g.textContent=`Due ${e.label.toLowerCase()}`:g.textContent=`Due ${e.label}`},T=()=>{if(!s||!v||!y||!b)return;let e=s.checklist.length,t=s.checklist.filter(e=>e.done).length;v.textContent=e===0?`No steps yet`:`${t} of ${e} done`,y.hidden=e===0,b.style.width=e===0?`0%`:`${Math.round(t/e*100)}%`},E=()=>{s&&_&&(s.checklist.length===0?_.innerHTML=`<p class="checklist__empty">Break this card into small, checkable steps.</p>`:_.innerHTML=s.checklist.map(e=>`<div class="check-row${e.done?` is-done`:``}" data-step-id="${M(e.id)}">
            <label class="check-row__label">
              <input type="checkbox" class="check-row__box" data-step-toggle="${M(e.id)}" ${e.done?`checked`:``} />
              <span class="check-row__text">${M(e.text)}</span>
            </label>
            <button type="button" class="check-row__remove" data-action="remove-step" data-step-id="${M(e.id)}" aria-label="Remove step: ${M(e.text)}" title="Remove step">${P(`x`,14)}</button>
          </div>`).join(``),T())},D=()=>{if(!s||!x)return;let e=x.value.trim();e?s.checklist.length>=60?(x.value=``,x.placeholder=`Checklist is full`):(s.checklist.push({id:h(`step`),text:e,done:!1}),x.value=``,E(),_?.lastElementChild?.scrollIntoView({block:`nearest`}),x.focus()):x.focus()},O=e=>{s&&(s.checklist=s.checklist.filter(t=>t.id!==e),E(),x?.focus())},k=()=>{if(!s||!u)return;let e=s.title.trim();if(!e){C(!0),u.focus();return}let r={title:e,description:s.description.trim(),priority:s.priority,dueDate:s.dueDate,assigneeId:s.assigneeId,labelIds:[...s.labelIds],checklist:s.checklist.map(e=>({...e,text:e.text.trim()})).filter(e=>e.text.length>0),columnId:s.columnId};if(a===`create`){let e=h(`card`);t.commit(`Create card`,t=>{let n=t.columns.find(e=>e.id===r.columnId)??t.columns[0];t.cards[e]={id:e,title:r.title,description:r.description,labelIds:r.labelIds.filter(e=>t.labels.some(t=>t.id===e)),priority:r.priority,dueDate:r.dueDate,assigneeId:r.assigneeId&&t.members.some(e=>e.id===r.assigneeId)?r.assigneeId:null,checklist:r.checklist.map(e=>({...e})),createdAt:new Date().toISOString()},n.cardIds.push(e)}),S(!1),n.onCommitted(`Card created`);return}let i=o;if(!i)return;let c=t.getState(),l=c.data.cards[i];if(!l){S(!0);return}let d=B(c,i),f=c.data.columns.find(e=>e.id===r.columnId)?.id??d??c.data.columns[0].id,p=f!==d;!(l.title!==r.title||l.description!==r.description||l.priority!==r.priority||l.dueDate!==r.dueDate||l.assigneeId!==r.assigneeId||l.labelIds.length!==r.labelIds.length||l.labelIds.some((e,t)=>e!==r.labelIds[t])||JSON.stringify(l.checklist)!==JSON.stringify(r.checklist))&&!p?S(!0):(t.commit(`Update card`,e=>{let t=e.cards[i];if(t&&(t.title=r.title,t.description=r.description,t.priority=r.priority,t.dueDate=r.dueDate,t.assigneeId=r.assigneeId&&e.members.some(e=>e.id===r.assigneeId)?r.assigneeId:null,t.labelIds=r.labelIds.filter(t=>e.labels.some(e=>e.id===t)),t.checklist=r.checklist.map(e=>({...e})),p)){for(let t of e.columns)t.cardIds=t.cardIds.filter(e=>e!==i);(e.columns.find(e=>e.id===f)??e.columns[0]).cardIds.push(i)}}),S(!1),n.onCommitted(`Card updated`))},A=e=>{let i=e.dataset.action;if(s){if(i===`close-editor`||i===`cancel`)S(!0);else if(i===`clear-due`)s.dueDate=null,p&&(p.value=``),w(),p?.focus();else if(i===`set-assignee`){let t=e.dataset.memberId||null;s.assigneeId=t,r?.querySelectorAll(`.member-option`).forEach(e=>{let n=(e.dataset.memberId||null)===t;e.classList.toggle(`is-active`,n),e.setAttribute(`aria-pressed`,String(n))})}else if(i===`toggle-label`){let t=e.dataset.labelId;if(!t)return;let n=s.labelIds.indexOf(t),r=n===-1;r?s.labelIds.push(t):s.labelIds.splice(n,1),e.classList.toggle(`is-active`,r),e.setAttribute(`aria-pressed`,String(r))}else if(i===`add-step`)D();else if(i===`remove-step`){let t=e.dataset.stepId;t&&O(t)}else if(i===`delete-card`){let e=o;if(!e)return;t.commit(`Delete card`,t=>{delete t.cards[e];for(let n of t.columns)n.cardIds=n.cardIds.filter(t=>t!==e)}),S(!1),n.onCommitted(`Card deleted`)}}},ee=e=>{let t=N(e)?.closest(`[data-action]`);t&&r?.contains(t)&&A(t)},te=e=>{e.target===r&&S(!0)},j=e=>{var t;if(!s)return;let n=e.target;if(!(n instanceof HTMLInputElement||n instanceof HTMLTextAreaElement||n instanceof HTMLSelectElement))return;let r=n.dataset.field;r&&(r===`title`&&n instanceof HTMLInputElement?(s.title=n.value,n.value.trim()&&C(!1)):r===`description`&&n instanceof HTMLTextAreaElement?s.description=n.value:r===`column`&&n instanceof HTMLSelectElement?s.columnId=n.value:r===`priority`&&n instanceof HTMLSelectElement?typeof(t=n.value)==`string`&&t in I&&(s.priority=n.value):r===`due`&&n instanceof HTMLInputElement&&(s.dueDate=n.value||null,w()))},ne=e=>{if(!s)return;let t=e.target;if(!(t instanceof HTMLInputElement)||!t.dataset.stepToggle)return;let n=s.checklist.find(e=>e.id===t.dataset.stepToggle);n&&(n.done=t.checked,t.closest(`.check-row`)?.classList.toggle(`is-done`,n.done),T())},re=e=>{if(!r)return;if(e.key===`Escape`){e.preventDefault(),e.stopPropagation(),S(!0);return}if((e.metaKey||e.ctrlKey)&&e.key===`Enter`){e.preventDefault(),k();return}let t=r.querySelector(`.editor-panel`);t&&function(e,t){if(e.key!==`Tab`)return;let n=function(e){return Array.from(e.querySelectorAll(`a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])`)).filter(e=>e.getClientRects().length>0&&e.getAttribute(`aria-hidden`)!==`true`)}(t);if(n.length===0){e.preventDefault(),t.focus();return}let r=n[0],i=n[n.length-1],a=document.activeElement;e.shiftKey&&(a===r||!t.contains(a))?(e.preventDefault(),i.focus()):e.shiftKey||a!==i&&t.contains(a)||(e.preventDefault(),r.focus())}(e,t)},ie=e=>{e.preventDefault(),k()};return{open:n=>{S(!1);let c=t.getState(),h=c.data;if(h.columns.length===0)return;let C,T=n.mode===`edit`;if(T){let e=n.cardId?h.cards[n.cardId]:void 0;if(!e)return;a=`edit`,o=e.id,C={title:e.title,description:e.description,labelIds:[...e.labelIds],priority:e.priority,dueDate:e.dueDate,assigneeId:e.assigneeId,checklist:e.checklist.map(e=>({...e})),columnId:B(c,e.id)??h.columns[0].id}}else a=`create`,o=null,C={title:``,description:``,labelIds:[],priority:`none`,dueDate:null,assigneeId:null,checklist:[],columnId:(n.columnId?h.columns.find(e=>e.id===n.columnId):void 0)?.id??h.columns[0].id};s=C,i=document.activeElement instanceof HTMLElement?document.activeElement:null;let O=h.columns.map(e=>`<option value="${M(e.id)}" ${e.id===C.columnId?`selected`:``}>${M(e.title)}</option>`).join(``),k=h.members.map(e=>{let t=C.assigneeId===e.id;return`<button type="button" class="member-option${t?` is-active`:``}" data-action="set-assignee" data-member-id="${M(e.id)}" aria-pressed="${t}">${z(e,`xs`)}<span>${M(e.name)}</span></button>`}).join(``),A=document.createElement(`div`);A.className=`editor-overlay`,A.innerHTML=`
      <aside class="editor-panel" role="dialog" aria-modal="true" aria-labelledby="editor-title" tabindex="-1">
        <header class="editor-head">
          <div>
            <p class="eyebrow">${T?`Edit card`:`New card`}</p>
            <h2 class="editor-title" id="editor-title">${T?`Card details`:`Add a card`}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-editor" aria-label="Close editor" title="Close (Esc)">${P(`x`,18)}</button>
        </header>
        <form class="editor-form" id="editor-form" novalidate>
          <div class="editor-body">
            <div class="field field--title">
              <label class="field-label" for="editor-title-input">Title <span class="field-required" aria-hidden="true">*</span></label>
              <input
                type="text"
                id="editor-title-input"
                class="input input--title"
                data-field="title"
                maxlength="160"
                placeholder="What needs to get done?"
                autocomplete="off"
                value="${M(C.title)}"
                aria-describedby="editor-title-error"
              />
              <p class="field-error" id="editor-title-error" hidden>Give this card a short, clear title.</p>
            </div>

            <div class="field">
              <label class="field-label" for="editor-description">Description</label>
              <textarea
                id="editor-description"
                class="input textarea"
                data-field="description"
                rows="3"
                maxlength="2000"
                placeholder="Add context, links or acceptance notes…"
              >${M(C.description)}</textarea>
            </div>

            <div class="field-grid">
              <div class="field">
                <label class="field-label" for="editor-column">Column</label>
                <div class="select-wrap">
                  <select id="editor-column" class="input select" data-field="column">${O}</select>
                  <span class="select-wrap__icon" aria-hidden="true">${P(`chevronDown`,15)}</span>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="editor-priority">Priority</label>
                <div class="select-wrap">
                  <select id="editor-priority" class="input select" data-field="priority">${function(e){return le.map(t=>`<option value="${t}" ${t===e?`selected`:``}>${M(I[t])}</option>`).join(``)}(C.priority)}</select>
                  <span class="select-wrap__icon" aria-hidden="true">${P(`chevronDown`,15)}</span>
                </div>
              </div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <label class="field-label" for="editor-due">Due date</label>
                <button type="button" class="link-btn" data-action="clear-due" ${C.dueDate===null?`hidden`:``}>Clear date</button>
              </div>
              <input
                type="date"
                id="editor-due"
                class="input input--date"
                data-field="due"
                value="${M(C.dueDate??``)}"
              />
              <p class="field-hint" id="editor-due-hint">Optional</p>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Assignee</span>
                <span class="field-hint">One person</span>
              </div>
              <div class="member-picker" role="group" aria-label="Assignee">
                <button type="button" class="member-option${C.assigneeId===null?` is-active`:``}" data-action="set-assignee" data-member-id="" aria-pressed="${C.assigneeId===null}"><span class="member-option__empty">${P(`user`,14)}</span><span>Unassigned</span></button>
                ${k}
              </div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Labels</span>
                <span class="field-hint">Pick any that apply</span>
              </div>
              <div class="label-picker" role="group" aria-label="Labels">${function(e,t){if(e.length===0)return`<p class="field-hint">No labels exist on this board yet.</p>`;let n=new Set(t);return e.map(e=>{let t=n.has(e.id);return`<button type="button" class="label-option label-option--${e.color}${t?` is-active`:``}" data-action="toggle-label" data-label-id="${M(e.id)}" aria-pressed="${t}">
        <span class="label-option__dot" aria-hidden="true"></span>
        <span class="label-option__name">${M(e.name)}</span>
        <span class="label-option__check" aria-hidden="true">${P(`check`,12)}</span>
      </button>`}).join(``)}(h.labels,C.labelIds)}</div>
            </div>

            <div class="field">
              <div class="field__label-row">
                <span class="field-label">Checklist</span>
                <span class="field-hint" id="editor-checklist-summary">No steps yet</span>
              </div>
              <div class="checklist-progress" id="editor-checklist-progress" hidden><span class="checklist-progress__bar"></span></div>
              <div class="checklist" id="editor-checklist"></div>
              <div class="check-add">
                <input
                  type="text"
                  id="editor-checklist-input"
                  class="input input--sm"
                  maxlength="140"
                  placeholder="Add a step and press Enter…"
                  aria-label="New checklist step"
                  autocomplete="off"
                />
                <button type="button" class="btn btn--soft btn--sm" data-action="add-step">Add</button>
              </div>
            </div>
          </div>

          <footer class="editor-foot">
            ${T?`<button type="button" class="btn btn--danger-ghost" data-action="delete-card">${P(`trash`,16)}<span>Delete</span></button>`:`<span class="editor-foot__note">Fields marked * are required</span>`}
            <div class="editor-foot__actions">
              <button type="button" class="btn btn--ghost" data-action="cancel">Cancel</button>
              <button type="submit" class="btn btn--primary" id="editor-save">${T?`Save changes`:`Create card`}</button>
            </div>
          </footer>
        </form>
      </aside>
    `,e.appendChild(A),r=A,document.body.classList.add(`has-overlay`),l=A.querySelector(`#editor-form`),u=A.querySelector(`#editor-title-input`),d=A.querySelector(`.field--title`),f=A.querySelector(`#editor-title-error`),p=A.querySelector(`#editor-due`),m=A.querySelector(`[data-action="clear-due"]`),g=A.querySelector(`#editor-due-hint`),_=A.querySelector(`#editor-checklist`),v=A.querySelector(`#editor-checklist-summary`),y=A.querySelector(`#editor-checklist-progress`),b=A.querySelector(`.checklist-progress__bar`),x=A.querySelector(`#editor-checklist-input`),A.addEventListener(`click`,ee),A.addEventListener(`pointerdown`,te),A.addEventListener(`input`,j),A.addEventListener(`change`,j),A.addEventListener(`keydown`,re),l?.addEventListener(`submit`,ie),_?.addEventListener(`change`,ne),x?.addEventListener(`keydown`,e=>{e.key===`Enter`&&!e.isComposing&&(e.preventDefault(),D())}),w(),E(),u?.focus({preventScroll:!0})},close:S,isOpen:()=>r!==null,destroy(){S(!1)}}}(t,q,{onCommitted:e=>K(e,{actionLabel:`Undo`,onAction:()=>q.undo()})}),rn=function(e,t,n){let r=null,i=null,a=null,o=(e=!1)=>{r&&(r.remove(),r=null,a=null,window.removeEventListener(`resize`,s),window.removeEventListener(`scroll`,s,!0),e&&i?.isConnected&&i.focus(),i=null)},s=()=>o(!1),c=e=>{if(!r)return;let t=e.target;t instanceof Node&&r.contains(t)||N(e)?.closest(`[data-action="card-menu"]`)||o(!1)},l=e=>{r&&e.key===`Escape`&&(e.preventDefault(),e.stopPropagation(),o(!0))},u=e=>{let t=N(e)?.closest(`[data-menu-action]`);if(!t||!r?.contains(t)||t.hasAttribute(`disabled`))return;let i=t.dataset.menuAction,s=t.dataset.columnId,c=a;c&&(o(!1),i===`edit`?n.onEdit(c):i===`move`&&s?n.onMove(c,s):i===`duplicate`?n.onDuplicate(c):i===`delete`&&n.onDelete(c))},d=e=>{if(!r)return;if(e.key===`Tab`){o(!1);return}if(![`ArrowDown`,`ArrowUp`,`Home`,`End`].includes(e.key))return;let t=Array.from(r.querySelectorAll(`.menu__item:not([disabled])`));if(t.length===0)return;e.preventDefault();let n=t.indexOf(document.activeElement),i=0;e.key===`ArrowDown`?i=(n+1)%t.length:e.key===`ArrowUp`?i=(n-1+t.length)%t.length:e.key===`End`&&(i=t.length-1),t[i].focus()};document.addEventListener(`pointerdown`,c,!0),document.addEventListener(`keydown`,l,!0);let f=e=>{if(!r)return;let t=r.getBoundingClientRect(),n=e.right-t.width;n=Math.max(8,Math.min(n,window.innerWidth-t.width-8));let i=e.bottom+6;i+t.height>window.innerHeight-8&&(i=Math.max(8,e.top-t.height-6)),r.style.left=`${Math.round(n)}px`,r.style.top=`${Math.round(i)}px`,r.style.visibility=`visible`};return{open:(n,c)=>{o(!1);let l=t(),p=l.data.cards[n];if(!p)return;let m=l.data.columns.find(e=>e.cardIds.includes(n)),h=l.data.columns.map(e=>{let t=e.id===m?.id;return`<button type="button" class="menu__item" role="menuitem" data-menu-action="move" data-column-id="${M(e.id)}" ${t?`disabled`:``}>
          ${P(lt[e.accent]??`layers`,16)}
          <span class="menu__item-label">${M(e.title)}</span>
          ${t?`<span class="menu__item-check">${P(`check`,14)}</span>`:``}
        </button>`}).join(``);r=document.createElement(`div`),r.className=`menu card-menu`,r.setAttribute(`role`,`menu`),r.setAttribute(`aria-label`,`Actions for ${p.title}`),r.style.visibility=`hidden`,r.innerHTML=`
      <div class="menu__caption">${M(p.title)}</div>
      <div class="menu__label">Move to</div>
      ${h}
      <div class="menu__divider" role="separator"></div>
      <button type="button" class="menu__item" role="menuitem" data-menu-action="edit">
        ${P(`edit`,16)}<span class="menu__item-label">Edit details</span>
      </button>
      <button type="button" class="menu__item" role="menuitem" data-menu-action="duplicate">
        ${P(`copy`,16)}<span class="menu__item-label">Duplicate card</span>
      </button>
      <div class="menu__divider" role="separator"></div>
      <button type="button" class="menu__item menu__item--danger" role="menuitem" data-menu-action="delete">
        ${P(`trash`,16)}<span class="menu__item-label">Delete card</span>
      </button>
    `,r.addEventListener(`click`,u),r.addEventListener(`keydown`,d),e.appendChild(r),a=n,i=c,window.addEventListener(`resize`,s),window.addEventListener(`scroll`,s,!0),f(c.getBoundingClientRect()),(r.querySelector(`.menu__item:not([disabled])`)??r.querySelector(`.menu__item`))?.focus()},close:o,isOpen:()=>r!==null,isOpenFor:e=>r!==null&&a===e,destroy(){o(!1),document.removeEventListener(`pointerdown`,c,!0),document.removeEventListener(`keydown`,l,!0)}}}(t,q.getState,{onEdit:e=>X.open({mode:`edit`,cardId:e}),onMove:(e,t)=>{q.commit(`Move card`,n=>{for(let t of n.columns){let n=t.cardIds.indexOf(e);n>=0&&t.cardIds.splice(n,1)}n.columns.find(e=>e.id===t)?.cardIds.push(e)}),K(`Card moved`,{actionLabel:`Undo`,onAction:()=>q.undo()})},onDuplicate:e=>{let t=q.getState().data.cards[e];t&&(q.commit(`Duplicate card`,n=>{let r=structuredClone(t);r.id=h(`card`),r.title=`${t.title} (copy)`,n.cards[r.id]=r;for(let t of n.columns)if(t.cardIds.includes(e)){t.cardIds.splice(t.cardIds.indexOf(e)+1,0,r.id);break}}),K(`Card duplicated`,{actionLabel:`Undo`,onAction:()=>q.undo()}))},onDelete:e=>{q.commit(`Delete card`,t=>{delete t.cards[e];for(let n of t.columns)n.cardIds=n.cardIds.filter(t=>t!==e)}),K(`Card deleted`,{actionLabel:`Undo`,onAction:()=>q.undo()})}});function Z(e){let t={mode:`create`,columnId:e};X.open(t)}function n(){let e=q.getState();document.documentElement.dataset.theme=e.theme,document.getElementById(`board-title`).textContent=e.data.title;let t=document.getElementById(`theme-button`);t.innerHTML=P(e.theme===`light`?`moon`:`sun`,18),t.title=e.theme===`light`?`Switch to dark theme`:`Switch to light theme`;let n=document.getElementById(`undo-button`),r=document.getElementById(`redo-button`);n.disabled=!q.nextUndoLabel(),r.disabled=!q.nextRedoLabel(),n.title=q.nextUndoLabel()?`Undo: ${q.nextUndoLabel()}`:`Nothing to undo`,r.title=q.nextRedoLabel()?`Redo: ${q.nextRedoLabel()}`:`Nothing to redo`,tn.setValue(e.ui.search),nn.update(),ut(J,e),document.querySelectorAll(`[data-view]`).forEach(t=>{t.classList.toggle(`is-active`,t.dataset.view===function(e){let{filters:t,search:n}=e.ui,r=n.trim()===``,i=t.labelIds.length===0,a=t.priorities.length===0;return r&&i&&a&&t.due===`any`?`all`:r&&i&&a&&t.due===`week`?`due`:r&&i&&t.due===`any`&&t.priorities.length===2&&t.priorities.includes(`urgent`)&&t.priorities.includes(`high`)?`high`:`custom`}(e))});let i=Object.keys(e.data.cards).length;document.getElementById(`board-summary`).innerHTML=`
    <div class="summary-row"><span>Cards</span><strong>${i}</strong></div>
    <div class="summary-row"><span>Columns</span><strong>${e.data.columns.length}</strong></div>`,en.classList.toggle(`is-open`,e.ui.sidebarOpen)}q.subscribe(n),J.addEventListener(`click`,e=>{let t=N(e);if((t?.closest(`[data-action]`))?.dataset.action===`clear-criteria`){q.setUI({search:``,filters:{labelIds:[],priorities:[],due:`any`},filterOpen:!1});return}let n=t?.closest(`[data-action="card-menu"]`);if(n?.dataset.cardId){rn.open(n.dataset.cardId,n);return}let r=t?.closest(`[data-action="add-card"]`);if(r){Z(r.dataset.columnId);return}let i=t?.closest(`[data-card-id]`);i?.dataset.cardId&&X.open({mode:`edit`,cardId:i.dataset.cardId})}),J.addEventListener(`dblclick`,e=>{let t=N(e)?.closest(`[data-card-id]`);t?.dataset.cardId&&X.open({mode:`edit`,cardId:t.dataset.cardId})}),J.addEventListener(`keydown`,e=>{let t=N(e)?.closest(`[data-card-id]`);t?.dataset.cardId&&e.key===`Enter`&&(e.preventDefault(),X.open({mode:`edit`,cardId:t.dataset.cardId}))});var Q=null;J.addEventListener(`dragstart`,e=>{let t=N(e)?.closest(`[data-card-id]`);t?.dataset.cardId&&(Q=t.dataset.cardId,t.classList.add(`is-dragging`),e instanceof DragEvent&&e.dataTransfer?.setData(`text/plain`,Q))}),J.addEventListener(`dragend`,e=>{N(e)?.closest(`[data-card-id]`)?.classList.remove(`is-dragging`),Q=null}),J.addEventListener(`dragover`,e=>{Q&&e.target.closest(`.column`)&&e.preventDefault()}),J.addEventListener(`drop`,e=>{e.preventDefault();let t=N(e)?.closest(`[data-column-id]`);if(!Q||!t?.dataset.columnId)return;let n=Q,r=t.dataset.columnId;q.commit(`Move card`,e=>{for(let t of e.columns){let e=t.cardIds.indexOf(n);e>=0&&t.cardIds.splice(e,1)}e.columns.find(e=>e.id===r)?.cardIds.push(n)}),Q=null,K(`Card moved`,{actionLabel:`Undo`,onAction:()=>q.undo()})}),document.getElementById(`add-card-button`).addEventListener(`click`,()=>Z(q.getState().data.columns[0]?.id)),document.getElementById(`undo-button`).addEventListener(`click`,()=>{let e=q.undo();e&&K(`Undid: ${e}`)}),document.getElementById(`redo-button`).addEventListener(`click`,()=>{let e=q.redo();e&&K(`Redid: ${e}`)}),document.getElementById(`theme-button`).addEventListener(`click`,()=>q.toggleTheme()),document.getElementById(`sidebar-toggle`).addEventListener(`click`,()=>q.setUI({sidebarOpen:!q.getState().ui.sidebarOpen})),document.querySelectorAll(`[data-view]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.view;(t===`all`||t===`due`||t===`high`)&&function(e,t){t===`all`?e.setUI({search:``,filters:V(),filterOpen:!1,sidebarOpen:!1}):t===`due`?e.setUI({search:``,filters:{labelIds:[],priorities:[],due:`week`},filterOpen:!1,sidebarOpen:!1}):e.setUI({search:``,filters:{labelIds:[],priorities:[`urgent`,`high`],due:`any`},filterOpen:!1,sidebarOpen:!1})}(q,t)})}),document.getElementById(`export-button`).addEventListener(`click`,()=>{K(`Exported ${ie(q.getState().data)}`)});var $=document.getElementById(`import-file`);document.getElementById(`import-button`).addEventListener(`click`,()=>$.click()),$.addEventListener(`change`,async()=>{let e=$.files?.[0];if(!e)return;let t=await ae(e);t.ok?(q.commit(`Import board`,()=>t.board),K(`Board imported`,{actionLabel:`Undo`,onAction:()=>q.undo()})):K(t.error,{kind:`error`}),$.value=``}),document.addEventListener(`keydown`,e=>{(function(e){if(!(e instanceof HTMLElement))return!1;if(e.isContentEditable)return!0;let t=e.tagName;return t===`INPUT`||t===`TEXTAREA`||t===`SELECT`})(e.target)||(e.key===`/`?(e.preventDefault(),tn.focus()):e.key===`n`||e.key===`N`?(e.preventDefault(),Z(q.getState().data.columns[0]?.id)):(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()===`z`?(e.preventDefault(),e.shiftKey?q.redo():q.undo()):(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()===`y`&&(e.preventDefault(),q.redo()))}),n();