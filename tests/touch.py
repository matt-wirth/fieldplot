"""Verify the offline UAT file using Chromium's touch input at phone dimensions."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"), args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path(os.getenv("UAT_FILE",root / "Fieldplot-UAT.html")).resolve().as_uri())
    page.context.set_offline(True)
    canvas = page.locator("#plot canvas")
    panel = page.get_by_role("region", name="Pinned selection")
    readout = panel.locator("output")
    def tap(x, y):
        canvas.tap(position={"x": x, "y": y})
    def dims():
        return canvas.evaluate("(c)=>[c.clientWidth,c.clientHeight]")
    def example(name):
        page.get_by_role("button", name=name, exact=True).tap()
        page.wait_for_function("document.querySelector('#plot canvas') && document.querySelector('#metrics').textContent!=='Preparing…'")
    def legend(name):
        return page.locator("#legend").get_by_role("button", name=name, exact=True)
    def verify_focus(name):
        key = legend(name)
        before = canvas.screenshot()
        key.tap()
        assert key.get_attribute("aria-pressed") == "true"
        assert before != canvas.screenshot(), name
        key.tap()
        assert key.get_attribute("aria-pressed") == "false"
    assert "0.2.7" in page.locator("header").inner_text()
    # Click-only activation, as delivered by some embedded viewers.
    canvas.evaluate("""c=>{const r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+100,clientY:r.top+60}))}""")
    assert " · y " in readout.inner_text()
    page.get_by_role("button", name="Clear pinned selection").tap()
    # Record before release, then cancel the gesture. The plot keeps its dimensions.
    box=canvas.bounding_box(); session=page.context.new_cdp_session(page)
    w,h=dims()
    session.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":box["x"]+w/2,"y":box["y"]+h-10}]})
    first=readout.inner_text()
    assert first.startswith("x = ") and dims()==[w,h]
    session.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]})
    assert readout.inner_text()==first
    page.get_by_role("button",name="Clear pinned selection").tap()
    # A small horizontal finger movement is still a tap.
    box=canvas.bounding_box(); session=page.context.new_cdp_session(page)
    xx,yy=box["x"]+120,box["y"]+100
    for typ,pts in [("touchStart",[{"x":xx,"y":yy}]),("touchMove",[{"x":xx+10,"y":yy}]),("touchEnd",[])]:
        session.send("Input.dispatchTouchEvent",{"type":typ,"touchPoints":pts})
    assert " · y " in readout.inner_text()
    page.get_by_role("button", name="Clear pinned selection").tap()
    w,h=dims()
    tap(48+(w-64)*.5,h-12)
    text=readout.inner_text()
    assert text.startswith("x = ") and "y = " in text
    assert float(text.splitlines()[1].split(" = ")[1]) > 30
    page.locator("h1").tap()
    assert readout.inner_text()==text
    w,h=dims()
    tap(30,h-28-(h-43)*.5)
    assert "x = " in readout.inner_text() and "," in readout.inner_text()
    tap(120,100)
    assert " · y " in readout.inner_text()
    page.get_by_role("button", name="Clear pinned selection").tap()
    assert not panel.is_visible()
    example("Energy mix")
    w,h=dims();tap(w/2+30,h/2)
    assert "Solar" in readout.inner_text()
    def pie_alpha(angle):
        return canvas.evaluate("""(c,a)=>{const r=Math.min(c.width,c.height)*.23;return c.getContext('2d').getImageData(c.width/2+r*Math.cos(a),c.height/2+r*Math.sin(a),1,1).data[3]}""",angle)
    assert legend("Solar").get_attribute("aria-pressed")=="true"
    assert pie_alpha(0)==255 and 152<=pie_alpha(1.85)<=154
    def inside_chart():
        box=canvas.bounding_box();tip=panel.bounding_box()
        assert tip and box and all(tip[k]>=box[k]-1 and tip[k]+tip[size]<=box[k]+box[size]+1 for k,size in [("x","width"),("y","height")])
    inside_chart()
    # Suppress compatibility clicks for this tap. Touchend must select the slice.
    page.evaluate("""()=>document.addEventListener('click',e=>{if(e.target.closest('#legend'))e.stopImmediatePropagation()},{capture:true,once:true})""")
    legend("Wind").locator("i").tap()
    page.wait_for_function("document.querySelector('#legend button[aria-pressed=true]')?.textContent==='Wind'")
    assert "Wind · 28 (28.0%)" in readout.inner_text()
    inside_chart()
    # Leaving the chart or moving a mouse over a different slice preserves the pin.
    page.mouse.move(1,1)
    box=canvas.bounding_box();page.mouse.move(box["x"]+w*.7,box["y"]+h*.5)
    assert readout.inner_text()=="Wind · 28 (28.0%)" and panel.is_visible()
    page.wait_for_timeout(200)
    assert 152<=pie_alpha(0)<=154 and pie_alpha(1.85)==255
    legend("Wind").tap()
    page.wait_for_timeout(150)
    assert pie_alpha(0)==255 and not panel.is_visible()
    # With no pin, a mouse hover previews a slice before clicking.
    box=canvas.bounding_box()
    page.mouse.move(box["x"]+.7*w,box["y"]+.5*h)
    hover=page.locator("#plot canvas").locator("..").locator(":scope > output")
    assert hover.is_visible() and "Solar" in hover.inner_text()
    page.mouse.click(box["x"]+.7*w,box["y"]+.5*h)
    page.mouse.move(1,1)
    assert panel.is_visible() and "Solar" in readout.inner_text()
    # A hit beyond the original pie radius is inside its enlarged geometry.
    page.get_by_role("button",name="Zoom in",exact=True).tap()
    w,h=dims();tap(w/2,h-3)
    assert "Wind · 28" in readout.inner_text()
    page.get_by_role("button",name="Reset zoom").tap()
    example("Area ratio")
    verify_focus("Wind")
    legend("Wind").tap();w,h=dims();tap(48+.4*(w-64),h-10)
    assert "Wind upper edge" in readout.inner_text() and "Solar" not in readout.inner_text()
    page.get_by_role("button",name="Zoom in",exact=True).tap()
    tap(48+.5*(w-64),h-10)
    inspected=readout.inner_text().splitlines()
    at=float(inspected[0].split(" = ")[1])
    assert 21<at<23 and inspected[1].startswith("Wind upper edge = "),inspected
    import math
    def wind_edge(i):
        raw=[math.floor(10.5+8*math.sin(i/(6+k)+k*2)) for k in range(3)]
        return sum(raw[:2])/sum(raw)
    i=math.floor(at)
    assert abs(float(inspected[1].split(" = ")[1])-((1-at+i)*wind_edge(i)+(at-i)*wind_edge(i+1)))<.0001
    example("Layered basin")
    verify_focus("Clay")
    w,h=dims();tap(w/2,h/2)
    assert panel.is_visible()
    text=readout.inner_text()
    marker=page.locator('[aria-label="Selected 3D point"]')
    assert marker.is_visible()
    def marker_xy():
        return marker.evaluate("m=>[parseFloat(m.style.left),parseFloat(m.style.top)]")
    first_marker=marker_xy()
    # A real touch drag orbits and leaves the prior readout intact.
    box=canvas.bounding_box()
    session=page.context.new_cdp_session(page)
    x,y=box["x"]+w/2,box["y"]+h/2
    for kind,points in [("touchStart",[{"x":x,"y":y}]),("touchMove",[{"x":x+45,"y":y+18}]),("touchEnd",[])]:
        session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
    assert readout.inner_text()==text
    page.wait_for_function("(old)=>{const m=document.querySelector('[aria-label=\"Selected 3D point\"]');return Math.abs(parseFloat(m.style.left)-old[0])+Math.abs(parseFloat(m.style.top)-old[1])>1}",arg=first_marker)
    before_zoom=marker_xy()
    page.get_by_role("button",name="Zoom in",exact=True).tap()
    page.wait_for_timeout(100)
    assert readout.inner_text()==text and page.locator("#zoom-level").inner_text()=="150%", (readout.inner_text(),text,page.locator("#zoom-level").inner_text())
    after_zoom=marker_xy()
    for old,new in zip(before_zoom,after_zoom):
        assert abs((old-50)*1.5-(new-50))<.08
    page.get_by_role("button",name="Reset zoom").tap()
    # A two-finger spread must zoom the chart without clearing the selected point.
    for kind,d in [("touchStart",20),("touchMove",40),("touchEnd",0)]:
        pts=[{"x":x-d,"y":y,"id":1},{"x":x+d,"y":y,"id":2}] if d else []
        session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":pts})
    assert page.locator("#zoom-level").inner_text()=="200%" and readout.inner_text()==text
    page.get_by_role("button",name="Clear pinned selection").tap()
    assert not marker.is_visible()
    example("Fine-line relief")
    assert page.locator("#surface-color").input_value()=="elevation"
    assert float(page.locator("#height-min").inner_text())<0<float(page.locator("#height-max").inner_text())
    w,h=dims();tap(w/2,h/2)
    assert marker.is_visible() and panel.is_visible()
    pinned=readout.inner_text()
    colored=canvas.screenshot()
    page.locator("#surface-color").select_option("monochrome")
    assert page.locator("#elevation-key").is_hidden()
    assert canvas.screenshot()!=colored and readout.inner_text()==pinned
    page.locator("#surface-color").select_option("elevation")
    assert page.locator("#elevation-key").is_visible() and marker.is_visible()
    example("Daily signal")
    w,h=dims()
    page.get_by_role("button",name="Zoom in",exact=True).tap()
    tap(48,h-10)
    assert abs(float(readout.inner_text().splitlines()[0][4:])-23/6)<.02
    page.get_by_role("button",name="Reset zoom").tap()
    tap(48,h-10)
    assert readout.inner_text().splitlines()[0]=="x = 0"
    assert "Pinned · " in page.locator("#trace").text_content()
    example("Palette cycle")
    swatches=page.locator('#legend i').evaluate_all("(els)=>els.map(el=>el.style.backgroundColor)")
    assert len(set(swatches))==5 and swatches[:2]==swatches[5:]
    legend("F").tap()
    assert legend("A").get_attribute("aria-pressed")=="false"
    assert legend("F").get_attribute("aria-pressed")=="true" and readout.inner_text().startswith("F ·")
    def slice_pixel(index):
        return canvas.evaluate("""(c,i)=>{const a=(i+.5)*2*Math.PI/7-Math.PI/2,r=.25*Math.min(c.width,c.height);return [...c.getContext('2d').getImageData(c.width/2+r*Math.cos(a),c.height/2+r*Math.sin(a),1,1).data]}""",index)
    assert slice_pixel(5)==[114,203,183,255] and 152<=slice_pixel(0)[3]<=154
    assert page.locator("#plot canvas").evaluate("c=>getComputedStyle(c.parentElement).backgroundColor")=="rgb(24, 38, 45)"
    example("Observed and forecast")
    w,h=dims()
    tap(48+(w-64)*3/7,h/2)
    assert [line.split() for line in readout.inner_text().splitlines()]==[["x","4"],["Observed","27"],["Forecast","24","[21,","27]"]], readout.inner_text()
    legend("Forecast").tap()
    assert legend("Forecast").get_attribute("aria-pressed")=="true"
    example("Contour relief")
    page.locator("#legend button").nth(3).tap()
    assert "Elevation" in readout.inner_text()
    example("Balance changes")
    legend("Decrease").tap()
    assert "Returns" in readout.inner_text() and "total 100" in readout.inner_text()
    assert not errors,errors
    print("Passed offline phone touch interactions: line, axes, pie, area, volume, legend toggles, pinning, clear, orbit")
    browser.close()
