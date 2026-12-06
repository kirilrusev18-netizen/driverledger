# Renders the animated story slides for video-5 (needs Pillow + ffmpeg)
import subprocess, math, sys
from PIL import Image, ImageDraw, ImageFont
W,H,FPS=1080,1920,30
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
EMO='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
G=(46,204,113); WH=(255,255,255); DIM=(150,160,170)
ef=ImageFont.truetype(EMO,109)
def emoji(ch):
    im=Image.new('RGBA',(160,160),(0,0,0,0)); ImageDraw.Draw(im).text((10,10),ch,font=ef,embedded_color=True)
    return im.crop(im.getbbox())
def bg():
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    for y in range(H):
        t=y/H; c=(int(14-6*t),int(18-8*t),int(38-28*t)); d.line([(0,y),(W,y)],fill=c)
    return im
BG=bg()
def ease(x): x=max(0,min(1,x)); return 1-(1-x)**3
def pop(x):  # overshoot pop
    x=max(0,min(1,x)); return 1+0.15*math.sin(x*math.pi) if x<1 else 1
def slide(name, secs, emojis, lines):
    """emojis: [(char, start_s, x_center)], lines: [(parts,size,start_s)]"""
    n=int(secs*FPS); ems=[(emoji(c),s,x) for c,s,x in emojis]
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-crf','18','-pix_fmt','yuv420p',name],stdin=subprocess.PIPE)
    for i in range(n):
        t=i/FPS; im=BG.copy(); d=ImageDraw.Draw(im,'RGBA')
        z=1+0.03*t/secs  # slow drift glow
        d.ellipse([W/2-500*z,560-500*z,W/2+500*z,560+500*z],fill=(46,204,113,10))
        for e,s,x in ems:
            k=ease((t-s)/0.35)
            if k<=0: continue
            sz=int(320*k*pop((t-s)/0.5)); 
            if sz<4: continue
            r=e.resize((sz,int(sz*e.height/e.width)),Image.LANCZOS)
            im.paste(r,(int(x-r.width/2),int(560-r.height/2)),r)
        y=900
        for parts,size,s in lines:
            f=ImageFont.truetype(B,size); k=ease((t-s)/0.4); h=size*1.25
            if k>0:
                tw=sum(d.textlength(a,font=f) for a,_ in parts); x=(W-tw)/2; dy=(1-k)*40
                for a,c in parts:
                    d.text((x,y+dy),a,font=f,fill=c+(int(255*k),)); x+=d.textlength(a,font=f)
            y+=h
        p.stdin.write(im.tobytes())
    p.stdin.close(); p.wait()
slide('s1.mp4',3.0,[('🚗',0,400),('🌙',0.15,690)],[
    ([('POV:',G)],56,0),([('10 hours of deliveries...',WH)],66,0.1),
    ([('...and you ',WH),('STILL',G)],78,1.3),([('have to do your tax',WH)],78,1.45)])
slide('s2.mp4',2.7,[('💷',0,540)],[
    ([('Earned ',WH),('£140',G),(' today',WH)],80,0),
    ([('but how much is',DIM)],70,1.0),([('REALLY',G),(' mine?',WH)],90,1.15)])
slide('s3.mp4',2.7,[('⛽',0,270),('🅿️',0.35,540),('🧾',0.7,810)],[
    ([('Fuel. Parking.',WH)],84,0.1),([('Receipts everywhere...',WH)],76,0.8)])
slide('s4.mp4',2.4,[('😴',0,540)],[
    ([('Tax pot ',WH),('sorted.',G)],90,0.1),([('Now... bed.',WH)],90,0.9)])
