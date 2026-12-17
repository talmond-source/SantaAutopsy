import sys
import os
src=os.path.dirname(os.path.abspath(__file__))+'/'
shell=open(src+'shell.html').read()
css=open(src+'style.css').read()
js='\n'.join(open(src+f).read() for f in ['art.js','data.js','engine.js'])
out=shell.replace('/*CSS*/',css).replace('/*JS*/',js)
open(sys.argv[1],'w').write(out)
print(len(out))
