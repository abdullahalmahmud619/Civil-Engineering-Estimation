/* BuildBetter – all modules. Data is saved in the browser (localStorage). */
const $=(s,r=document)=>r.querySelector(s),sum=(a,k)=>a.reduce((x,y)=>x+(+y[k]||0),0);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&','<':'<','>':'>','"':'"'}[c]));
const today=()=>new Date().toISOString().slice(0,10),nid=a=>Math.max(0,...a.map(x=>x.id))+1;
const MON=[...Array(6)].map((_,i)=>new Date(new Date().getFullYear(),new Date().getMonth()-5+i,1).toLocaleString('en',{month:'short'}));
const MODS=[['dash','Dashboard','▦'],['proj','Projects','🏗'],['mat','Material Management','🧱'],['cost','Cost Estimation','🧮'],['rep','Reporting & Analysis','📈'],['doc','Document Management','📁'],['col','Collaboration','👥'],['set','Settings','⚙'],['help','Help & Support','❓']];
const ROLES=['Administrator','Project Manager','Field Worker'];
const can=m=>user&&(user.role!='Field Worker'||!['cost','rep'].includes(m));

/* Currency catalog & default conversion rates relative to USD ($ = 1) */
const CURRENCIES=[
  {sym:'৳',code:'BDT',label:'Bangladeshi Taka (৳)',rate:120},
  {sym:'$',code:'USD',label:'US Dollar ($)',rate:1},
  {sym:'€',code:'EUR',label:'Euro (€)',rate:0.92},
  {sym:'£',code:'GBP',label:'British Pound (£)',rate:0.79},
  {sym:'₹',code:'INR',label:'Indian Rupee (₹)',rate:84},
  {sym:'¥',code:'JPY',label:'Japanese Yen (¥)',rate:154},
  {sym:'AED ',code:'AED',label:'UAE Dirham (AED)',rate:3.67}
];
const curInfo=s=>CURRENCIES.find(c=>c.sym==s.cur)||CURRENCIES[0];

/* ---------- material catalog (category: [unit, items]) ---------- */
const CATS={'Cement & Binder':['bag','Ordinary Portland Cement (OPC)|Portland Pozzolana Cement (PPC)|Portland Slag Cement (PSC)|Rapid Hardening Cement|Sulphate Resisting Cement|White Cement|Quick Lime|Hydrated Lime|Gypsum|Plaster of Paris'],
'Aggregate':['tonne','River Sand|Pit Sand|Manufactured Sand (M-Sand)|Stone Chips|Brick Chips|Gravel|Crushed Stone|Boulder|Stone Dust'],
'Brick & Block':['piece','First Class Brick|Second Class Brick|Fly Ash Brick|AAC Block|CLC Block|Hollow Concrete Block|Paver Block|Fire Brick|Glass Block'],
'Stone (Pathor)':['sq.m','Granite|Marble|Sandstone|Limestone|Slate|Basalt|Quartzite|Kota Stone'],
'Steel & Metal':['kg','TMT Bar|Mild Steel Bar|Deformed Bar|Structural Steel|I-Beam|Wire Mesh|Binding Wire|GI Sheet|CI Sheet|Stainless Steel|Aluminium|Copper'],
'Concrete Product':['m³','Plain Cement Concrete (PCC)|Reinforced Cement Concrete (RCC)|Precast Concrete|Ready-Mix Concrete|Self-Compacting Concrete|Shotcrete|Concrete Pipe|Kerb Stone|Lintel'],
'Admixture':['litre','Plasticizer|Superplasticizer|Retarder|Accelerator|Air-Entraining Agent|Waterproofing Compound|Curing Compound'],
'Wood & Timber':['piece','Teak|Sal|Garjan|Mahogany|Bamboo|Plywood|Block Board|MDF|Laminate'],
'Glass':['sq.m','Float Glass|Tempered Glass|Laminated Glass|Frosted Glass|Tinted Glass|Double Glazed Glass|Mirror|Glass Wool'],
'Roofing':['sq.m','RCC Slab|CI Sheet (Roofing)|Fibre Cement Sheet|Clay Roof Tile|Concrete Roof Tile|Metal Roof Sheet|Polycarbonate Sheet|Colour Coated Sheet'],
'Flooring':['sq.m','Ceramic Tile|Porcelain Tile|Vitrified Tile|Mosaic|Terrazzo|Marble Flooring|Wooden Flooring|Vinyl Flooring|Epoxy Flooring'],
'Wall Finish & Paint':['sq.m','Cement Plaster|Gypsum Plaster|Wall Putty|Primer|Emulsion Paint|Enamel Paint|Weather Coat|Wall Tile|Gypsum Board|False Ceiling'],
'Waterproofing & Insulation':['sq.m','Bituminous Membrane|APP Membrane|Liquid Membrane|Cementitious Coating|Damp Proof Course (DPC)|XPS Board|EPS Board|Rock Wool|Acoustic Panel'],
'Door & Window':['piece','Wooden Door|Flush Door|PVC Door|uPVC Window|Aluminium Window|Steel Door|Fire Door|Sliding Door|Glass Door'],
'Plumbing':['piece','PVC Pipe|CPVC Pipe|HDPE Pipe|PPR Pipe|GI Pipe|Elbow|Tee|Gate Valve|Ball Valve|Water Tank|Pump|Septic Tank'],
'Sanitary Ware':['piece','Commode (WC)|Wash Basin|Urinal|Kitchen Sink|Bidet|Shower|Cistern'],
'Electrical':['piece','Copper Cable|Aluminium Cable|Conduit Pipe|Switch|Socket|MCB|Distribution Board|LED Light|Fan|Transformer|Generator|Energy Meter'],
'Hardware':['kg','Nail|Screw|Bolt|Nut|Washer|Anchor Bolt|Hinge|Lock|Bracket'],
'Adhesive & Sealant':['kg','Tile Adhesive|Epoxy|Silicone Sealant|PU Sealant|Wood Glue|Tile Grout'],
'Road & Pavement':['tonne','Bitumen|Asphalt|Tack Coat|Geotextile|Geogrid|Road Marking Paint|Guard Rail'],
'Earthwork (Mati)':['m³','Clay|Silt|Filling Sand|Murram|Soil Stabilizer|Bentonite|Gabion'],
'Scaffolding & Formwork':['piece','Bamboo Scaffolding|Steel Scaffolding|Plywood Shuttering|Steel Shuttering|Props|Jacks|Form Ties'],
'Modern Material':['sq.m','FRP|Carbon Fibre|Geopolymer Concrete|ICF Block|SIP Panel|Hempcrete|Cross-Laminated Timber|Aerogel|Solar Panel']};
const PR={'Ordinary Portland Cement (OPC)':7,'River Sand':18,'Stone Chips':28,'Plasticizer':2.5,'TMT Bar':.75};
function seedMat(){let id=1,a=[];for(const c in CATS){const[u,l]=CATS[c];l.split('|').forEach(n=>a.push({id:id++,cat:c,name:n,unit:PR[n]&&['River Sand','Stone Chips'].includes(n)?'tonne':u,price:PR[n]||0,qty:0,stock:PR[n]?(n.startsWith('Ordinary')?40:500):0,min:PR[n]?(n.startsWith('Ordinary')?100:50):0}))}return a}

