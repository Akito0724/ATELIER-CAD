"""Round the fractional pixel sizes left over from an old 0.9x scale conversion (5.76px, 8.64px ...) to whole pixels.
Values below 2px become 1px or 2px (never 0); exact halves are kept."""
import re,sys
def r(m):
    v=float(m.group(1))
    if v*2==round(v*2): return m.group(0)        # 4.5px, 0.5px stay
    n=max(1,round(v)) if v>=0.75 else 0.5
    return f'{n:g}px'
for f in ['src/styles/legacy.css','src/styles/shell.css']:
    s=open(f).read();s2,c=re.subn(r'(?<![\w.#-])(\d+\.\d+)px',r,s);open(f,'w').write(s2);print(f,c)
