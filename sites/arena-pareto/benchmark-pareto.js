(() => {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const brands = [
    {pattern:/^(GPT|gpt|o[34])\b/i,name:"OpenAI",mark:"O",color:"#12806a"},
    {pattern:/^(Gemini|Gemma)\b/i,name:"Google",mark:"G",color:"#4285f4"},
    {pattern:/^(Amazon|Ergo)\b/i,name:"Amazon",mark:"a",color:"#e99a19"},
    {pattern:/^Claude\b/i,name:"Anthropic",mark:"A",color:"#d87954"},
    {pattern:/^DeepSeek\b/i,name:"DeepSeek",mark:"D",color:"#5478ed"},
    {pattern:/^MiniMax\b/i,name:"MiniMax",mark:"MM",color:"#737a87"},
    {pattern:/^(Muse|Meta)\b/i,name:"Meta",mark:"∞",color:"#1682f5"},
    {pattern:/^Grok\b/i,name:"xAI",mark:"X",color:"#687079"},
    {pattern:/^GLM\b/i,name:"Z.ai",mark:"Z",color:"#6264d9"},
    {pattern:/^Kimi\b/i,name:"Moonshot AI",mark:"K",color:"#697896"},
    {pattern:/^Qwen/i,name:"Alibaba",mark:"Q",color:"#ff6a00"},
    {pattern:/^Mistral\b/i,name:"Mistral AI",mark:"M",color:"#f47721"},
    {pattern:/^(NVIDIA|Nemotron|Smaug)\b/i,name:"NVIDIA",mark:"N",color:"#76b900"},
    {pattern:/^Inkling/i,name:"Thinking Machines",mark:"TM",color:"#a85ed1"},
    {pattern:/^MiMo\b/i,name:"Xiaomi",mark:"Mi",color:"#ff6900"},
    {pattern:/^Step\b/i,name:"StepFun",mark:"S",color:"#18a57a"}
  ];
  const brandFor = (model) => brands.find((b) => b.pattern.test(model)) || {name:"Other",mark:"?",color:"#718087"};
  const make = (tag, attrs = {}, text = "") => {
    const el = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    if (text) el.textContent = text;
    return el;
  };
  function init(prefix, file, supplied) {
    const id = (suffix) => prefix + "-" + suffix;
    const $ = (suffix) => document.getElementById(id(suffix));
    const svg = $("plot"), wrap = $("chart-wrap"), tooltip = $("tooltip");
    const scene = {width:6800,height:4800,left:350,right:6450,top:200,bottom:4450,minScore:0,maxScore:100,minCost:0.01,maxCost:10,minLog:0,maxLog:1};
    let snapshot = null, data = [], plotted = [], frontier = [], frontierIds = new Set(), selected = new Set(), placements = new Map(), view = null, dims = {width:1,height:1};
    let pointers = new Map(), dragOrigin = null, pinchDistance = 0, pointerMoved = false, tapItem = null, tableFrontier = false;
    const costText = (value) => Number.isFinite(value) ? (snapshot.currency ?? "$") + (supplied ? String(value) : value.toFixed(snapshot?.costDigits ?? 2)) : "N/A";
    const scoreText = (value) => Number.isFinite(value) ? ((supplied ? String(value) : value.toFixed(snapshot?.scoreDigits ?? 1))) + (snapshot.suffix ?? "%") : "N/A";
    const tickText = (value) => supplied ? snapshot.currency + Number(value.toPrecision(4)) : "$" + (value < 0.1 ? value.toFixed(2) : value < 1 ? value.toFixed(1) : Number.isInteger(value) ? String(value) : value.toFixed(1));
    const xPos = (cost) => scene.left + (Math.log10(Math.max(cost,scene.minCost)) - scene.minLog) / (scene.maxLog - scene.minLog) * (scene.right - scene.left);
    const yPos = (score) => scene.bottom - (score - scene.minScore) / (scene.maxScore - scene.minScore) * (scene.bottom - scene.top);
    const onFrontier = (record) => frontierIds.has(record.id);
    function showItem(record) {
      const brand = brandFor(record.model);
      const details = [record.agent, record.release ? "v" + record.release : "", record.date || ""].filter(Boolean).join(" · ");
      tooltip.textContent = record.model + " · " + (details || brand.name) + " · " + scoreText(record.score) + " · " + costText(record.cost) + " " + snapshot.costUnit + (onFrontier(record) ? " · Pareto frontier" : "");
    }
    function positionLabels(items) {
      const result = new Map(), occupied = [], height = 68, gap = 10;
      const ordered = [...items].sort((a,b) => Number(onFrontier(b)) - Number(onFrontier(a)) || (Number.isFinite(a.rank)?a.rank:Infinity) - (Number.isFinite(b.rank)?b.rank:Infinity));
      for (const item of ordered) {
        const px = xPos(item.cost), py = yPos(item.score), width = Math.max(260,104 + item.model.length * 15);
        const xs = [px+25,px-width-25,px+260,px-width-260,px+570,px-width-570];
        let chosen = null;
        for (const rawX of xs) {
          const xx = Math.max(scene.left+5,Math.min(scene.right-width-5,rawX));
          for (let row=0; row<70 && !chosen; row++) {
            const signs = row ? [-1,1] : [1];
            for (const sign of signs) {
              const yy = Math.max(scene.top+5,Math.min(scene.bottom-height-5,py-height/2+sign*row*(height+gap)));
              const box = {x:xx,y:yy,width,height};
              const overlap = occupied.some(o => box.x<o.x+o.width+gap && box.x+box.width+gap>o.x && box.y<o.y+o.height+gap && box.y+box.height+gap>o.y);
              if (!overlap) { chosen=box; break; }
            }
          }
          if (chosen) break;
        }
        if (!chosen) chosen = {x:Math.max(scene.left+5,Math.min(scene.right-width-5,px+25)),y:Math.max(scene.top+5,Math.min(scene.bottom-height-5,py-height/2)),width,height};
        occupied.push(chosen); result.set(item.id,chosen);
      }
      return result;
    }
    function drawScene() {
      svg.replaceChildren();
      svg.append(make("title",{},snapshot.benchmark + ": " + snapshot.scoreAxisLabel + " against " + snapshot.costAxisLabel + " on a logarithmic horizontal scale"));
      svg.append(make("rect",{x:0,y:0,width:scene.width,height:scene.height,fill:"#111a21"}));
      for (const tick of snapshot.xTicks) {
        const x=xPos(tick), label=tickText(tick);
        svg.append(make("line",{x1:x,y1:scene.top,x2:x,y2:scene.bottom,stroke:"#36434b","stroke-width":3}));
        svg.append(make("text",{x,y:scene.bottom+70,fill:"#becbcb","font-size":39,"text-anchor":"middle"},label));
      }
      for (const tick of snapshot.yTicks) {
        const y=yPos(tick);
        svg.append(make("line",{x1:scene.left,y1:y,x2:scene.right,y2:y,stroke:"#36434b","stroke-width":3}));
        svg.append(make("text",{x:scene.left-28,y:y+13,fill:"#becbcb","font-size":39,"text-anchor":"end"},tick+(snapshot.suffix ?? "%")));
      }
      svg.append(make("text",{x:(scene.left+scene.right)/2,y:scene.height-85,fill:"#d0d8d7","font-size":46,"text-anchor":"middle"},snapshot.costAxisLabel+(supplied?" (log scale)":" (USD · log scale)")));
      svg.append(make("text",{x:100,y:(scene.top+scene.bottom)/2,fill:"#d0d8d7","font-size":46,"text-anchor":"middle",transform:"rotate(-90 100 "+((scene.top+scene.bottom)/2)+")"},snapshot.scoreAxisLabel));
      if (frontier.length>1) {
        const points=[...frontier].sort((a,b)=>a.cost-b.cost||a.score-b.score).map(r=>xPos(r.cost)+","+yPos(r.score)).join(" ");
        svg.append(make("polyline",{points,fill:"none",stroke:"#a9e45b","stroke-width":8,"stroke-linecap":"round","stroke-linejoin":"round"}));
      }
      for (const record of plotted) {
        const brand=brandFor(record.model), box=placements.get(record.id), px=xPos(record.cost), py=yPos(record.score);
        const muted=selected.size>0&&!selected.has(brand.name);
        const group=make("g",{class:"model-label "+prefix+"-model","data-id":record.id,"data-developer":brand.name,tabindex:0,role:"button",opacity:muted ? 0.35 : 1,"aria-label":record.model+", "+scoreText(record.score)+", "+costText(record.cost)+" "+snapshot.costUnit});
        group.append(make("line",{x1:px,y1:py,x2:Math.max(box.x,Math.min(box.x+box.width,px)),y2:box.y+box.height/2,stroke:"#768990","stroke-width":3}));
        group.append(make("circle",{cx:px,cy:py,r:13,fill:brand.color,stroke:onFrontier(record)?"#b7e66b":"#edf3f0","stroke-width":5}));
        group.append(make("rect",{class:"label-bg",x:box.x,y:box.y,width:box.width,height:box.height,rx:11,fill:"#24333a",stroke:onFrontier(record)?"#a9e45b":"#4b5d63","stroke-width":onFrontier(record)?3:2}));
        group.append(make("circle",{cx:box.x+29,cy:box.y+34,r:20,fill:brand.color}));
        group.append(make("text",{x:box.x+29,y:box.y+41,fill:"#fff","font-size":brand.mark.length>1?17:25,"font-weight":800,"text-anchor":"middle"},brand.mark));
        group.append(make("text",{x:box.x+56,y:box.y+43,fill:"#f4f7f6","font-size":29,"font-weight":700},record.model));
        group.addEventListener("focus",()=>showItem(record));
        group.addEventListener("mouseenter",()=>showItem(record));
        group.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();showItem(record);}});
        svg.append(group);
      }
    }
    function applyHighlights() {
      $("developer-chips").querySelectorAll("button").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.developer?selected.has(button.dataset.developer):selected.size===0)));
      svg.querySelectorAll("."+prefix+"-model").forEach(group=>group.setAttribute("opacity",String(selected.size&&!selected.has(group.dataset.developer) ? 0.35 : 1)));
      $("highlight-status").textContent=selected.size
        ? "Highlighting "+[...selected].join(", ")+" · "+plotted.filter(r=>selected.has(brandFor(r.model).name)).length+" models"
        : plotted.length+" models across "+new Set(plotted.map(r=>brandFor(r.model).name)).size+" developers · choose a developer to highlight";
    }
    function renderChips() {
      const counts=new Map();
      for(const record of plotted){const brand=brandFor(record.model);counts.set(brand.name,(counts.get(brand.name)||0)+1);}
      const holder=$("developer-chips");holder.replaceChildren();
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
      const query=$("search").value.trim().toLocaleLowerCase(),sort=$("sort").value;
      let rows=data.filter(record=>(!tableFrontier||onFrontier(record))&&(record.model.toLocaleLowerCase().includes(query)||(record.agent||"").toLocaleLowerCase().includes(query)||(record.release||"").toLocaleLowerCase().includes(query)||brandFor(record.model).name.toLocaleLowerCase().includes(query)));
      const rankOrder=(a,b)=>(Number.isFinite(a.rank)?a.rank:Infinity)-(Number.isFinite(b.rank)?b.rank:Infinity);
      if(sort==="score") rows.sort((a,b)=>(snapshot.lower ? a.score-b.score : b.score-a.score)||rankOrder(a,b));
      else if(sort==="cost") rows.sort((a,b)=>a.cost-b.cost||(snapshot.lower ? a.score-b.score : b.score-a.score)||rankOrder(a,b));
      else rows.sort((a,b)=>rankOrder(a,b)||(snapshot.lower ? a.score-b.score : b.score-a.score));
      const body=$("rows");body.replaceChildren();
      for(const record of rows) {
        const tr=document.createElement("tr"),rank=document.createElement("td"),name=document.createElement("td"),score=document.createElement("td"),cost=document.createElement("td");
        rank.className="rank-cell";rank.textContent=Number.isFinite(record.rank)?record.rank:"—";
        name.className="model-cell";name.append(document.createTextNode(record.model+" "));
        if(onFrontier(record)){const badge=document.createElement("span");badge.className="frontier-pill";badge.textContent="FRONTIER*";name.append(badge);}
        const subtitle=document.createElement("span");subtitle.className="model-small";subtitle.textContent=brandFor(record.model).name+(record.agent?" · "+record.agent:"")+(record.release?" · "+record.release:"");name.append(subtitle);
        score.className="number-cell";score.dataset.label=snapshot.scoreAxisLabel;score.textContent=scoreText(record.score);
        cost.className="number-cell";cost.dataset.label=snapshot.costLabel;cost.textContent=costText(record.cost);
        tr.append(rank,name,score,cost);body.append(tr);
      }
      $("row-count").textContent=rows.length+" of "+data.length+" entries";
      $("empty").style.display=rows.length?"none":"block";
    }
    function metrics(){const rect=svg.getBoundingClientRect();return {width:Math.max(1,rect.width),height:Math.max(1,rect.height)};}
    function clamp(value) {
      const aspect=dims.width/dims.height,fitW=Math.max(scene.width,scene.height*aspect),w=Math.max(250,Math.min(fitW,value.w)),h=w/aspect;
      let cx=value.x+value.w/2,cy=value.y+value.h/2;
      cx=w>=scene.width?scene.width/2:Math.max(w/2,Math.min(scene.width-w/2,cx));
      cy=h>=scene.height?scene.height/2:Math.max(h/2,Math.min(scene.height-h/2,cy));
      return {x:cx-w/2,y:cy-h/2,w,h};
    }
    function display(){svg.setAttribute("viewBox",[view.x,view.y,view.w,view.h].join(" "));}
    function fit(){dims=metrics();const w=Math.max(scene.width,scene.height*dims.width/dims.height),h=w*dims.height/dims.width;view=clamp({x:(scene.width-w)/2,y:(scene.height-h)/2,w,h});display();}
    function initial(){dims=metrics();const mobile=dims.width<600,w=mobile?2600:3900,h=w*dims.height/dims.width,cost=snapshot.initialCost||Math.sqrt(scene.minCost*scene.maxCost),score=snapshot.initialScore||60;view=clamp({x:xPos(cost)-w/2,y:yPos(score)-h/2,w,h});display();}
    function zoom(factor,px=dims.width/2,py=dims.height/2){if(!view)return;const ax=view.x+px/dims.width*view.w,ay=view.y+py/dims.height*view.h;view=clamp({x:ax+(view.x-ax)*factor,y:ay+(view.y-ay)*factor,w:view.w*factor,h:view.h*factor});display();}
    function pan(dx,dy,start){view=clamp({...start,x:start.x-dx/dims.width*start.w,y:start.y-dy/dims.height*start.h});display();}
    function itemAt(event){const node=event.target.closest?.("[data-id]");return node?data.find(record=>record.id===node.getAttribute("data-id")):null;}
    svg.addEventListener("pointerdown",event=>{if(!view)return;event.preventDefault();tapItem=itemAt(event);svg.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});pointerMoved=false;if(pointers.size===1)dragOrigin={x:event.clientX,y:event.clientY,view:{...view}};if(pointers.size===2){const points=[...pointers.values()];pinchDistance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);dragOrigin=null;}});
    svg.addEventListener("pointermove",event=>{if(!pointers.has(event.pointerId))return;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});if(pointers.size>=2){const points=[...pointers.values()],distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y),rect=svg.getBoundingClientRect();if(pinchDistance&&distance){zoom(pinchDistance/distance,(points[0].x+points[1].x)/2-rect.left,(points[0].y+points[1].y)/2-rect.top);pointerMoved=true;}pinchDistance=distance;}else if(dragOrigin){const dx=event.clientX-dragOrigin.x,dy=event.clientY-dragOrigin.y;if(Math.abs(dx)+Math.abs(dy)>3)pointerMoved=true;if(pointerMoved)pan(dx,dy,dragOrigin.view);}});
    function end(event){const pinching=pointers.size>1;pointers.delete(event.pointerId);if(pointers.size===1){const point=[...pointers.values()][0];dragOrigin={x:point.x,y:point.y,view:{...view}};pinchDistance=0;}else if(!pointers.size){if(!pointerMoved&&!pinching&&tapItem)showItem(tapItem);dragOrigin=null;pinchDistance=0;tapItem=null;}}
    svg.addEventListener("pointerup",end);svg.addEventListener("pointercancel",end);
    svg.addEventListener("wheel",event=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();const rect=svg.getBoundingClientRect();zoom(event.deltaY<0 ? 0.84 : 1.19,event.clientX-rect.left,event.clientY-rect.top);},{passive:false});
    svg.addEventListener("dblclick",event=>{event.preventDefault();if(view)fit();});
    $("zoom-in").addEventListener("click",()=>zoom(0.72));
    $("zoom-out").addEventListener("click",()=>zoom(1.38));
    $("zoom-reset").addEventListener("click",()=>{if(view)fit();});
    $("search").addEventListener("input",renderRows);
    $("sort").addEventListener("change",renderRows);
    $("frontier-toggle").addEventListener("click",event=>{tableFrontier=!tableFrontier;event.currentTarget.setAttribute("aria-pressed",String(tableFrontier));renderRows();});
    (supplied ? Promise.resolve(supplied) : fetch("./"+file+(file==="livebench-data.json"?"?v=20261217a":"?v=20261202a")).then(response=>{if(!response.ok)throw new Error(prefix+" snapshot could not load.");return response.json();})).then(result=>{
      snapshot=result;
      if(supplied) Object.assign(scene,{minScore:snapshot.minScore,maxScore:snapshot.maxScore});
      scene.minCost=snapshot.minCost;scene.maxCost=snapshot.maxCost;scene.minLog=Math.log10(scene.minCost);scene.maxLog=Math.log10(scene.maxCost);
      data=snapshot.records;
      plotted=data.filter(record=>Number.isFinite(record.cost)&&record.cost>0&&Number.isFinite(record.score));
      frontier=plotted.filter(record=>!plotted.some(other=>other.id!==record.id&&other.cost<=record.cost&&(snapshot.lower ? other.score<=record.score : other.score>=record.score)&&(other.cost<record.cost||other.score!==record.score))).sort((a,b)=>a.cost-b.cost||a.score-b.score);
      frontierIds=new Set(frontier.map(record=>record.id));
      placements=positionLabels(plotted);drawScene();renderChips();renderRows();supplied ? fit() : initial();
      $("snapshot").textContent=snapshot.status;
      new ResizeObserver(()=>{if(!view)return;const old=dims;dims=metrics();if(old.width!==dims.width||old.height!==dims.height){const cx=view.x+view.w/2,cy=view.y+view.h/2,h=view.w*dims.height/dims.width;view=clamp({x:cx-view.w/2,y:cy-h/2,w:view.w,h});display();}}).observe(wrap);
    }).catch(error=>{$("snapshot").textContent="Snapshot could not load. Open the official source to check the leaderboard.";tooltip.textContent=error.message;});
  }
  window.renderBenchmark = (prefix, snapshot) => init(prefix,null,snapshot);
  init("livebench","livebench-data.json");
})();

