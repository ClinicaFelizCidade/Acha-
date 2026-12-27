"""Offline page extraction. Input is a private numbered directory as in README."""
from pathlib import Path
import os,sys
os.chdir(sys.argv[1])
os.environ['OMP_THREAD_LIMIT']='1'
import fitz,os,subprocess,glob,json,time,concurrent.futures as cf,hashlib
def extract(f):
 try:
  key=hashlib.sha256()
  with open(f,'rb') as src:
   for block in iter(lambda:src.read(1048576),b''):key.update(block)
  with fitz.open(f) as d:
   assert not d.needs_pass
   pages=[]
   for p in d:
    try:
     s=p.get_text(sort=True).strip()
     pages.append([s,'texto' if len(s)>75 else 'pendente'])
    except:pages.append(['','pendente'])
   json.dump(dict(hash=key.hexdigest(),pages=pages),open(f+'.json.tmp','w'),ensure_ascii=False)
   os.replace(f+'.json.tmp',f+'.json')
   return [(f,i) for i,x in enumerate(pages) if x[1]=='pendente']
 except:open(f+'.problem','w').close();return []
def ocr(job):
 f,i=job;out=f+'.'+str(i)+'.ocr'
 if os.path.exists(out):return
 try:
  with fitz.open(f) as d:
   p=d[i];mat=fitz.Matrix(1580/max(p.rect.width,p.rect.height),1580/max(p.rect.width,p.rect.height))
   pix=p.get_pixmap(matrix=mat,colorspace=fitz.csGRAY)
   t=subprocess.run(['tesseract','stdin','stdout','--tessdata-dir','.','-l','por'],input=pix.tobytes('png'),capture_output=True,timeout=40,check=True).stdout.decode().strip()
   open(out+'.tmp','w').write(t);os.replace(out+'.tmp',out)
 except:pass
if __name__=='__main__':
 with cf.ThreadPoolExecutor(max_workers=3) as workers:
  for f in sorted(glob.glob('*.pdf')):
   for job in extract(f): workers.submit(ocr,job)
