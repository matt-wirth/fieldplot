"""Start node serve.mjs, then run with Playwright for Python and Chromium."""
import gzip,json,os,platform,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport={'width':1100,'height':750},device_scale_factor=1)
 errors=[]
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.goto('http://localhost:8080')
 page.wait_for_function("document.querySelector('#metrics').textContent.includes('vertices')")
 paths=page.evaluate("performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname)")
 assert not set(paths).intersection({'/dist/spatial.js','/dist/flat.js','/dist/marks.js','/dist/marks-data.js','/dist/multi-line.js','/dist/legacy-figure.js'})
 for i in range(7):
  page.locator('nav button').nth(i).click()
  page.wait_for_function("document.querySelector('#plot canvas')?.width>0 && !['Preparing…',''].includes(document.querySelector('#metrics').textContent)")
  assert page.locator('#plot canvas').count()==1
 page.locator('nav button').nth(4).click()
 page.locator('#slice').fill('50')
 page.locator('#mode').select_option('ratio')
 page.wait_for_function("document.querySelector('#metrics').textContent.includes('triangles')")
 page.locator('nav button').first.click()
 result=page.evaluate("""async()=>{
 const {mount,graph}=await import('/dist/graph.js'),{cases}=await import('/cases.js');
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0 auto auto 0;width:640px;height:400px;background:white;z-index:10';document.body.append(host);
 const raf=()=>new Promise(requestAnimationFrame),results=[];
 const percentile=(v,p)=>v.slice().sort((a,b)=>a-b)[Math.ceil(p*v.length)-1];
 let vendor='';const checks=[];
 for(const [id,detail] of [[0,160],[1,160],[2,160],[3,160],[4,160],[4,512],[5,160],[6,160]]){
 const spec=cases[id].make(detail),start=performance.now(),h=await mount(host,spec),canvas=host.querySelector('canvas'),spatial=!!h.orbit,gl=spatial?canvas.getContext('webgl2'):null;
 function probe(){if(gl){const out=new Uint8Array(4);gl.readPixels(320,200,1,1,gl.RGBA,gl.UNSIGNED_BYTE,out);return out[3]}else{const bytes=canvas.getContext('2d').getImageData(0,0,640,400).data;return bytes.some((v,k)=>k%4===3&&v>0)}}
 await raf();if(!probe()&&id!==6)throw Error('Blank '+id);
 const first=performance.now()-start,entry={case:cases[id].name,detail,firstMs:first,...h.stats};
 if(gl){const ext=gl.getExtension('WEBGL_debug_renderer_info');if(ext)vendor=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
 if(h.setSection&&spec.kind==='volume'){h.setSection(.65);await raf();probe();h.setSection(1);await raf();probe()}
 const uploads=h.stats.uploads;let times=[],last=0,normal=[];
 for(let k=0;k<34;k++){h.orbit(.012,0);const stamp=await raf();if(k>=4)normal.push(stamp-last);last=stamp}
 entry.normalP50Ms=percentile(normal,.5);entry.normalP95Ms=percentile(normal,.95);
 last=0;
 for(let k=0;k<34;k++){h.orbit(.021,0);await raf();probe();const now=performance.now();if(k>=4)times.push(now-last);last=now}
 if(uploads!==h.stats.uploads)throw Error('Orbit uploaded buffers');
 const t=performance.now();let hits=0;for(let k=0;k<50;k++)if(h.pick(220+4*k,200))hits++;
 if(!hits)throw Error('No picks');Object.assign(entry,{p50Ms:percentile(times,.5),p95Ms:percentile(times,.95),meanPickMs:(performance.now()-t)/50,pickHits:hits,orbitUploads:h.stats.uploads-uploads});
 if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
 }else{canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:320,clientY:id===2?220:199}));if(!host.querySelector('output').textContent)throw Error('No 2D inspection '+id)}
 const idle=h.stats.frames;await raf();await raf();if(idle!==h.stats.frames)throw Error('Idle redraw');h.dispose();if(host.childElementCount)throw Error('Disposal failed');results.push(entry)}
 const line=await mount(host,graph.line([1,10,100],{y:{scale:'log'}}));await raf();line.dispose();
 let rejected=false;try{await mount(host,graph.line([1,0],{y:{scale:'log'}}))}catch{rejected=true}if(!rejected)throw Error('Invalid log domain');
 const area=await mount(host,graph.area({series:[{name:'A',values:[1,0,1]},{name:'B',values:[1,0,1]}]},{mode:'ratio'}));await raf();if(host.querySelector('canvas').getContext('2d').getImageData(336,100,1,1).data[3])throw Error('Zero-total gap filled');area.dispose();
 const simple=await mount(host,graph.volume({series:[{name:'A',values:[[1,1],[1,1]]},{name:'B',values:[[3,3],[3,3]]}]}));await raf();
 let top=false,side=false;for(let y=100;y<300;y+=5)for(let x=180;x<460;x+=5){const v=simple.pick(x,y);if(v.includes('A  1.00  (25.0%)')&&v.includes('B  3.00'))top=true;if(v.includes('B  3.00')&&!v.includes('A  1.00'))side=true}
 if(!top||!side)throw Error('Incorrect top/wall values');simple.dispose();
 const handles=[];for(let i=0;i<30;i++){const node=document.createElement('div');node.style.height='60px';host.append(node);handles.push(await mount(node,i%10===0?graph.volume([[1,2],[2,1]]):graph.line([i,2,1])))}
 await raf();await raf();const count=handles.reduce((s,h)=>s+h.stats.frames,0);await raf();await raf();if(count!==handles.reduce((s,h)=>s+h.stats.frames,0))throw Error('Thread idle redraw');handles.forEach(h=>h.dispose());if(host.querySelector('canvas'))throw Error('Thread disposal');
 host.remove();return {renderer:vendor,viewport:'640 x 400, DPR 1',samples:30,results};
 }""")
 # Each discrete chart must expose a visible, pinnable mark at display coordinates.
 page.evaluate("""async()=>{
   const {graph,mount}=await import('/dist/graph.js'), {cases}=await import('/cases.js');
   const host=document.createElement('div');
   host.style.cssText='width:440px;height:250px'; document.body.append(host);
   const frame=()=>new Promise(requestAnimationFrame);
   for(const sample of cases){
     const spec=sample.make();
     if(['pie','line','area','volume','wireframe'].includes(spec.kind))continue;
     const chart=await mount(host,spec); await frame();
     let hit;
     for(let y=36;y<222&&!hit;y+=5)for(let x=54;x<414;x+=5){
       const value=chart.pick(x,y);
       // Synthetic mouse events round client coordinates. Pick inside a face.
       if(value && [[-1,-1],[-1,1],[1,-1],[1,1]].every(([dx,dy])=>chart.pick(x+dx,y+dy)===value)){
         hit={x,y,value};break;
       }
     }
     if(!hit)throw Error('Missing mark: '+spec.kind);
     const canvas=host.querySelector('canvas'), rect=canvas.getBoundingClientRect();
     canvas.dispatchEvent(new MouseEvent('click',{clientX:rect.left+hit.x,clientY:rect.top+hit.y}));
     if(host.querySelector('section output').textContent!==hit.value)throw Error('Incorrect pin: '+spec.kind);
     chart.orbit?.(.3,.1);chart.setZoom(1.5);await frame();
     const frames=chart.stats.frames;await frame();if(chart.stats.frames!==frames)throw Error('Idle redraw: '+spec.kind);
     chart.dispose();if(host.childElementCount)throw Error('Disposal: '+spec.kind);
   }
   host.remove();
 }""")
 # Inspect the isolated spike in the rendered pixels, above both normal waves.
 page.locator('nav button').nth(5).click()
 page.wait_for_function("document.querySelector('#metrics').textContent.includes('vertices')")
 assert page.evaluate('''()=>{const c=document.querySelector('#plot canvas'),px=Math.round(48+.51000051*(c.width-64));const d=c.getContext('2d').getImageData(px-2,20,5,10).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>80&&d[i]<50&&d[i+1]>70)return true;return false}''')
 # Run the offline deliverable from a file URL with network access disabled.
 page.goto((root/'Fieldplot-UAT.html').as_uri())
 page.context.set_offline(True)
 page.locator('nav button').nth(4).click()
 page.wait_for_function("document.querySelector('#metrics').textContent.includes('triangles')")
 page.locator('#slice').fill('52')
 page.locator('#bench').click()
 page.wait_for_function("document.querySelector('#result').textContent.includes('p95')",timeout=120000)
 page.screenshot(path='/tmp/fieldplot-gallery.png')
 assert not errors,errors
 result.update(browser=browser.version,machine=platform.machine(),lineGzipBytes=sum(len(gzip.compress((root/'dist'/f).read_bytes(),mtime=0)) for f in ['graph.js','core.js','line.js','intercepts.js','zoom.js']),initialModules=[p for p in paths if p.startswith('/dist')])
 (root/'benchmarks.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result,indent=2))
