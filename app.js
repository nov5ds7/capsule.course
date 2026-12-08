const COLORS={Physics:"#2563eb",Chemistry:"#16a34a",Mathematics:"#d97706"};
const OPTIONS=["Weak","Avg","Strong","Confident"];
const SCALE=["#dc2626","#eab308","#84cc16","#16a34a"];
const answers={}; // "Subject|Chapter" -> option index 0..3
let current="Physics";
const DEFAULT=2; // "Strong" is suggested
const $=s=>document.querySelector(s);

function count(sub){return CHAPTERS[sub].filter(c=>answers[sub+"|"+c]!==undefined).length}
function renderTabs(){
  $("#tabs").innerHTML="";
  Object.keys(CHAPTERS).forEach(s=>{
    const b=document.createElement("button");
    b.className="tab"+(s===current?" active":"");
    if(s===current)b.style.background=COLORS[s];
    b.innerHTML=`${s}<small>${count(s)}/${CHAPTERS[s].length}</small>`;
    b.onclick=()=>{current=s;render()};
    $("#tabs").appendChild(b);
  });
}
function renderList(){
  const box=$("#list");box.innerHTML="";
  CHAPTERS[current].forEach(ch=>{
    const key=current+"|"+ch,row=document.createElement("div");row.className="chap";
    row.innerHTML=`<span class="n">${ch}</span>`;
    const sc=document.createElement("div");sc.className="scale";
    OPTIONS.forEach((o,i)=>{
      const b=document.createElement("button");b.textContent=o;
      if(answers[key]===i){b.className="on";b.style.background=SCALE[i]}
      else if(answers[key]===undefined&&i===DEFAULT){b.className="sugg"}
      b.onclick=()=>{answers[key]=i;render()};
      sc.appendChild(b);
    });
    row.appendChild(sc);box.appendChild(row);
  });
}
function render(){
  renderTabs();renderList();
  const total=Object.values(CHAPTERS).flat().length,done=Object.keys(answers).length;
  $("#progress").textContent=`${done} of ${total} chapters rated`;
}
function start(){
  const m=$("#introMsg");
  if(!["name","batch","campus","roll"].every(i=>$("#"+i).value.trim())){m.textContent="Please fill all four fields.";return}
  m.textContent="";
  const h=$("#hello");h.textContent="";
  const b=document.createElement("b");b.textContent=$("#name").value.trim();
  h.append("Dear ",b,",",document.createElement("br"),"take proper time and rate your preparedness(strength) in each chapter carefully.");
  $("#intro").hidden=true;$("#rate").hidden=false;$("#bar").hidden=false;scrollTo(0,0);render();
}
function keepDefault(){
  Object.entries(CHAPTERS).forEach(([sub,list])=>list.forEach(c=>{const k=sub+"|"+c;if(answers[k]===undefined)answers[k]=DEFAULT}));
  render();
}
function overall(sub){
  const c=[0,0,0,0];CHAPTERS[sub].forEach(ch=>c[answers[sub+"|"+ch]]++);
  let best=0;c.forEach((n,i)=>{if(n>c[best])best=i}); // ties -> lower option
  return best;
}
function pill(i){return `<span class="pill" style="background:${SCALE[i]}">${OPTIONS[i]}</span>`}
function showSummary(name){
  $("#thanksSub").textContent=`${name} · ${$("#batch").value.trim()} · ${$("#campus").value.trim()} · Roll No. ${$("#roll").value.trim()}`;
  $("#sumOverall").innerHTML=Object.keys(CHAPTERS).map(s=>`<div class="ov" style="border-top:4px solid ${COLORS[s]}"><small>${s}</small>${pill(overall(s))}</div>`).join("");
  $("#sumChapters").innerHTML=Object.keys(CHAPTERS).map(s=>`<div class="card"><h3 style="color:${COLORS[s]}">${s}</h3>`+
    CHAPTERS[s].map(c=>`<div class="sumrow"><span>${c}</span>${pill(answers[s+"|"+c])}</div>`).join("")+`</div>`).join("");
  $("#rate").hidden=true;$("#bar").hidden=true;$("#modal").hidden=true;$("#thanks").hidden=false;scrollTo(0,0);
}
function submit(){
  const msg=$("#msg"),total=Object.values(CHAPTERS).flat().length;
  if(Object.keys(answers).length<total){msg.className="err";msg.textContent="Some chapters are unrated. Rate them or press \"Keep the default…\".";return}
  msg.textContent="";$("#dlgMsg").textContent="";$("#modal").hidden=false;
}
async function submitNow(){
  const v=i=>$("#"+i).value.trim(),m=$("#dlgMsg");
  const name=v("name"),batch=v("batch"),campus=v("campus"),rollNo=v("roll");
  const entries=Object.entries(answers).map(([k,x])=>{const [subject,chapter]=k.split("|");return{subject,chapter,strength:OPTIONS[x]}});
  const url=(window.CAPSULE_CONFIG||{}).SHEET_URL,chapterOrder=Object.entries(CHAPTERS).flatMap(([subject,l])=>l.map(chapter=>({subject,chapter}))),payload={name,batch,campus,rollNo,entries,chapterOrder};
  if(!url){m.textContent="Sheet URL not set yet (config.js). Preview only.";console.log(payload);return}
  $("#nowBtn").disabled=true;$("#editBtn").disabled=true;$("#nowBtn").textContent="Submitting…";m.className="wait";m.innerHTML='<span class="spin"></span>Submitting your responses, please wait. Do not close or reload this page.';
  try{
    await fetch(url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain"},body:JSON.stringify(payload)});
    showSummary(name);
  }catch(e){m.className="err";m.textContent="Failed. Check connection and retry."}
  $("#nowBtn").disabled=false;$("#editBtn").disabled=false;$("#nowBtn").textContent="Submit Now";
}
// Warn before losing progress (until the final submission is done)
const inProgress=()=>!$("#rate").hidden&&$("#thanks").hidden;
window.__bu=e=>{if(inProgress()){e.preventDefault();e.returnValue=""}};window.addEventListener("beforeunload",window.__bu); // browser's own Reload/Cancel prompt (toolbar button, tab close)
document.addEventListener("keydown",e=>{
  const reload=e.key==="F5"||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="r");
  if(reload&&inProgress()){e.preventDefault();$("#reloadModal").hidden=false}
});
$("#reloadCancel").onclick=()=>{$("#reloadModal").hidden=true};
$("#reloadGo").onclick=()=>{window.removeEventListener("beforeunload",window.__bu);location.reload()};
$("#start").onclick=start;
$("#editBtn").onclick=()=>{$("#modal").hidden=true};
$("#nowBtn").onclick=submitNow;
$("#reset").onclick=()=>{["name","batch","campus","roll"].forEach(i=>$("#"+i).value="");$("#introMsg").textContent=""};
$("#keepDefault").onclick=keepDefault;
$("#submit").onclick=submit;
$("#legendTxt").textContent="Dashed green box = suggested (Strong). Tap any option to change it.";
render();
