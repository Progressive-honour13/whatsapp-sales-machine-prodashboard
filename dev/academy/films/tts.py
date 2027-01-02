import json,os,sys,soundfile as sf,numpy as np
from kokoro_onnx import Kokoro
k=Kokoro('kf.onnx','v.bin')
for x in json.load(open('beats.json')):
    for j,b in enumerate(x['beats']):
        f=f"wav/{x['id']}-{j:02d}.wav"
        if os.path.exists(f) and '--all' not in sys.argv: continue
        s,r=k.create(b['say'],voice='am_michael',speed=1.0,lang='en-us');sf.write(f+'.tmp.wav',s,r);os.rename(f+'.tmp.wav',f)
    print(x['id'],flush=True)
print('DONE')
