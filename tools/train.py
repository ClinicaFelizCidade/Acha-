"""Local corpus builder. Run from the project root with private scratch as argument."""
import sqlite3,os,sys,hashlib,json,pathlib,re,unicodedata
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import Normalizer

root=pathlib.Path(sys.argv[1])
catalog=[r for r in json.load(open('data/drive.json',encoding='utf8')) if r['title'].lower().endswith('.pdf')]
tmp='data/corpus.tmp'
if os.path.exists(tmp):os.remove(tmp)
db=sqlite3.connect(tmp)
db.executescript("""
CREATE TABLE docs(key TEXT PRIMARY KEY,sha TEXT,n INT);
CREATE TABLE sheets(id INTEGER PRIMARY KEY,doc TEXT,p INT,mode TEXT,body TEXT,vec BLOB, UNIQUE(doc,p));
CREATE VIRTUAL TABLE terms USING fts5(body,content='sheets',content_rowid='id',tokenize='unicode61 remove_diacritics 2');
CREATE TABLE vocabulary(word TEXT PRIMARY KEY, idf REAL, vec BLOB);
""")
def flat(t):
 return ''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c))
texts=[]
for i,r in enumerate(catalog):
 f=root/(str(i)+'.pdf.json')
 if not f.exists(): continue
 d=json.load(f.open(encoding='utf8'))
 key=hashlib.sha256(r['url'].encode()).hexdigest()
 db.execute('INSERT INTO docs VALUES(?,?,?)',(key,d['hash'],len(d['pages'])))
 for j,(text,mode) in enumerate(d['pages']):
  if mode=='pendente':
   fp=root/f'{i}.pdf.{j}.ocr'
   if fp.exists():
    extra=fp.read_text(encoding='utf8')
    if len(extra)>len(text):text,mode=extra,'OCR'
    elif text:mode='texto curto'
    else:mode='sem texto'
  text=text.strip().replace(chr(0),'')
  db.execute('INSERT INTO sheets(doc,p,mode,body) VALUES(?,?,?,?)',(key,j+1,mode,text))
  texts.append(flat(text))
db.execute("INSERT INTO terms(terms) VALUES('rebuild')")
db.commit()
tf=TfidfVectorizer(min_df=2,max_df=.7,max_features=18000,sublinear_tf=True,token_pattern=r'(?u)\b[a-z0-9]{3,}\b',dtype=np.float32)
X=tf.fit_transform(texts)
svd=TruncatedSVD(n_components=min(96,X.shape[1]-1,X.shape[0]-1),random_state=42,n_iter=6)
vectors=normalize(svd.fit_transform(X))
for i,v in enumerate(vectors):db.execute('UPDATE sheets SET vec=? WHERE id=?',(v.astype('<f4').tobytes(),i+1))
for i,w in enumerate(tf.get_feature_names_out()):db.execute('INSERT INTO vocabulary VALUES(?,?,?)',(w,float(tf.idf_[i]),svd.components_[:,i].astype('<f4').tobytes()))
db.commit()
print(db.execute('SELECT count(*) FROM docs').fetchone(),db.execute('SELECT mode,count(*) FROM sheets GROUP BY mode').fetchall(),X.shape,vectors.shape,db.execute('PRAGMA quick_check').fetchone())
db.close()
os.replace(tmp,'data/corpus.sqlite')