/* ---------- seed data ---------- */
const T=(s,ph)=>{const d=n=>{const x=new Date(s);x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};return[['Site Preparation',0,30],['Foundation',30,90],['Structure',90,200],['Finishing',200,280]].map(([n,a,b],i)=>({n,s:d(a),e:d(b),done:i<ph,dep:i?['Site Preparation','Foundation','Structure'][i-1]:''}))};
const pj=(id,name,client,pm,type,phase,status,est,act,rev,start,end,ph,team)=>({id,name,client,pm,type,phase,status,est,act,rev,start,end,tasks:T(start,ph),progress:Math.round(ph/4*100),team:team.map(n=>({n,role:'Engineer',util:70}))});
const DEF=()=>({set:{cur:'৳',rate:120,tax:5,unit:'Metric',thr:10,push:1,mail:0,app:1,erp:'',bk:'Weekly',lastbk:'',theme:'dark'},
users:[{name:'Civil Engineering',role:'Administrator'}],
projects:[pj(1,'Skyline Tower','Apex Developments','Sophia Turner','Commercial','Planning','Active',250065,162000,310000,'2026-01-10','2026-10-17',2,['Aisha K','Sam L','Chen W']),
pj(2,'Green Valley Villas','Green Homes','John Carter','Residential','Complete','Completed',180075,176000,215000,'2025-03-01','2025-12-06',4,['Raj P','Mia T']),
pj(3,'Metro Station','City Transit','Alex Smith','Infrastructure','Working','Pending',480050,120000,560000,'2026-05-15','2027-02-20',1,['Tom R','Nia B','Omar H','Lee S']),
pj(4,'Ocean Drive','Blue Coast','Emma Stone','Residential','Design','Active',310000,352000,380000,'2026-02-20','2026-11-27',2,['Pat K','Zed M']),
pj(5,'Central Mall','Metro Retail','Michael Lee','Commercial','Working','Review',420000,150000,500000,'2026-04-01','2027-01-06',1,['Ivy O','Dan F','Joy C'])],
mat:seedMat(),exp:[],rq:[],trials:[],docs:[],tix:[],perf:[42000,78000,35000,95000,60000,85000],
ch:['General','Structural','Electrical','Site Management','Planning'],
msgs:[{ch:'General',u:'Sophia Turner',t:'Welcome to BuildBetter! Share site updates here.',d:new Date().toLocaleString()}],
log:[{m:'Skyline Tower: foundation milestone completed',t:new Date().toLocaleString()}]});
const KEY='bb_v1';
let S=(()=>{try{const d=JSON.parse(localStorage.getItem(KEY))||DEF();d.set=Object.assign({cur:'৳',rate:120,tax:5,unit:'Metric',thr:10,push:1,mail:0,app:1,erp:'',bk:'Weekly',lastbk:'',theme:'dark'},d.set||{});return d}catch(e){return DEF()}})(),
user=JSON.parse(localStorage.getItem('bb_user')||'null'),cur='dash',PT='ov',CH='General',DF='All',LAST=null,mq='',mc='';
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const fmt=n=>S.set.cur+(+n||0).toLocaleString(undefined,{maximumFractionDigits:2});
const log=m=>{S.log.unshift({m,t:new Date().toLocaleString()});S.log=S.log.slice(0,40)};
const toast=m=>{const t=$('#toast');t.textContent=m;t.className='on';setTimeout(()=>t.className='',2200)};
const P=id=>S.projects.find(p=>p.id==id);
const tag=s=>`<span class="tag ${{Active:'ok',Completed:'bl',Pending:'wr',Review:'er'}[s]||''}">${esc(s)}</span>`;
const tbl=(h,r)=>`<div class="tw"><table class="tbl"><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.join('')||`<tr><td colspan="${h.length}" class="mt">Nothing here yet.</td></tr>`}</table></div>`;
const dl=(n,t,ty='text/csv')=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:ty}));a.download=n;a.click()};
const csv=r=>r.map(x=>x.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
const COL=['#f59e0b','#4f7cff','#22c07a','#8b5cf6','#ef5350'],ini=n=>n.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
const avs=t=>t.slice(0,3).map((m,i)=>`<span class="av2" style="background:${COL[i]}">${ini(m.n)}</span>`).join('')+(t.length>3?`<span class="mt">   +${t.length-3}</span>`:'');

/* ---------- modal helpers ---------- */
const M=(h,w)=>{$('#modal').innerHTML=`<div class="box ${w?'w':''}">${h}</div>`;$('#modal').className='on'};
const closeM=()=>{$('#modal').className=''};
function ask(t,f,cb,nocancel){M(`<h3>${t}</h3>${f.map(([k,l,ty,v])=>`<label>${l}${Array.isArray(ty)?`<select id="f_${k}">${ty.map(o=>`<option ${o==v?'selected':''}>${esc(o)}</option>`).join('')}</select>`:`<input id="f_${k}" type="${ty}" value="${esc(v)}">`}</label>`).join('')}<div class="row"><button class="btn" id="ok">Save</button>${nocancel?'':'<button class="btn g" onclick="closeM()">Cancel</button>'}</div>`);
 $('#ok').onclick=()=>{const o={};f.forEach(([k,,ty])=>{const v=$('#f_'+k).value;o[k]=ty=='number'?+v:v});closeM();cb(o)}}

/* ---------- alerts ---------- */
function alerts(){const a=[];S.projects.forEach(p=>{if(p.act>p.est*(1+S.set.thr/100))a.push(['er',`Budget overrun: ${p.name} (${fmt(p.act)} spent vs ${fmt(p.est)} budget)`])});
S.mat.filter(m=>m.min>0&&m.stock<m.min).forEach(m=>a.push(['wr',`Material shortage: ${m.name} (${m.stock}/${m.min} ${m.unit})`]));
S.projects.filter(p=>['Pending','Review'].includes(p.status)).forEach(p=>a.push(['bl',`Pending approval: ${p.name}`]));
S.projects.forEach(p=>p.tasks.filter(t=>!t.done&&t.e<today()).forEach(t=>a.push(['wr',`Deadline passed: ${t.n} (${p.name})`])));return a}
function toggleAlerts(){const p=$('#alertPop'),al=alerts();p.innerHTML=`<h3>Alerts (${al.length})</h3>`+(al.map(x=>`<div class="al ${x[0]}">${esc(x[1])}</div>`).join('')||'<p class="mt">All clear 🎉</p>');p.classList.toggle('on')}
function gantt(it){if(!it.length)return'<p class="mt">No items</p>';const s=Math.min(...it.map(i=>+new Date(i.s))),e=Math.max(...it.map(i=>+new Date(i.e))),r=Math.max(e-s,864e5);
return it.map(i=>{const l=(new Date(i.s)-s)/r*100,w=Math.max((new Date(i.e)-new Date(i.s))/r*100,2);return`<div class="gr1"><span title="${esc(i.n)}">${esc(i.n)}</span><div class="gt"><i style="left:${l}%;width:${Math.min(w,100-l)}%" class="${i.done?'dn':''}"></i></div></div>`}).join('')}

/* ================== COMPREHENSIVE SCIENTIFIC CALCULATOR & ENGINEERING CONVERTER ================== */

function openCalc() {
    const categories = [
        { name: "Length", units: ["m", "mm", "cm", "km", "in", "ft", "yd", "mi"] },
        { name: "Area", units: ["m²", "mm²", "cm²", "km²", "in²", "ft²", "acre", "hectare"] },
        { name: "Volume", units: ["m³", "L", "mL", "gal", "in³", "ft³"] },
        { name: "Mass", units: ["kg", "g", "mg", "metric ton", "lb", "oz"] },
        { name: "Force", units: ["N", "kN", "kgf", "lbf"] },
        { name: "Pressure / Stress", units: ["Pa", "kPa", "MPa", "GPa", "bar", "psi", "ksi", "kgf/cm²"] },
        { name: "Temperature", units: ["°C", "°F", "K"] },
        { name: "Density", units: ["kg/m³", "g/cm³", "lb/ft³"] },
        { name: "Energy / Work", units: ["J", "kJ", "MJ", "cal", "kWh", "BTU"] },
        { name: "Power", units: ["W", "kW", "MW", "hp"] },
        { name: "Velocity", units: ["m/s", "km/h", "mph", "ft/s"] },
        { name: "Dynamic Viscosity", units: ["Pa·s", "cP", "Poise"] },
        { name: "Moment of Inertia", units: ["m⁴", "cm⁴", "in⁴"] },
        { name: "Section Modulus", units: ["m³", "cm³", "in³"] }
    ];

    const catOptions = categories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');

    const calcHtml = `
    <div class="card" style="max-width: 500px; margin: 10px auto; background: #1e1e1e; border: 1px solid #444; padding: 15px; border-radius: 8px; color: #fff; font-family: sans-serif;">
        <h3 style="color: #ffaa00; margin-top: 0; text-align: center; border-bottom: 1px solid #444; padding-bottom: 10px;">Engineering Calculator & Converter</h3>
        
        <!-- Display -->
        <input type="text" id="sci-display" readonly style="width: 100%; height: 50px; font-size: 1.8rem; text-align: right; margin-bottom: 15px; background: #000; color: #0f0; border: 1px solid #555; box-sizing: border-box; padding: 5px;">
        
        <!-- Scientific & Standard Buttons -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 20px;">
            <button class="btn" onclick="clearSciDisplay()" style="grid-column: span 2; background: #990000; padding: 10px; border: none; color: #fff; font-weight: bold; cursor: pointer;">C</button>
            <button class="btn" onclick="appendSciDisplay('/')" style="padding: 10px; background: #333; border: none; color: #fff; font-weight: bold; cursor: pointer;">÷</button>
            <button class="btn" onclick="appendSciDisplay('*')" style="padding: 10px; background: #333; border: none; color: #fff; font-weight: bold; cursor: pointer;">×</button>
            
            <button class="btn" onclick="calculateSciFunc('sin')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">sin</button>
            <button class="btn" onclick="calculateSciFunc('cos')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">cos</button>
            <button class="btn" onclick="calculateSciFunc('tan')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">tan</button>
            <button class="btn" onclick="appendSciDisplay('-')" style="padding: 10px; background: #333; border: none; color: #fff; font-weight: bold; cursor: pointer;">-</button>
            
            <button class="btn" onclick="calculateSciFunc('sqrt')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">√</button>
            <button class="btn" onclick="calculateSciFunc('log')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">log</button>
            <button class="btn" onclick="appendSciDisplay('**')" style="padding: 10px; background: #444; border: none; color: #fff; cursor: pointer;">^</button>
            <button class="btn" onclick="appendSciDisplay('+')" style="padding: 10px; background: #333; border: none; color: #fff; font-weight: bold; cursor: pointer;">+</button>
            
            <button class="btn" onclick="appendSciDisplay('7')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">7</button>
            <button class="btn" onclick="appendSciDisplay('8')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">8</button>
            <button class="btn" onclick="appendSciDisplay('9')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">9</button>
            <button class="btn" onclick="calculateSciResult()" style="grid-row: span 2; background: #ffaa00; border: none; color: #000; font-weight: bold; cursor: pointer;">=</button>
            
            <button class="btn" onclick="appendSciDisplay('4')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">4</button>
            <button class="btn" onclick="appendSciDisplay('5')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">5</button>
            <button class="btn" onclick="appendSciDisplay('6')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">6</button>
            
            <button class="btn" onclick="appendSciDisplay('1')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">1</button>
            <button class="btn" onclick="appendSciDisplay('2')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">2</button>
            <button class="btn" onclick="appendSciDisplay('3')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">3</button>
            
            <button class="btn" onclick="appendSciDisplay('0')" style="grid-column: span 2; padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">0</button>
            <button class="btn" onclick="appendSciDisplay('.')" style="padding: 10px; background: #222; border: 1px solid #444; color: #fff; cursor: pointer;">.</button>
        </div>

        <!-- Unit Converter Section -->
        <div style="border-top: 2px solid #555; padding-top: 15px;">
            <h4 style="margin-top: 0; color: #ffaa00; text-align: center;">Comprehensive Unit Converter</h4>
            <div style="display: flex; flex-direction: column; gap: 10px;">
                <div>
                    <label style="font-size: 0.85rem; color: #aaa;">Category</label>
                    <select id="conv-cat" onchange="updateUnitsDropdown(${JSON.stringify(categories).replace(/"/g, '"')})" style="width: 100%; padding: 8px; background: #333; color: #fff; border: 1px solid #555; margin-top: 5px;">
                        ${catOptions}
                    </select>
                </div>
                
                <input type="number" id="conv-val" placeholder="Enter value" style="padding: 8px; width: 100%; box-sizing: border-box; background: #000; color: #fff; border: 1px solid #555;">
                
                <div style="display: flex; gap: 10px;">
                    <div style="flex: 1;">
                        <label style="font-size: 0.85rem; color: #aaa;">From</label>
                        <select id="conv-from" style="width: 100%; padding: 8px; background: #333; color: #fff; border: 1px solid #555; margin-top: 5px;"></select>
                    </div>
                    <div style="flex: 1;">
                        <label style="font-size: 0.85rem; color: #aaa;">To</label>
                        <select id="conv-to" style="width: 100%; padding: 8px; background: #333; color: #fff; border: 1px solid #555; margin-top: 5px;"></select>
                    </div>
                </div>
                
                <button class="btn" onclick="runComprehensiveConversion()" style="padding: 12px; background: #0088cc; border: none; color: #fff; font-weight: bold; cursor: pointer; border-radius: 4px;">Convert Units</button>
                <div id="conv-output" style="text-align: center; font-weight: bold; color: #ffff00; font-size: 1.2rem; margin-top: 10px; padding: 10px; background: #111; border: 1px dashed #444; min-height: 30px;">Result will appear here</div>
            </div>
        </div>
        
        <div style="text-align: right; margin-top: 15px; border-top: 1px solid #444; padding-top: 10px;">
            <button class="btn" onclick="closeM()" style="background: #555; border: none; color: #fff; padding: 8px 15px; border-radius: 4px; cursor: pointer;">Close</button>
        </div>
    </div>`;
    
    const modal = document.getElementById('modal'); 
    if (modal) {
        modal.innerHTML = calcHtml;
        modal.classList.add('open');
        updateUnitsDropdown(categories);
    }
}

function updateUnitsDropdown(categories) {
    const cat = document.getElementById('conv-cat').value;
    const fromSelect = document.getElementById('conv-from');
    const toSelect = document.getElementById('conv-to');
    
    const categoryObj = categories.find(c => c.name === cat);
    if (!categoryObj) return;
    
    const options = categoryObj.units.map(u => `<option value="${u}">${u}</option>`).join('');
    fromSelect.innerHTML = options;
    toSelect.innerHTML = options;
    if (toSelect.options.length > 1) toSelect.selectedIndex = 1;
}

function appendSciDisplay(val) {
    const display = document.getElementById('sci-display');
    if (display) display.value += val;
}

function clearSciDisplay() {
    const display = document.getElementById('sci-display');
    if (display) display.value = '';
}

function calculateSciResult() {
    const display = document.getElementById('sci-display');
    if (!display) return;
    try {
        display.value = eval(display.value);
    } catch {
        display.value = 'Error';
    }
}

function calculateSciFunc(func) {
    const display = document.getElementById('sci-display');
    if (!display) return;
    try {
        const val = parseFloat(display.value);
        if (isNaN(val)) return;
        
        if (func === 'sin') display.value = Math.sin(val * Math.PI / 180).toFixed(6);
        else if (func === 'cos') display.value = Math.cos(val * Math.PI / 180).toFixed(6);
        else if (func === 'tan') display.value = Math.tan(val * Math.PI / 180).toFixed(6);
        else if (func === 'sqrt') display.value = Math.sqrt(val).toFixed(6);
        else if (func === 'log') display.value = Math.log10(val).toFixed(6);
    } catch {
        display.value = 'Error';
    }
}

function runComprehensiveConversion() {
    const val = parseFloat(document.getElementById('conv-val').value);
    const cat = document.getElementById('conv-cat').value;
    const from = document.getElementById('conv-from').value;
    const to = document.getElementById('conv-to').value;
    const output = document.getElementById('conv-output');
    
    if (isNaN(val)) {
        output.innerText = "Please enter a valid numeric value";
        return;
    }

    if (from === to) {
        output.innerText = `${val} ${from} = ${val} ${to}`;
        return;
    }

    const baseFactors = {
        "Length": { "m": 1, "mm": 0.001, "cm": 0.01, "km": 1000, "in": 0.0254, "ft": 0.3048, "yd": 0.9144, "mi": 1609.34 },
        "Area": { "m²": 1, "mm²": 1e-6, "cm²": 0.0001, "km²": 1e6, "in²": 0.00064516, "ft²": 0.092903, "acre": 4046.86, "hectare": 10000 },
        "Volume": { "m³": 1, "L": 0.001, "mL": 1e-6, "gal": 0.00378541, "in³": 1.6387e-5, "ft³": 0.0283168 },
        "Mass": { "kg": 1, "g": 0.001, "mg": 1e-6, "metric ton": 1000, "lb": 0.453592, "oz": 0.0283495 },
        "Force": { "N": 1, "kN": 1000, "kgf": 9.80665, "lbf": 4.44822 },
        "Pressure / Stress": { "Pa": 1, "kPa": 1000, "MPa": 1e6, "GPa": 1e9, "bar": 1e5, "psi": 6894.76, "ksi": 6.89476e6, "kgf/cm²": 98066.5 },
        "Density": { "kg/m³": 1, "g/cm³": 1000, "lb/ft³": 16.0185 },
        "Energy / Work": { "J": 1, "kJ": 1000, "MJ": 1e6, "cal": 4.184, "kWh": 3.6e6, "BTU": 1055.06 },
        "Power": { "W": 1, "kW": 1000, "MW": 1e6, "hp": 745.7 },
        "Velocity": { "m/s": 1, "km/h": 0.277778, "mph": 0.44704, "ft/s": 0.3048 },
        "Dynamic Viscosity": { "Pa·s": 1, "cP": 0.001, "Poise": 0.1 },
        "Moment of Inertia": { "m⁴": 1, "cm⁴": 1e-8, "in⁴": 4.16231e-7 },
        "Section Modulus": { "m³": 1, "cm³": 1e-6, "in³": 1.6387e-5 }
    };

    let result;

    if (cat === "Temperature") {
        let tempInC = val;
        if (from === "°F") tempInC = (val - 32) * 5/9;
        if (from === "K") tempInC = val - 273.15;
        
        let targetTemp = tempInC;
        if (to === "°F") targetTemp = (tempInC * 9/5) + 32;
        if (to === "K") targetTemp = tempInC + 273.15;
        result = targetTemp;
    } else {
        const categoryMap = baseFactors[cat];
        if (!categoryMap || !categoryMap[from] || !categoryMap[to]) {
            output.innerText = "Conversion error";
            return;
        }
        const valueInBaseUnits = val * categoryMap[from];
        result = valueInBaseUnits / categoryMap[to];
    }

    const formattedResult = Number.isInteger(result) ? result : result.toLocaleString(undefined, { maximumFractionDigits: 6 });
    output.innerText = `${val} ${from} = ${formattedResult} ${to}`;
}

/* ---------- shell ---------- */
const go=m=>{cur=m;document.body.classList.remove('open');render()};
function toggleTheme(){S.set.theme=S.set.theme=='dark'?'light':'dark';save();render()}
function render(){if(!user)return login();
 document.documentElement.dataset.theme=S.set.theme;$('#theme').textContent=S.set.theme=='dark'?'☾':'☀';
 if($('#unitBadge'))$('#unitBadge').textContent=`${S.set.unit} · ${S.set.cur}`;
 if(!can(cur))cur='dash';
 const nv=m=>`<a class="${cur==m[0]?'on':''}" onclick="go('${m[0]}')"><span>${m[2]}</span>${m[1]}</a>`,ms=MODS.filter(m=>can(m[0]));
 $('#nav').innerHTML=ms.filter(m=>!['set','help'].includes(m[0])).map(nv).join('');
 $('#nav2').innerHTML=ms.filter(m=>['set','help'].includes(m[0])).map(nv).join('');
 $('#title').textContent=MODS.find(m=>m[0]==cur)[1];
 $('#userbox').innerHTML=`<span class="av">${ini(user.name)}</span><div>${esc(user.name)}<div class="mt" style="font-weight:400;font-size:11px">${user.role}</div></div>`;
 $('#av').textContent=ini(user.name);const n=alerts().length;$('#bc').textContent=n;$('#bc').style.display=n?'':'none';
 $('#view').innerHTML=V[cur]();if(cur=='col'){const m=$('.msgs');if(m)m.scrollTop=1e9}}
function login(){ask('Sign In to BuildBetter',[['name','Name','text','Civil Engineering'],['role','Role',ROLES,'Administrator']],o=>{if(!o.name.trim())o.name='User';user=o;localStorage.setItem('bb_user',JSON.stringify(o));if(!S.users.find(u=>u.name==o.name))S.users.push(o);save();render()},1)}
function signOut(){user=null;localStorage.removeItem('bb_user');sessionStorage.clear();if(window.caches)caches.keys().then(k=>k.forEach(x=>caches.delete(x)));render()}

const V={};
/* ================= DASHBOARD ================= */
V.dash=()=>{const ps=S.projects,est=sum(ps,'est'),act=sum(ps,'act'),al=alerts(),n=ps.length||1,c=s=>ps.filter(p=>s.includes(p.status)).length,a=c(['Active']),b=c(['Pending','Review']),d=c(['Completed']),pa=Math.round(a/n*100),pb=Math.round(b/n*100),pc=Math.max(0,100-pa-pb),mx=Math.max(...S.perf,1),ic={Commercial:'🏢',Residential:'🏠',Infrastructure:'🚇'},cl=['var(--or)','var(--bl)','var(--gr)','var(--pu)'];
return`<div class="top"><h1 class="wl">Welcome Back, <span>${esc(user.name)}</span></h1><div class="mt">Project <b class="or">${ps.length} Projects</b></div></div>
<div class="grid"><div class="card kpi"><span class="mt">Total Active Projects</span><b>${a}</b></div><div class="card kpi"><span class="mt">Budget Utilized</span><b>${est?Math.round(act/est*100):0}%</b><span class="mt">${fmt(act)} of ${fmt(est)}</span></div><div class="card kpi"><span class="mt">Pending Approvals</span><b>${b}</b></div><div class="card kpi"><span class="mt">Open Alerts</span><b class="${al.some(x=>x[0]=='er')?'rd':''}">${al.length}</b></div></div>
<div class="card noprint"><h3>Quick actions</h3><div class="row"><button class="btn" onclick="addP()">+ New project</button><button class="btn g" onclick="addExp()">+ Log expense</button><button class="btn g" onclick="addMat()">+ Add material</button><button class="btn g" onclick="go('cost')">Estimate cost</button><button class="btn g" onclick="openCalc()">🧮 Calculator</button><button class="btn g" onclick="go('col')">Send message</button></div></div>
<h3>Project Overview</h3><div class="grid">${ps.slice(0,4).map((p,i)=>`<div class="card stg" style="border-top-color:${cl[i]}"><div class="mt">${p.phase} Stage</div><h3 style="margin:6px 0 2px">${esc(p.name)}</h3><div class="mt" style="font-size:12px">Estimated Cost: <b style="color:var(--tx)">${fmt(p.est)}</b></div><div class="mt" style="font-size:12px;margin-top:8px">Progress <span style="float:right">${p.progress}%</span></div><div class="bar"><i style="width:${p.progress}%;background:${cl[i]}"></i></div><div class="row" style="justify-content:space-between">${avs(p.team)}<span class="tag">${p.tasks.length} Tasks</span></div></div>`).join('')}</div>
<div class="g3"><div class="card"><div class="top" style="margin:0"><h3>Recent Project</h3><a class="or" style="cursor:pointer" onclick="go('proj')">View All</a></div>${tbl(['Project','Manager','Type','Status'],ps.slice(0,5).map(p=>`<tr class="cl" onclick="pd(${p.id},'ov')"><td>${ic[p.type]||'🏗'} <b>${esc(p.name)}</b></td><td>${esc(p.pm)}</td><td>${p.type}</td><td>${tag(p.status)}</td></tr>`))}</div>
<div><div class="card"><h3>Performance (spend) <span class="mt" style="float:right;font-weight:400">Last 6 months</span></h3><div class="chart">${S.perf.map((v,i)=>`<div title="${fmt(v)}"><i style="height:${v/mx*100}%"></i>${MON[i]}</div>`).join('')}</div></div>
<div class="card"><h3>Monthly Analytics</h3><div class="row" style="flex-wrap:nowrap"><div class="donut" style="background:conic-gradient(var(--or) 0 ${pa}%,var(--bl) ${pa}% ${pa+pb}%,var(--rd) ${pa+pb}% 100%)"><div><span><b>${ps.length}</b>Total</span></div></div><div style="font-size:12px;flex:1"><p><i class="dot" style="background:var(--or)"></i>Ongoing <b style="float:right">${pa}%</b></p><p><i class="dot" style="background:var(--bl)"></i>Pending <b style="float:right">${pb}%</b></p><p><i class="dot" style="background:var(--rd)"></i>Complete <b style="float:right">${pc}%</b></p></div></div></div></div></div>
<div class="g2"><div class="card"><h3>Project timelines</h3>${gantt(ps.map(p=>({n:p.name,s:p.start,e:p.end,done:p.status=='Completed'})))}</div>
<div class="card"><h3>Alerts</h3>${al.slice(0,6).map(x=>`<div class="al ${x[0]}">${esc(x[1])}</div>`).join('')||'<p class="mt">All clear 🎉</p>'}<h3 style="margin-top:14px">Recent activity</h3>${S.log.slice(0,5).map(l=>`<p class="mt" style="font-size:12px">${l.t} — ${esc(l.m)}</p>`).join('')}</div></div>`};

/* ================= PROJECTS ================= */
let pq='',ps2='';
V.proj=()=>`<div class="top"><div class="tools" style="margin:0"><input placeholder="Search project / client / manager" value="${esc(pq)}" oninput="pq=this.value;$('#ptb').innerHTML=projRows()"><select onchange="ps2=this.value;$('#ptb').innerHTML=projRows()"><option value="">All status</option>${['Active','Pending','Review','Completed'].map(s=>`<option ${ps2==s?'selected':''}>${s}</option>`).join('')}</select></div><button class="btn" onclick="addP()">+ New project</button></div><div class="card"><div class="tw"><table class="tbl"><tr><th>Project</th><th>Client</th><th>Manager</th><th>Phase</th><th>Start</th><th>End</th><th>Complete</th><th>Status</th><th></th></tr><tbody id="ptb">${projRows()}</tbody></table></div></div>`;
const projRows=()=>S.projects.filter(p=>(!ps2||p.status==ps2)&&(p.name+p.client+p.pm).toLowerCase().includes(pq.toLowerCase())).map(p=>`<tr class="cl" onclick="pd(${p.id},'ov')"><td><b>${esc(p.name)}</b></td><td>${esc(p.client)}</td><td>${esc(p.pm)}</td><td>${p.phase}</td><td>${p.start}</td><td>${p.end}</td><td style="min-width:110px">${p.progress}%<div class="bar"><i style="width:${p.progress}%;background:var(--or)"></i></div></td><td>${tag(p.status)}</td><td><button class="btn s d" onclick="event.stopPropagation();delP(${p.id})">✕</button></td></tr>`).join('')||'<tr><td colspan="9" class="mt">No projects found.</td></tr>';
const PF=p=>[['name','Project name','text',p.name||''],['client','Client','text',p.client||''],['pm','Project manager','text',p.pm||user.name],['type','Type',['Commercial','Residential','Infrastructure','Industrial'],p.type||'Commercial'],['phase','Phase',['Design','Planning','Working','Complete'],p.phase||'Planning'],['status','Status',['Active','Pending','Review','Completed'],p.status||'Active'],['est','Estimated budget','number',p.est||0],['rev','Contract value','number',p.rev||0],['start','Start date','date',p.start||today()],['end','End date','date',p.end||today()]];
function addP(){ask('New project',PF({}),o=>{const p={id:nid(S.projects),...o,act:0,progress:0,tasks:[],team:[]};S.projects.push(p);log(`Project created: ${p.name}`);save();render();toast('Project added')})}
function editP(id){const p=P(id);ask('Edit project',PF(p),o=>{Object.assign(p,o);log(`Project updated: ${p.name}`);save();render();pd(id)})}
function delP(id){if(!confirm('Delete this project?'))return;S.projects=S.projects.filter(p=>p.id!=id);S.rq=S.rq.filter(r=>r.pid!=id);save();render()}
function pd(id,t){PT=t||PT;const p=P(id);if(!p)return;let b='';
 if(PT=='ov'){const pc=Math.min(100,p.act/(p.est||1)*100);b=`<div class="g2"><div><h4>Financial health</h4><p>Estimated <b>${fmt(p.est)}</b></p><div class="bar"><i style="width:100%;background:var(--bl)"></i></div><p>Actual <b>${fmt(p.act)}</b> (${Math.round(p.act/(p.est||1)*100)}%)</p><div class="bar"><i style="width:${pc}%;background:${p.act>p.est?'var(--rd)':'var(--gr)'}"></i></div><p class="mt">${p.client} · ${p.pm} · ${p.start} → ${p.end}</p></div><div><h4>Milestones</h4>${p.tasks.map(t=>`<p>${t.done?'✅':'⬜'} ${esc(t.n)} <span class="mt">→ ${t.e}</span></p>`).join('')||'<p class="mt">No milestones</p>'}</div></div><h4>Live activity</h4>${S.log.filter(l=>l.m.includes(p.name)).slice(0,5).map(l=>`<p class="mt" style="font-size:12px">${l.t} — ${esc(l.m)}</p>`).join('')||'<p class="mt">No activity yet</p>'}<br><button class="btn" onclick="editP(${id})">Edit project</button>`}
 if(PT=='tm')b=tbl(['Name','Role','Utilization',''],p.team.map((m,i)=>`<tr><td>${esc(m.n)}</td><td>${esc(m.role)}</td><td><span class="tag ${m.util>100?'er':m.util>85?'wr':'ok'}">${m.util}%</span>${m.util>85?' ⚠ burnout risk':''}</td><td><button class="btn s d" onclick="delMem(${id},${i})">✕</button></td></tr>`))+`<br><button class="btn" onclick="addMem(${id})">+ Assign personnel</button>`;
 if(PT=='tk')b=tbl(['Done','Task','Start','End','Depends on',''],p.tasks.map((t,i)=>`<tr><td><input type="checkbox" ${t.done?'checked':''} onchange="tog(${id},${i})"></td><td>${esc(t.n)}</td><td>${t.s}</td><td>${t.e}</td><td>${esc(t.dep||'—')}</td><td><button class="btn s d" onclick="delTask(${id},${i})">✕</button></td></tr>`))+`<br><button class="btn" onclick="addTask(${id})">+ Add task</button><h4>Gantt chart</h4>${gantt(p.tasks)}`;
 if(PT=='fn'){const r=S.rq.filter(x=>x.pid==id);b=`<p>Estimated <b>${fmt(p.est)}</b> · Actual <b>${fmt(p.act)}</b> · Variance <b class="${p.act>p.est?'rd':'gr'}">${fmt(p.est-p.act)}</b></p>${tbl(['Date','Item','Qty','Cost'],r.map(x=>`<tr><td>${x.date}</td><td>${esc(x.mat)}</td><td>${x.qty}</td><td>${fmt(x.cost)}</td></tr>`))}<br><div class="row"><button class="btn" onclick="reqMat(${id})">+ Material requisition</button><button class="btn g" onclick="reqEq(${id})">+ Log equipment usage</button></div>`}
 M(`<div class="top" style="margin:0"><h3 style="font-size:18px">${esc(p.name)} ${tag(p.status)}</h3><button class="btn g s" onclick="closeM()">✕ Close</button></div><div class="tabs">${[['ov','Overview'],['tm','Team & Resources'],['tk','Task Management'],['fn','Financial & Material']].map(([k,l])=>`<span class="chip ${PT==k?'on':''}" onclick="pd(${id},'${k}')">${l}</span>`).join('')}</div>${b}`,1)}
function addMem(id){ask('Assign personnel',[['n','Name','text',''],['role','Role',['Engineer','Site Supervisor','Architect','Surveyor','Foreman','Laborer'],'Engineer'],['util','Utilization %','number',70]],o=>{P(id).team.push(o);save();pd(id,'tm')})}
function delMem(id,i){P(id).team.splice(i,1);save();pd(id,'tm')}
function recalc(p){p.progress=p.tasks.length?Math.round(p.tasks.filter(t=>t.done).length/p.tasks.length*100):0}
function tog(id,i){const p=P(id),t=p.tasks[i],d=p.tasks.find(x=>x.n==t.dep);if(!t.done&&d&&!d.done){toast('Finish "'+d.n+'" first');return pd(id,'tk')}t.done=!t.done;recalc(p);if(t.done)log(`${p.name}: ${t.n} completed`);save();pd(id,'tk');render();pd(id,'tk')}
function addTask(id){const p=P(id);ask('New task',[['n','Task','text',''],['s','Start','date',today()],['e','End','date',today()],['dep','Depends on',['',...p.tasks.map(t=>t.n)],'']],o=>{p.tasks.push({...o,done:false});recalc(p);save();pd(id,'tk')})}
function delTask(id,i){const p=P(id);p.tasks.splice(i,1);recalc(p);save();pd(id,'tk')}
function reqMat(id){ask('Material requisition',[['mat','Material',S.mat.map(m=>m.name),'Ordinary Portland Cement (OPC)'],['qty','Quantity','number',1]],o=>{const m=S.mat.find(x=>x.name==o.mat),p=P(id);if(!m.price)return toast('Set the unit price in Materials first');const c=o.qty*m.price;S.rq.push({id:nid(S.rq),pid:id,mat:o.mat,qty:o.qty,cost:c,date:today(),kind:'mat'});p.act+=c;m.stock-=o.qty;S.perf[5]+=c;log(`${p.name}: requisition ${o.qty} ${m.unit} ${o.mat}`);save();render();pd(id,'fn')})}
function reqEq(id){ask('Equipment usage',[['mat','Equipment','text','Excavator'],['qty','Hours','number',8],['rate','Rate / hour','number',50]],o=>{const p=P(id),c=o.qty*o.rate;S.rq.push({id:nid(S.rq),pid:id,mat:o.mat+' (equipment)',qty:o.qty,cost:c,date:today(),kind:'eq'});p.act+=c;S.perf[5]+=c;log(`${p.name}: equipment ${o.mat} ${o.qty}h`);save();render();pd(id,'fn')})}

/* ================= MATERIALS (with Grand Total Cost) ================= */
const matGrandTotal=()=>S.mat.reduce((s,m)=>s+((+m.qty||0)*(+m.price||0)),0);
const matGrandQty=()=>S.mat.reduce((s,m)=>s+(+m.qty||0),0);
function updMatSummary(){
 const gt=matGrandTotal(),gq=matGrandQty();
 if($('#mGrandTotal'))$('#mGrandTotal').textContent=fmt(gt);
 if($('#mGrandQty'))$('#mGrandQty').textContent=gq.toLocaleString(undefined,{maximumFractionDigits:2});
}
V.mat=()=>`<div class="top"><div class="tools" style="margin:0"><input placeholder="Search material" value="${esc(mq)}" oninput="mq=this.value;$('#mtb').innerHTML=matRows();updMatSummary()"><select onchange="mc=this.value;$('#mtb').innerHTML=matRows();updMatSummary()"><option value="">All categories</option>${Object.keys(CATS).map(c=>`<option ${mc==c?'selected':''}>${c}</option>`).join('')}</select></div><div class="row"><button class="btn g" onclick="clearMatQty()">Clear qty</button><button class="btn" onclick="addMat()">+ Add material</button></div></div>
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-bottom:14px">
 <div class="card kpi"><span class="mt">Selected Items Quantity</span><b id="mGrandQty">${matGrandQty().toLocaleString(undefined,{maximumFractionDigits:2})}</b></div>
 <div class="card kpi"><span class="mt">Total Materials Cost</span><b id="mGrandTotal">${fmt(matGrandTotal())}</b><span class="mt">Sum of (Quantity × Unit Price)</span></div>
</div>
<p class="mt" style="margin-bottom:10px">Edit unit price or type quantities—row totals and overall <strong>Total Materials Cost</strong> calculate automatically.</p>
<div class="card"><div class="tw"><table class="tbl"><tr><th>Material</th><th>Category</th><th>Unit</th><th>Unit price</th><th>Stock</th><th>Quantity</th><th>Total</th><th></th></tr><tbody id="mtb">${matRows()}</tbody></table></div></div>`;
const matRows=()=>S.mat.filter(m=>(!mc||m.cat==mc)&&m.name.toLowerCase().includes(mq.toLowerCase())).map(m=>{const q=+m.qty||0,tot=q*(+m.price||0);return`<tr><td><b>${esc(m.name)}</b></td><td class="mt">${m.cat}</td><td>${esc(m.unit)}</td><td style="width:110px"><input type="number" min="0" step="any" value="${m.price}" style="${m.price?'':'border-color:var(--or)'}" onchange="setPrice(${m.id},this.value)"></td><td class="${m.min&&m.stock<m.min?'rd':''}">${m.stock}</td><td style="width:95px"><input type="number" min="0" step="any" placeholder="0" value="${q||''}" oninput="mt(${m.id},this.value)"></td><td id="mt${m.id}"><b>${q?fmt(tot):'—'}</b></td><td style="white-space:nowrap"><button class="btn s g" onclick="editMat(${m.id})">✎</button> <button class="btn s d" onclick="delMat(${m.id})">✕</button></td></tr>`}).join('')||'<tr><td colspan="8" class="mt">No materials.</td></tr>';
function setPrice(id,v){const m=S.mat.find(x=>x.id==id);m.price=+v||0;log(`Price updated: ${m.name} = ${fmt(m.price)}`);save();$('#mtb').innerHTML=matRows();updMatSummary();toast('Price saved')}
function mt(id,val){const m=S.mat.find(x=>x.id==id);m.qty=+val||0;save();$('#mt'+id).innerHTML=m.qty?`<b>${fmt(m.qty*m.price)}</b>`:'—';updMatSummary()}
function clearMatQty(){S.mat.forEach(m=>m.qty=0);save();$('#mtb').innerHTML=matRows();updMatSummary();toast('Quantities cleared')}
const MF=m=>[['name','Name','text',m.name||''],['cat','Category',Object.keys(CATS),m.cat||'Cement & Binder'],['unit','Unit','text',m.unit||'piece'],['price','Unit price','number',m.price||0],['stock','Stock','number',m.stock||0],['min','Minimum stock (alert)','number',m.min||0]];
function addMat(){ask('Add material',MF({}),o=>{o.id=nid(S.mat);o.qty=0;S.mat.push(o);log('Material added: '+o.name);save();render();toast('Material added')})}
function editMat(id){const m=S.mat.find(x=>x.id==id);ask('Edit material',MF(m),o=>{Object.assign(m,o);save();render()})}
function delMat(id){if(confirm('Delete this material?')){S.mat=S.mat.filter(m=>m.id!=id);save();$('#mtb').innerHTML=matRows();updMatSummary()}}

/* ================= COST ESTIMATION ================= */
const prc=n=>(S.mat.find(m=>m.name==n)||{}).price||0;
function mix(p){const sd=p.fck<=15?3.5:p.fck<=25?4:p.fck<=45?5:6,ft=p.fck+1.65*sd,E={Mild:[.55,300],Moderate:[.5,300],Severe:[.45,320],'Very severe':[.45,340],Extreme:[.4,360]}[p.exp],
 w=({10:208,20:186,40:165}[p.agg]||186)*(1+.03*Math.max(0,(p.slump-50)/25))*(1-p.adm/100);
 let wc=p.wc||Math.min(E[0],Math.max(.3,.5-(ft-26.6)*.0075));const cem=Math.max(w/wc,E[1]);wc=w/cem;
 const f=Math.min(.8,({10:.5,20:.62,40:.71}[p.agg]||.62)+(.5-wc)*.2),va=1-p.air/100-cem/(p.sc*1000)-w/1000;
 return{ft,wc,w,cem,fa:va*(1-f)*p.ss*1000,ca:va*f*p.sa*1000,ad:p.adm>0?cem*.01:0}}
V.cost=()=>{const u=S.set.unit=='Metric'?'m':'ft',v=(i,x,t='number')=>`value="${x}" id="${i}" type="${t}"`;
return`<div class="g2"><div class="card"><h3>1 · Dimensions (${u})</h3><div class="fg"><label>Length<input ${v('cs_L',5)} step="any"></label><label>Width<input ${v('cs_W',.3)} step="any"></label><label>Height<input ${v('cs_H',3)} step="any"></label><label>No. of elements<input ${v('cs_N',10)}></label></div>
<h3 style="margin-top:8px">2 · Mix design</h3><div class="fg"><label>Region / Standard<select id="mx_std"><option>India (IS 10262)</option></select></label><label>Max aggregate size (mm)<select id="mx_agg"><option>10</option><option selected>20</option><option>40</option></select></label><label>Concrete grade / f<sub>ck</sub> (MPa)<input ${v('mx_fck',25)}></label><label>Slump (mm)<input ${v('mx_slump',75)}></label><label>Exposure class<select id="mx_exp">${['Mild','Moderate','Severe','Very severe','Extreme'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Air content (%)<input ${v('mx_air',2)} step="any"></label>
<label>Sp. gravity cement<input ${v('mx_sc',3.15)} step="any"></label><label>Sp. gravity sand<input ${v('mx_ss',2.6)} step="any"></label><label>Sp. gravity coarse agg<input ${v('mx_sa',2.7)} step="any"></label><label>w/c (optional)<input id="mx_wc" type="number" step="any" placeholder="auto"></label><label>Admixture water reduction (%)<input ${v('mx_adm',0)} step="any"></label><label>Trial name<input ${v('mx_name','Trial A','text')}></label></div>
<div class="row noprint"><button class="btn" onclick="calcMix()">Calculate Mix</button><button class="btn g" onclick="saveTrial()">Save Trial</button><button class="btn g" onclick="expMix()">Export CSV</button><button class="btn g" onclick="window.print()">Print (PDF)</button><button class="btn g" onclick="render()">Reset</button></div></div>
<div><div class="card"><h3>Final mix (per 1 m³)</h3><div id="res" class="mt">No calculation yet.</div></div><div class="card"><h3>Saved trials</h3>${trialList()}</div></div></div>`};
function calcMix(){const g=i=>+$('#'+i).value,p={agg:g('mx_agg'),fck:g('mx_fck'),slump:g('mx_slump'),exp:$('#mx_exp').value,air:g('mx_air'),sc:g('mx_sc'),ss:g('mx_ss'),sa:g('mx_sa'),wc:g('mx_wc'),adm:g('mx_adm'),name:$('#mx_name').value||'Trial'},
 dims=[g('cs_L'),g('cs_W'),g('cs_H'),g('cs_N')||1],vol=dims[0]*dims[1]*dims[2]*dims[3]*(S.set.unit=='Metric'?1:.0283168);
 if(!(vol>0)||!(p.fck>0))return toast('Enter valid dimensions and grade');
 const r=mix(p),L={cem:r.cem/50*prc('Ordinary Portland Cement (OPC)'),fa:r.fa/1000*prc('River Sand'),ca:r.ca/1000*prc('Stone Chips'),ad:r.ad*prc('Plasticizer')},sub=(L.cem+L.fa+L.ca+L.ad)*vol,tax=sub*S.set.tax/100;
 LAST={p,r,vol,dims,L,sub,tax,total:sub+tax};
 $('#res').innerHTML=`<p>Volume: <b class="or">${vol.toFixed(3)} m³</b> · Target strength ${r.ft.toFixed(1)} MPa · w/c <b>${r.wc.toFixed(2)}</b></p>`+tbl(['Material','Per 1 m³','For '+vol.toFixed(2)+' m³','Cost'],[['Cement',r.cem.toFixed(0)+' kg ('+(r.cem/50).toFixed(1)+' bags)',(r.cem*vol).toFixed(0)+' kg',L.cem],['Water',r.w.toFixed(0)+' L',(r.w*vol).toFixed(0)+' L',null],['Fine aggregate',r.fa.toFixed(0)+' kg',(r.fa*vol).toFixed(0)+' kg',L.fa],['Coarse aggregate',r.ca.toFixed(0)+' kg',(r.ca*vol).toFixed(0)+' kg',L.ca],['Admixture (~1% of cement)',r.ad.toFixed(1)+' L',(r.ad*vol).toFixed(1)+' L',L.ad]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]==null?'—':fmt(x[3]*vol)}</td></tr>`))+`<p>Mix ratio <b>1 : ${(r.fa/r.cem).toFixed(2)} : ${(r.ca/r.cem).toFixed(2)}</b></p><p>Subtotal ${fmt(sub)} · Tax (${S.set.tax}%) ${fmt(tax)}</p><p style="font-size:18px">Total <b class="or">${fmt(sub+tax)}</b></p><button class="btn g noprint" onclick="applyP()">Add total to a project estimate</button><p class="mt" style="font-size:11px;margin-top:8px">Simplified IS 10262 empirical method – confirm with laboratory trial mixes. Prices come from Materials.</p>`}
function saveTrial(){if(!LAST)return toast('Calculate first');S.trials.push({id:nid(S.trials),name:LAST.p.name,date:today(),fck:LAST.p.fck,vol:LAST.vol,total:LAST.total,r:LAST.r});save();render();toast('Trial saved')}
const trialList=()=>S.trials.length?tbl(['Name','Grade','Volume','Total',''],S.trials.map(t=>`<tr><td>${esc(t.name)}</td><td>M${t.fck}</td><td>${t.vol.toFixed(2)}</td><td>${fmt(t.total)}</td><td><button class="btn s d" onclick="S.trials=S.trials.filter(x=>x.id!=${t.id});save();render()">✕</button></td></tr>`)):'<p class="mt">No trials saved.</p>';
function expMix(){if(!LAST)return toast('Calculate first');const{r,vol,L,p}=LAST;dl(p.name+'.csv',csv([['Material','Per m3','Total qty','Cost'],['Cement kg',r.cem,r.cem*vol,L.cem*vol],['Water L',r.w,r.w*vol,0],['Fine agg kg',r.fa,r.fa*vol,L.fa*vol],['Coarse agg kg',r.ca,r.ca*vol,L.ca*vol],['Admixture L',r.ad,r.ad*vol,L.ad*vol],['Grand total','','',LAST.total]]))}
function applyP(){ask('Add to project estimate',[['id','Project',S.projects.map(p=>p.id+' · '+p.name),S.projects[0]&&S.projects[0].id+' · '+S.projects[0].name]],o=>{const p=P(parseInt(o.id));if(p){p.est+=Math.round(LAST.total);log(`${p.name}: estimate +${fmt(LAST.total)} (${LAST.p.name})`);save();toast('Estimate updated')}})}

/* ================= REPORTING ================= */
V.rep=()=>{const ps=S.projects,cons={};S.rq.forEach(r=>{const c=cons[r.mat]||(cons[r.mat]={q:0,c:0});c.q+=r.qty;c.c+=r.cost});
return`<div class="top"><span class="mt">Auto-calculated from Projects, Materials and Cost modules. Use "Log expense" for manual site costs.</span><div class="row noprint"><button class="btn" onclick="addExp()">+ Log expense</button><button class="btn g" onclick="expRep()">Export CSV</button><button class="btn g" onclick="window.print()">Print</button></div></div>
<div class="card"><h3>Cost variance report</h3>${tbl(['Project','Budget','Actual','Variance','Used'],ps.map(p=>{const v=p.est-p.act;return`<tr><td><b>${esc(p.name)}</b></td><td>${fmt(p.est)}</td><td>${fmt(p.act)}</td><td class="${v<0?'rd':'gr'}">${fmt(v)}</td><td style="min-width:140px">${Math.round(p.act/(p.est||1)*100)}%<div class="bar"><i style="width:${Math.min(100,p.act/(p.est||1)*100)}%;background:${v<0?'var(--rd)':'var(--gr)'}"></i></div></td></tr>`}))}</div>
<div class="g2"><div class="card"><h3>Consumption summary</h3>${tbl(['Item','Total qty','Cost'],Object.entries(cons).map(([k,c])=>`<tr><td>${esc(k)}</td><td>${c.q}</td><td>${fmt(c.c)}</td></tr>`))}</div>
<div class="card"><h3>Profitability forecast</h3>${tbl(['Project','Forecast cost','Margin'],ps.map(p=>{const f=p.progress>0?p.act/(p.progress/100):p.est,m=p.rev?(p.rev-f)/p.rev*100:0;return`<tr><td>${esc(p.name)}</td><td>${fmt(f)}</td><td class="${m<0?'rd':m<10?'or':'gr'}">${m.toFixed(1)}%</td></tr>`}))}<p class="mt" style="font-size:11px">Forecast = actual spend ÷ progress (current burn rate). Margin vs contract value.</p></div></div>
<div class="card"><h3>Manual expenses & document reconciliation</h3>${tbl(['Date','Project','Description','Amount','Receipt ref','Reconciled',''],S.exp.map(e=>{const ok=e.ref&&S.docs.some(d=>d.name.toLowerCase().includes(e.ref.toLowerCase()));return`<tr><td>${e.date}</td><td>${esc((P(e.pid)||{}).name||'—')}</td><td>${esc(e.d)}</td><td>${fmt(e.amt)}</td><td>${esc(e.ref||'—')}</td><td>${ok?'<span class="tag ok">✓ receipt found</span>':'<span class="tag wr">⚠ no document</span>'}</td><td><button class="btn s d" onclick="delExp(${e.id})">✕</button></td></tr>`}))}<p class="mt" style="font-size:11px">A receipt counts as found when an uploaded document name contains the reference.</p></div>`};
function addExp(){if(!S.projects.length)return toast('Create a project first');ask('Log site expense',[['pid','Project',S.projects.map(p=>p.id+' · '+p.name),S.projects[0].id+' · '+p.projects[0].name],['d','Description','text',''],['amt','Amount','number',0],['ref','Receipt / delivery note ref','text',''],['date','Date','date',today()]],o=>{o.pid=parseInt(o.pid);o.id=nid(S.exp);S.exp.push(o);const p=P(o.pid);p.act+=o.amt;S.perf[5]+=o.amt;log(`${p.name}: expense ${fmt(o.amt)} – ${o.d}`);save();render();toast('Expense logged')})}
function delExp(id){const e=S.exp.find(x=>x.id==id),p=P(e.pid);if(p)p.act-=e.amt;S.perf[5]=Math.max(0,S.perf[5]-e.amt);S.exp=S.exp.filter(x=>x.id!=id);save();render()}
function expRep(){dl('cost-variance-report.csv',csv([['Project','Budget','Actual','Variance','Progress %'],...S.projects.map(p=>[p.name,p.est,p.act,p.est-p.act,p.progress])]))}

/* ================= DOCUMENTS ================= */
const FOLD=['Architectural Blueprints','Engineering Computations','Vendor Contracts','Permits','Safety Certificates','Receipts & Delivery Notes'];
let dq='',dp='',dfold=FOLD[0];
V.doc=()=>`<div class="card noprint"><div class="row"><label style="margin:0">Upload to folder<select onchange="dfold=this.value">${FOLD.map(f=>`<option ${f==dfold?'selected':''}>${f}</option>`).join('')}</select></label><label style="margin:0">Link to project<select onchange="dp=this.value"><option value="">— none —</option>${S.projects.map(p=>`<option value="${p.id}" ${dp==p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><div style="align-self:flex-end"><button class="btn" onclick="$('#fu').click()">⬆ Batch upload</button> <button class="btn g" onclick="$('#fc').click()">📷 Scan</button></div></div><input id="fu" type="file" multiple hidden onchange="upl(this.files)"><input id="fc" type="file" accept="image/*" capture="environment" hidden onchange="upl(this.files)"><p class="mt" style="font-size:11px;margin-top:8px">Same file name in the same folder creates a new version. Only file details are stored in this browser.</p></div>
<div class="chips noprint">${['All',...FOLD].map(f=>`<span class="chip ${DF==f?'on':''}" onclick="DF='${f}';render()">${f}</span>`).join('')}</div><div class="tools noprint"><input placeholder="Search documents (indexed by name)" value="${esc(dq)}" oninput="dq=this.value;$('#dtb').innerHTML=docRows()"></div><div class="card"><div class="tw"><table class="tbl"><tr><th>Name</th><th>Folder</th><th>Project</th><th>Version</th><th>Size</th><th>By</th><th>Date</th><th></th></tr><tbody id="dtb">${docRows()}</tbody></table></div></div>`;
const docRows=()=>S.docs.filter(d=>(DF=='All'||d.f==DF)&&d.name.toLowerCase().includes(dq.toLowerCase())).map(d=>`<tr><td>📄 <b>${esc(d.name)}</b></td><td>${d.f}</td><td>${esc((P(d.pid)||{}).name||'—')}</td><td><span class="tag bl">v${d.v}</span></td><td>${d.size}</td><td>${esc(d.by)}</td><td>${d.date}</td><td>${user.role=='Field Worker'?'':`<button class="btn s d" onclick="S.docs=S.docs.filter(x=>x.id!=${d.id});save();render()">✕</button>`}</td></tr>`).join('')||'<tr><td colspan="8" class="mt">No documents.</td></tr>';
function upl(fs){[...fs].forEach(f=>{const ex=S.docs.find(d=>d.name==f.name&&d.f==dfold),sz=f.size>1e6?(f.size/1e6).toFixed(1)+' MB':Math.max(1,Math.round(f.size/1e3))+' KB';if(ex){ex.v++;ex.size=sz;ex.date=today();ex.by=user.name}else S.docs.push({id:nid(S.docs),name:f.name,f:dfold,pid:dp?+dp:0,v:1,size:sz,by:user.name,date:today()});log('Document uploaded: '+f.name)});save();render();toast(fs.length+' file(s) added')}

/* ================= COLLABORATION ================= */
V.col=()=>{const al=alerts();return`<div class="g2" style="grid-template-columns:2fr 1fr"><div class="card"><div class="chat"><div class="chs">${S.ch.map(c=>`<a class="${CH==c?'on':''}" onclick="CH='${c}';render()"># ${c}</a>`).join('')}<a onclick="addCh()" class="or">+ New channel</a></div><div><div class="msgs">${S.msgs.filter(m=>m.ch==CH).map(m=>`<div class="msg ${m.u==user.name?'me':''}"><small>${esc(m.u)} · ${m.d}</small>${esc(m.t)}</div>`).join('')||'<p class="mt">No messages yet.</p>'}</div><div class="row" style="flex-wrap:nowrap"><input id="mi" placeholder="Message #${CH}" onkeydown="if(event.key=='Enter')sendM()"><button class="btn" onclick="sendM()">Send</button></div></div></div></div>
<div><div class="card"><h3>Notification center</h3>${al.map(x=>`<div class="al ${x[0]}">${esc(x[1])}</div>`).join('')||'<p class="mt">No alerts</p>'}</div><div class="card"><h3>Progress tracking</h3>${gantt(S.projects.map(p=>({n:p.name+' '+p.progress+'%',s:p.start,e:p.end,done:p.status=='Completed'})))}<br><button class="btn g" onclick="summary()">Generate summary report</button></div></div></div>`};
function sendM(){const i=$('#mi'),t=i.value.trim();if(!t)return;S.msgs.push({ch:CH,u:user.name,t,d:new Date().toLocaleString()});save();render();$('#mi').focus()}
function addCh(){ask('New channel',[['n','Channel name','text','']],o=>{if(o.n&&!S.ch.includes(o.n)){S.ch.push(o.n);CH=o.n;save();render()}})}
function summary(){const t=`BUILDBETTER PROJECT SUMMARY – ${today()}\n`+S.projects.map(p=>`• ${p.name} (${p.status}, ${p.phase}) – ${p.progress}% complete, spent ${fmt(p.act)} of ${fmt(p.est)}`).join('\n')+`\n\nAlerts:\n`+(alerts().map(a=>'- '+a[1]).join('\n')||'- none');
 M(`<h3>Summary report</h3><textarea rows="12" id="sm">${esc(t)}</textarea><br><br><div class="row"><button class="btn" onclick="navigator.clipboard&&navigator.clipboard.writeText($('#sm').value);toast('Copied')">Copy</button><button class="btn g" onclick="dl('summary.txt',$('#sm').value,'text/plain')">Download</button><a class="btn g" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">Send via WhatsApp</a><button class="btn g" onclick="closeM()">Close</button></div>`)}

/* ================= SETTINGS (Currency + Rate Conversion) ================= */
const setS=(k,v)=>{S.set[k]=isNaN(v)||v===''||typeof v=='boolean'?v:(['cur','unit','bk','erp','theme'].includes(k)?v:+v);save();render()};
function changeCur(newSym){
 const oldRate=+S.set.rate||1;
 const info=CURRENCIES.find(c=>c.sym==newSym)||CURRENCIES[0];
 const newRate=info.rate||1;
 const ratio=newRate/oldRate;
 if(confirm(`Convert existing monetary values using rate ratio (${ratio.toFixed(4)}x)? Click Cancel to keep numbers as-is and only change symbol/rate.`)){
  S.projects.forEach(p=>{p.est=+(p.est*ratio).toFixed(2);p.act=+(p.act*ratio).toFixed(2);p.rev=+(p.rev*ratio).toFixed(2)});
  S.mat.forEach(m=>{m.price=+(m.price*ratio).toFixed(2)});
  S.exp.forEach(e=>{e.amt=+(e.amt*ratio).toFixed(2)});
  S.rq.forEach(r=>{r.cost=+(r.cost*ratio).toFixed(2)});
  S.trials.forEach(t=>{t.total=+(t.total*ratio).toFixed(2)});
  S.perf=S.perf.map(x=>+(x*ratio).toFixed(2));
 }
 S.set.cur=newSym;
 S.set.rate=newRate;
 save();
 render();
 toast(`Currency set to ${info.label}`)
}
function applyRate(){
 const r=+$('#curRateInput').value;
 if(!(r>0))return toast('Enter a valid positive rate');
 const oldRate=+S.set.rate||1;
 const ratio=r/oldRate;
 if(confirm(`Apply new rate (${r}) and scale existing monetary figures by ${ratio.toFixed(4)}x?`)){
  S.projects.forEach(p=>{p.est=+(p.est*ratio).toFixed(2);p.act=+(p.act*ratio).toFixed(2);p.rev=+(p.rev*ratio).toFixed(2)});
  S.mat.forEach(m=>{m.price=+(m.price*ratio).toFixed(2)});
  S.exp.forEach(e=>{e.amt=+(e.amt*ratio).toFixed(2)});
  S.rq.forEach(r=>{r.cost=+(r.cost*ratio).toFixed(2)});
  S.trials.forEach(t=>{t.total=+(t.total*ratio).toFixed(2)});
  S.perf=S.perf.map(x=>+(x*ratio).toFixed(2));
 }
 S.set.rate=r;
 save();
 render();
 toast('Currency rate updated')
}
V.set=()=>{const s=S.set,adm=user.role=='Administrator',ci=curInfo(s);
return`<div class="g2"><div class="card"><h3>Authentication</h3><p>Signed in as <b>${esc(user.name)}</b> (${user.role})</p><br><button class="btn d" onclick="signOut()">Sign out</button><p class="mt" style="font-size:11px;margin-top:8px">Sign out ends the session and clears cached data on this device. (Front-end demo login – no password server.)</p></div>
<div class="card"><h3>System preferences & currency</h3><label>Measurement standard<select onchange="setS('unit',this.value)">${['Metric','Imperial'].map(x=>`<option ${s.unit==x?'selected':''}>${x}</option>`).join('')}</select></label><label>Currency<select onchange="changeCur(this.value)">${CURRENCIES.map(c=>`<option value="${esc(c.sym)}" ${s.cur==c.sym?'selected':''}>${esc(c.label)}</option>`).join('')}</select></label><label>Rate per 1 USD ($)<div class="row" style="margin-top:4px"><input id="curRateInput" type="number" step="any" min="0.0001" value="${s.rate||ci.rate}" style="flex:1"><button class="btn g s" onclick="applyRate()">Update Rate</button></div></label><label>Default tax rate (%)<input type="number" step="any" value="${s.tax}" onchange="setS('tax',this.value)"></label></div>
<div class="card"><h3>Notification center</h3>${[['push','Instant push notifications'],['mail','Email digests'],['app','In-app banners']].map(([k,l])=>`<label style="color:var(--tx)"><input type="checkbox" ${s[k]?'checked':''} onchange="if('${k}'=='push'&&this.checked&&window.Notification)Notification.requestPermission();setS('${k}',this.checked?1:0)"> ${l}</label>`).join('')}<label>Budget variance alert threshold (%)<input type="number" value="${s.thr}" onchange="setS('thr',this.value)"></label></div>
<div class="card"><h3>Data governance & backup</h3><label>Automated backup schedule<select onchange="setS('bk',this.value)">${['Off','Daily','Weekly','Monthly'].map(x=>`<option ${s.bk==x?'selected':''}>${x}</option>`).join('')}</select></label><label>ERP / accounting integration URL<input value="${esc(s.erp)}" placeholder="https://erp.example.com/api" onchange="setS('erp',this.value)"></label><div class="row"><button class="btn" onclick="backup()">Backup now</button><button class="btn g" onclick="$('#rs').click()">Restore</button><button class="btn d" onclick="if(confirm('Reset all data to demo?')){S=DEF();save();render()}">Reset</button></div><input id="rs" type="file" accept=".json" hidden onchange="restore(this.files[0])"><p class="mt" style="font-size:11px;margin-top:8px">Last backup: ${s.lastbk||'never'}. Data stays in this browser; use HTTPS and server-side encryption when deploying.</p></div></div>
<div class="card"><h3>User permissions (RBAC)</h3>${adm?tbl(['User','Role','Access'],S.users.map((u,i)=>`<tr><td>${esc(u.name)}</td><td><select onchange="S.users[${i}].role=this.value;if(user.name=='${esc(u.name)}'){user.role=this.value;localStorage.setItem('bb_user',JSON.stringify(user))}save();render()">${ROLES.map(r=>`<option ${u.role==r?'selected':''}>${r}</option>`).join('')}</select></td><td class="mt">${u.role=='Field Worker'?'No cost / reporting access, cannot delete documents':'Full access'}</td></tr>`))+'<br><button class="btn" onclick="addUser()">+ Add user</button>':'<p class="mt">Only administrators can change roles.</p>'}</div>`};
function addUser(){ask('Add user',[['name','Name','text',''],['role','Role',ROLES,'Field Worker']],o=>{if(o.name){S.users.push(o);save();render()}})}
function backup(){S.set.lastbk=new Date().toLocaleString();save();dl('buildbetter-backup.json',JSON.stringify(S),'application/json');render()}
function restore(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{S=JSON.parse(r.result);save();render();toast('Restored')}catch(e){toast('Invalid backup file')}};r.readAsText(f)}

/* ================= HELP & SUPPORT ================= */
const KB=[['Add or update a material price','Materials → type a new value in the Unit price box. Totals use quantity × price and sum into Total Materials Cost.'],['Estimate concrete volume','Cost Estimation → enter length, width, height and number of elements.'],['Design a concrete mix','Enter grade, slump, aggregate size and exposure, then press Calculate Mix.'],['Read the cost variance report','Reporting → Cost variance shows budget, actual spend and the variance for each project.'],['Upload and version documents','Document Management → choose folder and project → Upload. Re-uploading a name creates a new version.'],['Change units, currency and tax','Settings → System preferences & currency.']];
const TUT=[['Add a material','mat',['Open Material Management','Press + Add material','Fill category, unit and price','Save, then type a quantity to see its total and grand total']],['Estimate volume','cost',['Open Cost Estimation','Enter L × W × H and number of elements','Press Calculate Mix','Review quantities and cost']],['Generate a report','rep',['Open Reporting & Analysis','Log site expenses if needed','Review variance and forecast','Export CSV or Print']]];
let kq='',chatLog=[['bot','Hi! Ask me about materials, mix design, reports, currency or the calculator.']];
V.help=()=>`<div class="g2"><div class="card"><h3>Knowledge base</h3><input placeholder="Search articles" value="${esc(kq)}" oninput="kq=this.value;$('#kb').innerHTML=kbList()"><div id="kb" style="margin-top:10px">${kbList()}</div></div>
<div class="card"><h3>Live chat</h3><div class="msgs" id="cm" style="height:200px">${chatLog.map(([w,t])=>`<div class="msg ${w=='me'?'me':''}">${esc(t)}</div>`).join('')}</div><div class="row" style="flex-wrap:nowrap"><input id="ci" placeholder="Type your question…" onkeydown="if(event.key=='Enter')chat()"><button class="btn" onclick="chat()">Send</button></div></div>
<div class="card"><h3>Submit a ticket</h3><div class="fg"><label>Subject<input id="t_s"></label><label>Severity<select id="t_v"><option>Low</option><option selected>Medium</option><option>High</option><option>Critical</option></select></label></div><label>Details<textarea id="t_d" rows="3"></textarea></label><label>Screenshot / log (optional)<input type="file" id="t_f"></label><button class="btn" onclick="ticket()">Submit</button><br><br>${tbl(['#','Subject','Severity','Routed to','Status'],S.tix.map(t=>`<tr><td>${t.id}</td><td>${esc(t.s)}</td><td>${t.v}</td><td>${t.tier}</td><td><span class="tag wr">Open</span></td></tr>`))}</div>
<div class="card"><h3>User tutorials</h3>${TUT.map((t,i)=>`<p><button class="btn g s" onclick="tut(${i})">▶ ${t[0]}</button></p>`).join('')}</div></div>`;
const kbList=()=>KB.filter(a=>(a[0]+a[1]).toLowerCase().includes(kq.toLowerCase())).map(a=>`<p><b>${a[0]}</b><br><span class="mt">${a[1]}</span></p>`).join('')||'<p class="mt">No articles match.</p>';
function chat(){const i=$('#ci'),q=i.value.trim();if(!q)return;chatLog.push(['me',q]);const l=q.toLowerCase(),r=[['price|material|stock|total','Open Material Management and edit unit price or quantity; row totals and Total Materials Cost update automatically.'],['mix|concrete|volume|estimate','Open Cost Estimation, enter dimensions and mix inputs, then press Calculate Mix.'],['report|variance|profit','Reporting & Analysis shows cost variance, consumption and a profit forecast.'],['document|upload|version|scan','Document Management → pick a folder → Upload or Scan.'],['tax|currency|rate|taka','Settings → System preferences & currency lets you choose Taka (৳) or other currencies and set conversion rates.'],['calc|calculator','Click the 🧮 Calc button in the top bar or Dashboard Quick actions to open the built-in calculator.']].find(x=>new RegExp(x[0]).test(l));
 if(r)chatLog.push(['bot',r[1]]);else{S.tix.push({id:nid(S.tix),s:'Chat: '+q.slice(0,50),v:'Medium',tier:'Technical tier 2'});save();chatLog.push(['bot','I have escalated this to a human operator and opened a ticket.'])}render()}
function ticket(){const s=$('#t_s').value.trim(),v=$('#t_v').value,d=$('#t_d').value;if(!s)return toast('Add a subject');const f=$('#t_f').files[0];S.tix.push({id:nid(S.tix),s,v,d,file:f?f.name:'',tier:v=='Critical'||v=='High'?'Technical tier 2 (priority)':'Support tier 1'});log('Ticket submitted: '+s);save();render();toast('Ticket submitted & triaged')}
function tut(i){const t=TUT[i];M(`<h3>${t[0]}</h3><ol style="padding-left:18px;line-height:2">${t[2].map(x=>`<li>${x}</li>`).join('')}</ol><br><div class="row"><button class="btn" onclick="closeM();go('${t[1]}')">Go to module</button><button class="btn g" onclick="closeM()">Close</button></div>`)}

/* ---------- start ---------- */
if(S.set.bk!='Off'&&S.set.lastbk){const d=(Date.now()-new Date(S.set.lastbk))/864e5;if(d>({Daily:1,Weekly:7,Monthly:30}[S.set.bk]||1e9))setTimeout(()=>toast('Backup due – Settings → Backup now'),1500)}
render();
