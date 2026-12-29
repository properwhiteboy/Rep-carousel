"""Crops the library images these formats use into this folder. Run: python3 prep.py"""
import os
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));LIB=os.path.join(HERE,'..','..','library')
M=dict(pu='push-up',df='db-fly',bb='barbell-bench-press',de='decline-bench-press',**{'in':'incline-db-press'},cf='cable-fly',one='rep-one-finger',up='rep-thumbs-up',
dr='single-arm-db-row',sc='seated-cable-row',cs='chest-supported-machine-row',ir='inverted-row',sq='back-squat',dl='conventional-deadlift',br='barbell-bent-over-row',lp='leg-press',
side='rep-side-pose',two='rep-two-fingers-box',le='leg-extension',ht='hip-thrust',lc='seated-leg-curl',cr='standing-calf-raise',lat='lat-pulldown',lr='lateral-raise',bc='barbell-curl',cr2='crunch',clip='rep-clipboard')
key=lambda n:n.lower().split('.')[0].replace(' ','')
files={}
for f in sorted(os.listdir(LIB),key=lambda f:os.path.getsize(os.path.join(LIB,f))):files[key(f)]=f
for out,name in M.items():
    im=Image.open(os.path.join(LIB,files[name])).convert('RGBA')
    im=im.crop(im.getchannel('A').point(lambda v:255*(v>12)).getbbox());im.thumbnail((1000,1200));im.save(os.path.join(HERE,out+'.png'))
print(len(M),'images ready')
