(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const svg = $("terminalbench-plot");
  const wrap = document.querySelector(".terminal-bench-chart-wrap");
  const tooltip = $("terminalbench-tooltip");
  const ns = "http://www.w3.org/2000/svg";
  const scene = {width:6800,height:4800,left:350,right:6450,top:200,bottom:4450,minScore:0,maxScore:75,minCost:0.05,maxCost:20,minLog:Math.log10(0.05),maxLog:Math.log10(20)};
  const brands = [
    {pattern:/^Copilot\b/i,name:"GitHub",mark:"GH",color:"#24292f"},
    {pattern:/^GPT\b/i,name:"OpenAI",mark:"O",color:"#12806a"},
    {pattern:/^(Gemini|Gemma)\b/i,name:"Google",mark:"G",color:"#4285f4"},
    {pattern:/^DeepSeek\b/i,name:"DeepSeek",mark:"D",color:"#5478ed"},
    {pattern:/^MiMo\b/i,name:"Xiaomi",mark:"Mi",color:"#ff6900"},
    {pattern:/^Muse\b/i,name:"Meta",mark:"∞",color:"#1682f5"},
    {pattern:/^Grok\b/i,name:"xAI",mark:"X",color:"#687079"},
    {pattern:/^Hy[34]\b/i,name:"Tencent",mark:"T",color:"#2698d7"},
    {pattern:/^GLM\b/i,name:"Z.ai",mark:"Z",color:"#6264d9"},
    {pattern:/^Kimi\b/i,name:"Moonshot AI",mark:"K",color:"#697896"},
    {pattern:/^Qwen/i,name:"Alibaba",mark:"Q",color:"#ff6a00"},
    {pattern:/^Mistral\b/i,name:"Mistral AI",mark:"M",color:"#f47721"},
    {pattern:/^(NVIDIA|Nemotron)\b/i,name:"NVIDIA",mark:"N",color:"#76b900"},
    {pattern:/^Inkling/i,name:"Thinking Machines",mark:"TM",color:"#a85ed1"},
    {pattern:/^MiniMax\b/i,name:"MiniMax",mark:"MM",color:"#737a87"},
    {pattern:/^Beam\b/i,name:"Reflection AI",mark:"R",color:"#718087"},
    {pattern:/^(Claude|Opus|Sonnet|Fable|Haiku)\b/i,name:"Anthropic",mark:"A",color:"#d87954"}
  ];
  const getBrand = (model) => brands.find((b) => b.pattern.test(model)) || {name:"Other",mark:"?",color:"#718087"};
  const make = (tag,attrs={},text="") => {
    const el=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,String(value));
    if(text) el.textContent=text;
    return el;
  };
  const costText = (k) => Number.isFinite(k) ? "$"+k.toFixed(1)+"k" : "N/A";
  const tooltipCostText = (k) => Number.isFinite(k) ? (k===0 ? "$0.0k · plotted at $0.05k log floor" : costText(k)) : "N/A";
  let data=[],plotted=[],frontier=[],frontierIds=new Set(),selected=new Set(),placements=new Map(),view=null,dims={width:1,height:1};
  let pointers=new Map(),dragOrigin=null,pinchDistance=0,pointerMoved=false,tapItem=null,tableFrontier=false;
  const xPos = (k) => scene.left+(Math.log10(Math.max(k,scene.minCost))-scene.minLog)/(scene.maxLog-scene.minLog)*(scene.right-scene.left);
  const yPos = (score) => scene.bottom-(score-scene.minScore)/(scene.maxScore-scene.minScore)*(scene.bottom-scene.top);
  const onFrontier = (r) => frontierIds.has(r.id);
  function showItem(r) {
    const ci=Number.isFinite(r.ci95) ? " ± "+r.ci95.toFixed(1)+"%" : "";
    const cost=Number.isFinite(r.costK) ? tooltipCostText(r.costK)+" total cost" : "cost N/A";
    tooltip.textContent=r.model+" · "+r.agent+" · "+r.effort+" · rank "+r.rank+" · "+r.score.toFixed(1)+"%"+ci+" · "+cost+" · "+r.tokensB.toFixed(1)+"B tokens"+(onFrontier(r)?" · rounded-cost frontier":"");
  }
  function positionLabels(items) {
    const result=new Map(),occupied=[],height=68,gap=10;
    const ordered=[...items].sort((a,b)=>Number(onFrontier(b))-Number(onFrontier(a))||a.rank-b.rank);
    for(const item of ordered) {
      const px=xPos(item.costK),py=yPos(item.score),width=Math.max(260,104+item.model.length*16);
      const xs=[px+25,px-width-25,px+260,px-width-260,px+570,px-width-570];
      let chosen=null;
      for(const rawX of xs) {
        const xx=Math.max(scene.left+5,Math.min(scene.right-width-5,rawX));
        for(let row=0;row<70&&!chosen;row++) {
          const signs=row?[-1,1]:[1];
          for(const sign of signs) {
            const yy=Math.max(scene.top+5,Math.min(scene.bottom-height-5,py-height/2+sign*row*(height+gap)));
            const box={x:xx,y:yy,width,height};
            const overlap=occupied.some(o=>box.x<o.x+o.width+gap&&box.x+box.width+gap>o.x&&box.y<o.y+o.height+gap&&box.y+box.height+gap>o.y);
            if(!overlap){chosen=box;break;}
          }
        }
        if(chosen) break;
      }
      if(!chosen) chosen={x:Math.max(scene.left+5,Math.min(scene.right-width-5,px+25)),y:Math.max(scene.top+5,Math.min(scene.bottom-height-5,py-height/2)),width,height};
      occupied.push(chosen);result.set(item.id,chosen);
    }
    return result;
  }
  function drawScene() {
    svg.replaceChildren();
    svg.append(make("title",{},"Terminal-Bench 4.1 resolution rate against total cost on a logarithmic scale"));
    svg.append(make("rect",{x:0,y:0,width:scene.width,height:scene.height,fill:"#111a21"}));
    for(const tick of [0.05,0.1,0.2,0.5,1,2,5,10,20]) {
      const x=xPos(tick),label="$"+(tick<1?tick.toFixed(tick===0.05?2:1):tick)+"k";
      svg.append(make("line",{x1:x,y1:scene.top,x2:x,y2:scene.bottom,stroke:"#36434b","stroke-width":3}));
      svg.append(make("text",{x,y:scene.bottom+70,fill:"#becbcb","font-size":39,"text-anchor":"middle"},label));
    }
    for(let tick=0;tick<=70;tick+=10) {
      const y=yPos(tick);
      svg.append(make("line",{x1:scene.left,y1:y,x2:scene.right,y2:y,stroke:"#36434b","stroke-width":3}));
      svg.append(make("text",{x:scene.left-28,y:y+13,fill:"#becbcb","font-size":39,"text-anchor":"end"},tick+"%"));
    }
    svg.append(make("text",{x:(scene.left+scene.right)/2,y:scene.height-85,fill:"#d0d8d7","font-size":46,"text-anchor":"middle"},"Total cost across all trials (USD · thousands · log scale)"));
    svg.append(make("text",{x:100,y:(scene.top+scene.bottom)/2,fill:"#d0d8d7","font-size":46,"text-anchor":"middle",transform:"rotate(-90 100 "+((scene.top+scene.bottom)/2)+")"},"Resolution rate"));
    if(frontier.length>1) {
      const points=[...frontier].sort((a,b)=>a.costK-b.costK||a.score-b.score).map(r=>xPos(r.costK)+","+yPos(r.score)).join(" ");
      svg.append(make("polyline",{points,fill:"none",stroke:"#a9e45b","stroke-width":8,"stroke-linecap":"round","stroke-linejoin":"round"}));
    }
    for(const r of plotted) {
      const brand=getBrand(r.model),box=placements.get(r.id),px=xPos(r.costK),py=yPos(r.score);
      const muted=selected.size>0&&!selected.has(brand.name);
      const group=make("g",{class:"model-label terminal-bench-model","data-id":r.id,"data-developer":brand.name,tabindex:0,role:"button",opacity:muted ? .35 : 1,"aria-label":r.model+", "+r.agent+", rank "+r.rank+", "+r.score.toFixed(1)+" percent, "+costText(r.costK)+" total cost"});
      group.append(make("line",{x1:px,y1:py,x2:Math.max(box.x,Math.min(box.x+box.width,px)),y2:box.y+box.height/2,stroke:"#768990","stroke-width":3}));
      group.append(make("circle",{cx:px,cy:py,r:13,fill:brand.color,stroke:onFrontier(r)?"#b7e66b":"#edf3f0","stroke-width":5}));
      group.append(make("rect",{class:"label-bg",x:box.x,y:box.y,width:box.width,height:box.height,rx:11,fill:"#24333a",stroke:onFrontier(r)?"#a9e45b":"#4b5d63","stroke-width":onFrontier(r)?3:2}));
      group.append(make("circle",{cx:box.x+29,cy:box.y+34,r:20,fill:brand.color}));
      group.append(make("text",{x:box.x+29,y:box.y+41,fill:"#fff","font-size":brand.mark.length>1?17:25,"font-weight":800,"text-anchor":"middle"},brand.mark));
      group.append(make("text",{x:box.x+56,y:box.y+43,fill:"#f4f7f6","font-size":29,"font-weight":700},r.model));
      group.addEventListener("focus",()=>showItem(r));
      group.addEventListener("mouseenter",()=>showItem(r));
      group.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showItem(r);}});
      svg.append(group);
    }
  }
  function applyHighlights() {
    $("terminalbench-developer-chips").querySelectorAll("button").forEach((b)=>b.setAttribute("aria-pressed",String(b.dataset.developer?selected.has(b.dataset.developer):selected.size===0)));
    svg.querySelectorAll(".terminal-bench-model").forEach((g)=>g.setAttribute("opacity",String(selected.size&&!selected.has(g.dataset.developer) ? .35 : 1)));
    $("terminalbench-highlight-status").textContent=selected.size
      ? "Highlighting "+[...selected].join(", ")+" · "+plotted.filter(r=>selected.has(getBrand(r.model).name)).length+" models"
      : plotted.length+" models across "+new Set(plotted.map(r=>getBrand(r.model).name)).size+" developers · choose a developer to highlight";
  }
  function renderChips() {
    const counts=new Map();
    for(const r of plotted){const brand=getBrand(r.model);counts.set(brand.name,(counts.get(brand.name)||0)+1);}
    const holder=$("terminalbench-developer-chips");holder.replaceChildren();
    const all=document.createElement("button");all.type="button";all.className="developer-chip";all.textContent="All developers";all.setAttribute("aria-pressed","true");all.addEventListener("click",()=>{selected.clear();applyHighlights();});holder.append(all);
    for(const [name,count] of [...counts].sort((a,b)=>a[0].localeCompare(b[0]))) {
      const brand=brands.find(b=>b.name===name)||{mark:"?",color:"#718087"};
      const button=document.createElement("button"),mark=document.createElement("span"),label=document.createElement("span"),badge=document.createElement("span");
      button.type="button";button.className="developer-chip";button.dataset.developer=name;button.setAttribute("aria-pressed","false");button.setAttribute("aria-label","Highlight "+name+", "+count+" models");
      mark.className="developer-chip-mark";mark.style.setProperty("--chip-color",brand.color);mark.textContent=brand.mark;mark.setAttribute("aria-hidden","true");
      label.textContent=name;badge.className="developer-chip-count";badge.textContent=count;badge.setAttribute("aria-hidden","true");button.append(mark,label,badge);
      button.addEventListener("click",()=>{if(selected.has(name))selected.delete(name);else selected.add(name);applyHighlights();});holder.append(button);
    }
    applyHighlights();
  }
  function renderRows() {
    const query=$("terminalbench-search").value.trim().toLocaleLowerCase(),sort=$("terminalbench-sort").value;
    let rows=data.filter(r=>(!tableFrontier||onFrontier(r))&&(r.model.toLocaleLowerCase().includes(query)||r.agent.toLocaleLowerCase().includes(query)||r.effort.toLocaleLowerCase().includes(query)||getBrand(r.model).name.toLocaleLowerCase().includes(query)));
    if(sort==="score") rows.sort((a,b)=>b.score-a.score||a.rank-b.rank);
    else if(sort==="cost") rows.sort((a,b)=>(Number.isFinite(a.costK)?a.costK:Infinity)-(Number.isFinite(b.costK)?b.costK:Infinity)||b.score-a.score||a.rank-b.rank);
    else rows.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||b.score-a.score);
    const body=$("terminalbench-rows");body.replaceChildren();
    for(const r of rows) {
      const tr=document.createElement("tr"),rank=document.createElement("td"),name=document.createElement("td"),score=document.createElement("td"),cost=document.createElement("td"),tokens=document.createElement("td");
      rank.className="rank-cell";rank.textContent=r.rank??"—";
      name.className="model-cell";name.append(document.createTextNode(r.model+" "));
      if(onFrontier(r)){const badge=document.createElement("span");badge.className="frontier-pill";badge.textContent="FRONTIER*";name.append(badge);}
      const subtitle=document.createElement("span");subtitle.className="model-small";subtitle.textContent=r.sourceNote||getBrand(r.model).name+" · "+r.agent+" · "+r.effort;name.append(subtitle);
      score.className="number-cell";score.dataset.label="Resolution rate · 95% CI";score.textContent=r.score.toFixed(1)+"%"+(Number.isFinite(r.ci95)?" ± "+r.ci95.toFixed(1)+"%":"");
      cost.className="number-cell";cost.dataset.label="Total cost";cost.textContent=costText(r.costK);
      tokens.className="number-cell";tokens.dataset.label="Tokens";tokens.textContent=Number.isFinite(r.tokensB)?r.tokensB.toFixed(1)+"B":"N/A";
      tr.append(rank,name,score,cost,tokens);body.append(tr);
    }
    $("terminalbench-row-count").textContent=rows.length+" of "+data.length+" configurations";
    $("terminalbench-empty").style.display=rows.length?"none":"block";
  }
  function metrics(){const r=svg.getBoundingClientRect();return {width:Math.max(1,r.width),height:Math.max(1,r.height)};}
  function clamp(v) {
    const aspect=dims.width/dims.height,fitW=Math.max(scene.width,scene.height*aspect),w=Math.max(250,Math.min(fitW,v.w)),h=w/aspect;
    let cx=v.x+v.w/2,cy=v.y+v.h/2;
    cx=w>=scene.width?scene.width/2:Math.max(w/2,Math.min(scene.width-w/2,cx));
    cy=h>=scene.height?scene.height/2:Math.max(h/2,Math.min(scene.height-h/2,cy));
    return {x:cx-w/2,y:cy-h/2,w,h};
  }
  function display(){svg.setAttribute("viewBox",[view.x,view.y,view.w,view.h].join(" "));}
  function fit(){dims=metrics();const w=Math.max(scene.width,scene.height*dims.width/dims.height),h=w*dims.height/dims.width;view=clamp({x:(scene.width-w)/2,y:(scene.height-h)/2,w,h});display();}
  function initial(){dims=metrics();const mobile=dims.width<600,w=mobile?2600:3900,h=w*dims.height/dims.width;view=clamp({x:xPos(mobile?1.8:3.2)-w/2,y:yPos(48)-h/2,w,h});display();}
  function zoom(factor,px=dims.width/2,py=dims.height/2){if(!view)return;const ax=view.x+px/dims.width*view.w,ay=view.y+py/dims.height*view.h;view=clamp({x:ax+(view.x-ax)*factor,y:ay+(view.y-ay)*factor,w:view.w*factor,h:view.h*factor});display();}
  function pan(dx,dy,start){view=clamp({...start,x:start.x-dx/dims.width*start.w,y:start.y-dy/dims.height*start.h});display();}
  function itemAt(e){const n=e.target.closest?.("[data-id]");return n?data.find(r=>r.id===n.getAttribute("data-id")):null;}
  svg.addEventListener("pointerdown",e=>{if(!view)return;e.preventDefault();tapItem=itemAt(e);svg.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});pointerMoved=false;if(pointers.size===1)dragOrigin={x:e.clientX,y:e.clientY,view:{...view}};if(pointers.size===2){const p=[...pointers.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);dragOrigin=null;}});
  svg.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),rect=svg.getBoundingClientRect();if(pinchDistance&&d){zoom(pinchDistance/d,(p[0].x+p[1].x)/2-rect.left,(p[0].y+p[1].y)/2-rect.top);pointerMoved=true;}pinchDistance=d;}else if(dragOrigin){const dx=e.clientX-dragOrigin.x,dy=e.clientY-dragOrigin.y;if(Math.abs(dx)+Math.abs(dy)>3)pointerMoved=true;if(pointerMoved)pan(dx,dy,dragOrigin.view);}});
  function end(e){const pinching=pointers.size>1;pointers.delete(e.pointerId);if(pointers.size===1){const p=[...pointers.values()][0];dragOrigin={x:p.x,y:p.y,view:{...view}};pinchDistance=0;}else if(!pointers.size){if(!pointerMoved&&!pinching&&tapItem)showItem(tapItem);dragOrigin=null;pinchDistance=0;tapItem=null;}}
  svg.addEventListener("pointerup",end);svg.addEventListener("pointercancel",end);
  svg.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const rect=svg.getBoundingClientRect();zoom(e.deltaY<0?.84:1.19,e.clientX-rect.left,e.clientY-rect.top);},{passive:false});
  svg.addEventListener("dblclick",e=>{e.preventDefault();if(view)fit();});
  $("terminalbench-zoom-in").addEventListener("click",()=>zoom(.72));
  $("terminalbench-zoom-out").addEventListener("click",()=>zoom(1.38));
  $("terminalbench-zoom-reset").addEventListener("click",()=>{if(view)fit();});
  $("terminalbench-search").addEventListener("input",renderRows);
  $("terminalbench-sort").addEventListener("change",renderRows);
  $("terminalbench-frontier-toggle").addEventListener("click",e=>{tableFrontier=!tableFrontier;e.currentTarget.setAttribute("aria-pressed",String(tableFrontier));renderRows();});
  fetch("./terminalbench-data.json?v=20261215c").then(r=>{if(!r.ok)throw new Error("Terminal-Bench snapshot could not load.");return r.json();}).then(snapshot=>{
    data=snapshot.records;
    plotted=data.filter(r=>Number.isFinite(r.costK)&&Number.isFinite(r.score));
    frontier=plotted.filter(r=>!plotted.some(q=>q.id!==r.id&&q.costK<=r.costK&&q.score>=r.score&&(q.costK<r.costK||q.score>r.score))).sort((a,b)=>a.costK-b.costK||a.score-b.score);
    frontierIds=new Set(frontier.map(r=>r.id));
    placements=positionLabels(plotted);drawScene();renderChips();renderRows();initial();
    $("terminalbench-snapshot").textContent="Board: Terminal-Bench 4.1 · captured "+snapshot.capturedAt+" · "+plotted.length+" plotted · "+(data.length-plotted.length)+" without published cost · Pareto line calculated from rounded source costs";
    new ResizeObserver(()=>{if(!view)return;const old=dims;dims=metrics();if(old.width!==dims.width||old.height!==dims.height){const cx=view.x+view.w/2,cy=view.y+view.h/2,h=view.w*dims.height/dims.width;view=clamp({x:cx-view.w/2,y:cy-h/2,w:view.w,h});display();}}).observe(wrap);
  }).catch(e=>{$("terminalbench-snapshot").textContent=e.message;tooltip.textContent="Open the Terminal-Bench 4.1 source to see the official leaderboard.";});
})();