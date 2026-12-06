from PIL import Image, ImageDraw, ImageFont
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
W,H=1080,1920; BG=(9,11,11); G=(46,204,113); WH=(255,255,255)
def make(name, lines, top=440):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for y in range(top+40):  # solid then fade to clear
        a=255 if y<top else int(255*(1-(y-top)/40))
        d.line([(0,y),(W,y)],fill=BG+(a,))
    heights=[]
    for parts,size in lines:
        f=ImageFont.truetype(B,size); heights.append(size*1.18)
    y=(top-sum(heights))/2+10
    for (parts,size),h in zip(lines,heights):
        f=ImageFont.truetype(B,size)
        tw=sum(d.textlength(t,font=f) for t,_ in parts); x=(W-tw)/2
        for t,c in parts:
            d.text((x,y),t,font=f,fill=c,stroke_width=0); x+=d.textlength(t,font=f)
        y+=h
    im.save(name)
make('o1.png',[([('DELIVERY DRIVERS:',G)],54),([('This is your ',WH),('REAL',G)],92),([('pay after fuel',WH)],92)])
make('o2.png',[([('Which app pays',WH)],86),([('you ',WH),('BEST',G),(' per hour?',WH)],86)])
make('o3.png',[([('Know your ',WH),('tax bill',G)],86),([('before January',WH)],86)])
make('o4.png',[([('Find ',WH),('food',G),(', ',WH),('toilets',G)],84),([('& ',WH),('parking',G),(' near you',WH)],84)])
