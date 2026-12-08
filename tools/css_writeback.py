"""Write a reduced combined stylesheet back into src/styles/{legacy,shell}.css (split at the shell marker)."""
import sys
css=open(sys.argv[1]).read()
mark='/* ===== v0.61 application shell'
i=css.index(mark)
leg,sh=css[:i],css[i:]
assert leg.startswith('\n') or True
open('src/styles/legacy.css','w').write(leg.lstrip('\n').rstrip('\n')+'\n')
open('src/styles/shell.css','w').write(sh.rstrip('\n')+'\n')
