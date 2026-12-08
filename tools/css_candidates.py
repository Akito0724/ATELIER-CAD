"""Write candidate spans for css_reduce.js.  mode: paper-rules | important | rules
   paper-rules: whole rules that only apply in one theme   important: each '!important'   rules: every rule"""
import re,sys,json
mode,out=sys.argv[1],sys.argv[2]
html=open('dist/app/app/index.html').read()
css=re.search(r'<style>(.*?)</style>',html,re.S).group(1)
UNSAFE=re.compile(r':hover|:focus|:active|:checked|:disabled|::-webkit|\[hidden\]|:invalid|::placeholder|@keyframes')
INLINE_PROPS={'top','left','right','bottom','inset','width','height','min-width','min-height','max-width','max-height','transform','z-index','position','margin','display','opacity','background','cursor'}
spans=[]
for m in re.finditer(r'([^{}]+)\{([^{}]*)\}',css):
    sel=m.group(1);a=m.start(1)+len(sel)-len(sel.lstrip());body=m.group(2)
    if sel.strip().startswith('@') or 'keyframes' in sel or UNSAFE.search(sel): continue
    if mode=='paper-rules':
        if re.match(r'\s*:root\[data-theme="?paper"?\]\s+\S',sel) and 'color-scheme' not in body: spans.append([a,m.end(),sel.strip()[:60]])
    elif mode=='rules':
        if ':root' in sel and '--' in body: continue  # token definitions
        spans.append([a,m.end(),sel.strip()[:60]])
    elif mode=='important':
        bstart=m.start(2)
        for d in re.finditer(r'([\w-]+)\s*:[^;{}]*?(\s*!important)',body):
            if d.group(1) in INLINE_PROPS: continue
            spans.append([bstart+d.start(2),bstart+d.end(2),sel.strip()[:40]+' '+d.group(1)])
json.dump({'css':css,'spans':spans},open(out,'w'))
print(mode,len(spans),'candidates')
