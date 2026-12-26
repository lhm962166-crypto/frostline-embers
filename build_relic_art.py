"""Build original transparent pixel-art relic sprites for the game."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math, random, re, hashlib

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "relic-art"
SLOTS = ("flower", "feather", "hourglass", "cup", "crown")
# Body, accent, fittings; five distinct object designs per set.
DESIGNS = """
adventurer|e2aa40 77a657 b58242|daisy eagle watch goblet band
lucky|64b478 f0d249 c7d6df|clover eagle hourglass mug tiara
medic|e6e7cb 6f9a75 977159|lotus owl watch flask scarf
sojourner|de9266 7698b3 c49750|daisy long crystal goblet wreath
brave|bb8b48 8dba6d e4cf93|medal eagle hourglass stonecup laurels
guardian|6b9bb7 9ec9d5 71859b|brooch badge clock flask band
miracle|5897c4 d9e5e5 d3b75c|bluebell swallow hourglass teacup earrings
berserker|b63f4b 723a44 a1a5af|rose ragged watch bonecup demon
martial|b93f42 e4b488 7d4d37|peony eagle waterclock bowl scarf
instructor|c98564 e2cd8e 98704d|daisy quill watch teacup cap
gambler|874d9d e6c15f a27046|rose quill watch dice earrings
exile|7da3b7 e4d9be 9e8e78|bluebell ragged watch goblet band
scholar|827b51 d8d5bb ad9b76|bookmark quill clock ink glasses
ward-fire|d44536 f29a52 d9ad69|none none none none firecrest
ward-water|398ac5 b9e7f0 c8d4db|none none none none watercrest
ward-lightning|8f67c8 dcb7f3 d9af79|none none none none thundercrest
ward-ice|85d6df e6f7ee c5d7e7|none none none none frostcrest
gladiator|bd596d f3cd7a d6a652|rose eagle watch amphora helmet
wanderer|7187be ecd5a5 dcb779|lily arrow watch flask top_hat
blizzard|76b5da e2f9f9 a1c6dc|iceflower icewing hourglass bonecup furhat
thundersoother|a27fbc e4bc71 c5a16b|lily long watch goblet tiara
lavawalker|dc7f47 f0bf65 92564d|flame flamewing hourglass amphora diadem
maiden|df97af f2e8d8 d6b88a|peony swan hourglass teacup bonnet
viridescent|70ab75 f4e5ba b49b66|wildflower arrow compass flask hunterhat
thundering|9980ce e3d0fa b6a3d4|orchid long watch horn diadem
flame|c83734 f4a84b 6c3c49|flame flamewing hourglass flask witchhat
noblesse|395da5 f2dc8c c9d5eb|lily eagle watch urn masquerade
bloodstained|525565 d9d7ce b69b89|metalrose ragged hourglass goblet helmet
petra|b28f49 70bfcb c5a46a|crystalflower crystalwing sundial stonecup stonecrown
bolide|ba586d 77b7ae d6bc8e|festival swan hourglass orb foxmask
depth|bf8358 447b9b d6aa6b|brooch long compass goblet sailor
tenacity|c3974b 653e47 e8cd89|medal eagle sundial ritualcup helmet
pale|98a8cb f1eee8 7b849d|metalrose owl watch goblet mask
shimenawa|c8546c f4d4a4 b19259|knot arrow hourglass lantern foxmask
emblem|ab545b 7182a5 d3b268|guardplate arrow lantern urn samurai
husk|ba773b ebbe83 7b5b3b|festival long sundial gourd strawhat
clam|8ac8cb f6dce3 e2d2bd|shellflower coral shell cage shellcrown
vermillion|c3644a 82b3a0 d5a36d|lotus crystalwing watch ritualcup demon
echoes|71b59c dce9a9 c1a36a|jade leaf jadeclock bowl jadecrown
deepwood|5d9841 c7df8a a08f5c|wildflower leaf sundial stonecup hunterhat
gilded|d4a34a a95e35 f3deb2|metalrose wing hourglass goblet diadem
desert|c49b4e 459c9d ead2a4|sun wing gear urn desertcrown
paradise|8c63ba e2a6ce d7c3ec|orchid crystalwing crystal bottle crystalcrown
nymph|37ad9b 8dd1ed bba764|daisy wand clock teacup monocle
vourukasha|6fb9a0 ea98a7 f0cc93|lotus swan hourglass goblet jadecrown
hunter|3f8087 d3e1d6 bc9c6c|brooch quill watch tankard mask
troupe|c5a05b 6e4d43 edd1a6|medal wing clock goblet top_hat
song|dbc68d e8eef7 c2a35e|lily swan bell goblet tiara
whisper|7099a8 e2c47a b2a292|daisy quill hourglass ink bonnet
harmonic|587eac d8d4e5 bd955d|orchid wing gear amphora mask
reverie|6c8051 d99e55 c8b17f|wildflower leaf sundial ritualcup desertcrown
scroll|b38746 64bda6 e5c076|medal badge sundial horn tribal
obsidian|4e4e72 e5ad5d 8275a4|crystalflower crystalwing crystal stonecup tribal
oath|4b687d be8790 e3d8b5|lanternflower long bell horn helmet
gallery|7198b7 d3e4f2 9eacd5|iceflower icewing clock urn tiara
sky|474b80 ab97cf e4ca8d|star ragged bell amphora crystalcrown
moonweaver|6c89b8 f2dff1 c1c4de|crystalflower swan hourglass cage ritual
dawn|8199bd e3c494 d4cfeb|moonflower wing clock ritualcup tiara
windday|78a9a1 ddcc8c b2c39f|wildflower swan sundial teacup wreath
heavens|aff0d9 88a2cc d7ead9|star crystalwing crystal orb jadecrown
shadow|735b8d 99b9d5 cbd1da|knot quill clock goblet talisman
scarlet|ad4655 d1c4b1 b5a7a1|medal eagle watch goblet helmet
forgeheart|bc7849 b5d5dd b19b80|gearflower badge gear tankard samurai
legacy|83a9c7 f0e7d0 b2cedf|iceflower long sundial goblet diadem
skyward|5ead9e f3cc8a c4b9a0|jade swan waterclock bowl jadecrown
"""

N = 72
INK = (24,19,30,255)
BAYER2 = ((0.0, 0.5), (0.75, 0.25))
def rgb(s): return tuple(int(s[i:i+2],16) for i in (0,2,4))
def blend(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a[:3],b[:3]))
def shade(c,t): return blend(c,(14,12,28) if t<0 else (255,248,224),abs(t))
def points(p): return [(round(x),round(y)) for x,y in p]
def ellipse(cx,cy,rx,ry,n=36):
    return [(cx+rx*math.cos(i*math.tau/n),cy+ry*math.sin(i*math.tau/n)) for i in range(n)]
def diamond(x,y,w,h): return [(x,y-h),(x+w,y),(x,y+h),(x-w,y)]
def transform(p,x,y,ang=0):
    co,si=math.cos(ang),math.sin(ang)
    return [(x+px*co-py*si,y+px*si+py*co) for px,py in p]

class Artist:
    def __init__(self,key,colors,form):
        self.key=key
        self.form=form
        self.c,self.a,self.m=(rgb(x) for x in colors)
        self.r=random.Random(int(hashlib.sha256(key.encode()).hexdigest()[:12],16))
        self.v=self.r.randrange(4)
        self.im=Image.new("RGBA",(N,N))
    def shape(self,p,c,outline=2,metal=False):
        mask=Image.new("L",(N,N))
        ImageDraw.Draw(mask).polygon(points(p),fill=255)
        bbox=mask.getbbox()
        if not bbox:return
        if outline:
            # Crisp 1px pixel-art outline tinted toward the material's darkest tone.
            ring_r=1 if outline<=2 else 2
            edge_mask=mask.filter(ImageFilter.MaxFilter(ring_r*2+1))
            edge_col=(*blend(INK[:3],shade(c,-.78),.35),255)
            self.im.paste(edge_col,(0,0),edge_mask)
        x0,y0,x1,y1=bbox
        skin=Image.new("RGBA",(N,N));px=skin.load();mp=mask.load()
        w=max(1,x1-x0);h=max(1,y1-y0)
        ramp=[shade(c,t) for t in (-.56,-.34,-.12,.06,.24,.44,.64)]
        for y in range(y0,y1):
            for x in range(x0,x1):
                if not mp[x,y]:continue
                nx=(x-x0)/w;ny=(y-y0)/h
                # Directional top-left key light + subtle cylindrical/spherical curvature.
                f=0.92-(nx*.52+ny*.46)+math.sin(nx*math.pi)*.10
                if metal:
                    # Dual metallic specular bands + sharper contrast.
                    band1=max(0,.22-abs((nx*.75+ny*.25)-.26)*1.1)
                    band2=max(0,.10-abs((nx*.75+ny*.25)-.68)*.9)
                    f+=band1+band2
                # Edge bevel & ambient occlusion detection on the 1px inner border.
                in_tl=(x>0 and y>0 and mp[x-1,y] and mp[x,y-1])
                in_br=(x<N-1 and y<N-1 and mp[x+1,y] and mp[x,y+1])
                if not in_tl and in_br:
                    f+=0.26 if metal else 0.18
                elif not in_br and in_tl:
                    f-=0.24
                # Ordered 2x2 Bayer dithering for authentic pixel-art shading transitions.
                dither=(BAYER2[y&1][x&1]-0.375)*0.12
                k=max(0,min(6,int((f+dither)*6.5)))
                px[x,y]=(*ramp[k],255)
        self.im.alpha_composite(skin)
    def ell(self,x,y,rx,ry,c,o=2,metal=False):
        self.shape(ellipse(x,y,rx,ry),c,o,metal)
    def line(self,p,c,w=1):
        ImageDraw.Draw(self.im).line(points(p),fill=(*c[:3],255),width=w,joint="curve")
    def block(self,x,y,w,h,c):
        ImageDraw.Draw(self.im).rectangle((round(x),round(y),round(x+w-1),round(y+h-1)),fill=(*c[:3],255))
    def gem(self,x,y,w=6,h=8,c=None):
        c=c or self.a
        # Multi-faceted jewel cut with dark bezel, specular crown, and deep base facet.
        self.shape(diamond(x,y,w,h),shade(c,-.12),1,True)
        self.shape([(x,y-h+1),(x-w+1,y),(x-1,y)],shade(c,.45),0)
        self.shape([(x,y-h+1),(x+w-1,y),(x,y-1)],shade(c,.18),0)
        self.shape([(x,y+1),(x+w-1,y),(x,y+h-1)],shade(c,-.38),0)
        if w>=4 and h>=5:
            tw=max(1,round(w*.45));th=max(1,round(h*.45))
            self.shape(diamond(x,y,tw,th),shade(c,.28),0)
        self.block(x-max(1,w//3),y-max(1,h//2),max(1,w//4),max(1,h//4),shade(c,.82))
    def ring(self,x,y,rx,ry,c):
        self.ell(x,y,rx,ry,c,1,True)
        self.ell(x,y,max(1,rx-4),max(1,ry-4),shade(c,-.58),1)
    def carve(self,x,y,c=None):
        c=c or self.m
        self.line([(x-6,y+3),(x-3,y),(x,y+2),(x+3,y),(x+6,y+3)],shade(c,-.36),2)
        self.line([(x-5,y+1),(x-3,y-1),(x,y),(x+3,y-1),(x+5,y+1)],shade(c,.55),1)
    def scint(self,x,y,c=(255,244,208)):
        self.block(x,y-3,1,7,c);self.block(x-3,y,7,1,c);self.block(x-1,y-1,3,3,(255,255,245))
    def ornament(self,x,y,w=7,h=9):
        # Small inlays are chosen from several decorative families, independently of the silhouette.
        c,a,m=self.c,self.a,self.m
        if self.v==0:
            self.gem(x,y,w,h,a)
        elif self.v==1:
            self.ell(x,y,w,h,m,1,True)
            self.ell(x,y,w-3,h-3,a,1,True)
            self.line([(x-w+4,y-2),(x-1,y-h+3)],shade(a,.72),2)
        elif self.v==2:
            for j in range(4):
                self.shape(transform([(0,1),(-3,-3),(0,-h),(3,-3)],x,y,j*math.pi/2),a,1,True)
            self.ell(x,y,2,2,m,1,True)
        else:
            self.shape([(x-w,y-h+2),(x,y-h),(x+w,y-h+2),(x+w-2,y+3),(x,y+h),(x-w+2,y+3)],m,1,True)
            self.shape([(x-3,y-4),(x+3,y-4),(x+3,y+3),(x,y+5),(x-3,y+3)],a,0)
            self.block(x-2,y-3,2,2,shade(a,.7))
    def finish(self):
        part=self.im.crop(self.im.getbbox())
        scale=min(64/part.width,64/part.height)
        if scale<1:part=part.resize((round(part.width*scale),round(part.height*scale)),Image.Resampling.NEAREST)
        result=Image.new("RGBA",(N,N))
        result.alpha_composite(part,((N-part.width)//2,(N-part.height)//2))
        return result.resize((144,144),Image.Resampling.NEAREST)
    def flower(self):
        f=self.form;c,a,m=self.c,self.a,self.m
        if f=="bookmark":
            self.shape([(18,9),(47,7),(52,15),(50,59),(37,64),(31,52),(20,63)],c)
            self.shape([(23,15),(43,13),(46,21),(44,51),(35,45),(26,50)],a,1)
            self.gem(34,31,8,11,m);self.line([(22,12),(21,54)],shade(m,.48),2)
            self.shape([(39,5),(49,5),(53,12),(47,15)],m,1,True)
            return
        if f in ("medal","brooch","guardplate","sun","gearflower","lanternflower"):
            if f=="medal":
                self.shape([(18,8),(29,12),(43,7),(53,9),(49,32),(36,44),(23,32)],a)
                self.shape([(25,38),(14,62),(27,57),(32,63),(37,40)],a,1)
                self.shape([(39,40),(45,63),(52,55),(61,61),(50,40)],c,1)
            else:
                self.shape([(12,29),(7,42),(24,49),(36,42),(48,51),(66,48),(60,31),(45,32),(36,23)],a)
            if f=="guardplate":
                self.shape([(36,7),(58,20),(55,46),(36,60),(14,46),(13,20)],m,2,True)
                self.gem(36,32,14,16,c);self.carve(36,49,a)
            elif f=="lanternflower":
                self.shape([(27,10),(45,10),(49,17),(44,22),(48,53),(38,62),(18,53),(23,22),(20,17)],m,2,True)
                self.shape([(28,26),(42,26),(43,47),(35,54),(25,47)],a,1)
                self.gem(34,38,7,12,c)
            else:
                count=12 if f=="gearflower" else 8 if f=="sun" else 6
                star=[]
                for i in range(count*2):
                    radius=24 if i%2==0 else 18
                    ang=i*math.pi/count-math.pi/2
                    star.append((36+math.cos(ang)*radius,36+math.sin(ang)*radius))
                self.shape(star,m,2,True);self.ring(36,36,17,17,c)
                self.gem(36,36,9,11,a);self.carve(36,53,m)
            return
        if f=="knot":
            for ang in (0,math.pi/2,math.pi,math.pi*1.5):
                self.shape(transform([(0,0),(9,-13),(21,-20),(29,-13),(25,-4),(11,5)],36,29,ang),c)
                self.line(transform([(9,-7),(19,-15),(24,-12)],36,29,ang),shade(c,.56),2)
            self.shape([(29,34),(23,63),(34,54),(40,63),(43,35)],a)
            self.gem(36,29,8,8,m);return
        if f in ("iceflower","crystalflower","jade","star","moonflower","metalrose"):
            count=5 if f=="jade" else 6 if f in ("iceflower","crystalflower") else 7
            for i in range(count):
                ang=i*math.tau/count+self.v*.12
                dl=25+self.r.randrange(-3,4)
                petal=[(0,1),(-7,-6),(-9,-dl+7),(-2,-dl),(6,-dl+7),(9,-10)]
                self.shape(transform(petal,36,34,ang),c if i%2 else a,2,True)
                self.line(transform([(-6,-7),(-5,-dl+10),(-1,-dl+3)],36,34,ang),shade(c,.65),1)
            self.gem(36,34,11,13,a if f!="jade" else m)
            if f=="moonflower":self.ell(35,56,10,5,m,1,True)
            self.scint(54,13,shade(a,.55));return
        if f=="shellflower":
            for i in range(7):
                ang=(i-3)*.44
                self.shape(transform([(0,10),(-10,-9),(-11,-19),(-6,-26),(3,-28),(10,-20),(11,-9)],36,37,ang),c if i%2 else a,1)
                self.line(transform([(-3,4),(-5,-15),(0,-23)],36,37,ang),shade(a,.54),2)
            self.ell(36,41,10,9,a,2,True);self.gem(36,41,5,6,m);return
        if f=="clover":
            for i in range(4):
                ang=i*math.pi/2+math.pi/4
                self.shape(transform([(0,1),(-10,-8),(-12,-18),(-4,-25),(0,-21),(5,-25),(13,-18),(11,-8)],36,34,ang),c)
                self.line(transform([(0,-2),(-3,-15)],36,34,ang),shade(c,.62),2)
            self.shape([(32,35),(38,38),(43,60),(37,64),(34,45)],m,1)
            self.gem(36,35,5,5,a);return
        # Organic blooms, with tailored petals, foliage and bloom layers.
        params={"daisy":(9,22,6),"wildflower":(5,23,10),"rose":(6,21,12),
                "peony":(8,22,11),"lily":(5,27,9),"lotus":(7,24,9),
                "orchid":(5,25,12),"bluebell":(5,25,8),"festival":(7,22,8),"flame":(6,28,7)}
        count,radius,width=params[f]
        cx,cy=35,31 if f in ("lily","lotus","flame") else 34
        if f!="flame":
            foliage=blend(c,(63,126,77),.63)
            for ang in (-2.0,2.2,3.15):
                self.shape(transform([(0,0),(-9,-6),(-13,-17),(1,-25),(10,-17),(9,-7)],cx,cy+8,ang),foliage)
                self.line(transform([(0,-3),(0,-20)],cx,cy+8,ang),shade(foliage,.46),2)
        for i in range(count):
            ang=i*math.tau/count+self.v*.27
            length=radius+self.r.randrange(-3,4);w=width+self.r.randrange(-1,3)
            if f in ("lily","flame","lotus"):
                petal=[(-3,4),(-w,-8),(-w,-length+9),(-3,-length),(3,-length+6),(w,-length+8),(w-2,-8)]
            elif f=="bluebell":
                petal=[(-3,4),(-w,-6),(-w,-length+8),(-w+2,-length),(2,-length-2),(w,-length+3),(w,-9)]
            else:
                petal=[(-3,3),(-w,-9),(-w-1,-length+8),(-w+3,-length),(3,-length-2),(w,-length+5),(w+2,-length+11),(w-2,-6)]
            color=c if i%3 else blend(c,a,.32)
            self.shape(transform(petal,cx,cy,ang),color,1 if f in ("daisy","peony") else 2)
            self.line(transform([(-w+2,-length+9),(-w+4,-length+3),(0,-length+1)],cx,cy,ang),shade(color,.55),2)
            self.line(transform([(1,-5),(1,-length+9)],cx,cy,ang),shade(color,-.29),1)
        if f in ("rose","peony","festival","lotus"):
            for i in range(5):
                self.shape(transform([(-3,3),(-7,-6),(-6,-13),(3,-16),(8,-10),(5,-4)],cx,cy,i*math.tau/5+.35),blend(c,a,.29),1)
        self.ell(cx,cy,7 if f=="daisy" else 8,7,a,1,True)
        for i in range(6):
            ang=i*math.tau/6
            self.block(cx+3*math.cos(ang),cy+3*math.sin(ang),2,2,shade(m,.44))
        if f in ("festival","lily","orchid"):
            self.shape([(cx-7,cy+7),(cx-17,cy+25),(cx-6,cy+19),(cx+1,cy+28),(cx+5,cy+9)],a,1)
            self.gem(cx+5,cy+12,4,5,m)

    def feather(self):
        f=self.form;c,a,m=self.c,self.a,self.m
        if f=="badge":
            self.shape([(12,17),(28,8),(44,12),(59,24),(59,45),(36,62),(13,46)],m,2,True)
            self.gem(36,34,17,20,c);self.carve(36,50,a)
            self.shape([(25,11),(36,4),(47,11),(36,19)],a,1);return
        if f=="leaf":
            for j in range(3):
                x=32+j*7;y=40-j*10;ang=.80+j*.37
                self.shape(transform([(0,10),(-11,-4),(-15,-18),(-4,-25),(8,-20),(14,-11),(8,2)],x,y,ang),c if j%2 else a)
                self.line(transform([(0,8),(0,-19)],x,y,ang),shade(m,.3),2)
            self.line([(15,62),(46,17)],shade(m,.25),3);return
        if f=="coral":
            self.shape([(23,60),(31,49),(24,33),(14,23),(18,17),(25,22),(33,34),(33,14),(40,8),(44,14),(41,33),(54,21),(60,25),(57,35),(44,45),(39,60)],c)
            for x,y in [(18,24),(38,13),(57,28),(32,42),(40,48)]:
                self.ell(x,y,4,4,a,1);self.block(x-2,y-2,2,2,shade(a,.7))
            return
        if f in ("arrow","wand"):
            self.shape([(10,59),(20,54),(53,14),(58,17),(25,59),(14,65)],m,2,True)
            if f=="wand":self.gem(51,16,12,13,a)
            else:self.shape([(47,18),(48,8),(63,5),(62,18),(54,27)],a,1,True)
            for q in (-1,1):
                self.shape(transform([(0,0),(q*13,-3),(q*15,-17),(q*6,-12),(0,-11)],26,49,.67),c,1)
            self.gem(29,42,5,7,a);return
        if f in ("crystalwing","icewing","flamewing","wing"):
            for j in range(4):
                ang=.37+j*.25;length=33-j*4
                pp=[(0,9),(-9,2),(-10,-length+9),(0,-length),(9,-length+10),(7,-2)]
                if f=="flamewing":pp=[(0,10),(-9,0),(-6,-length+6),(1,-length),(4,-length+11),(11,-length+6),(9,-3)]
                self.shape(transform(pp,24+j*8,47-j*6,ang),blend(c,a,j/5),2,f!="flamewing")
                self.line(transform([(-6,0),(-5,-length+10),(0,-length+3)],24+j*8,47-j*6,ang),shade(a,.6),2)
            self.shape([(12,60),(21,49),(52,15),(55,18),(26,53),(18,64)],m,1,True)
            self.gem(26,48,5,7,a);return
        width={"eagle":15,"owl":17,"swallow":10,"swan":16,"ragged":12,"long":11,"quill":13}[f]
        length=49 if f in ("long","quill","swallow") else 44
        angle=.65+self.v*.075;center=(35,31)
        left=[(0,-length/2-5),(-width*.65,-length/2),(-width,-length/4)]
        right=[(width*.5,-length/2),(width*.92,-length/4)]
        for j in range(5):
            y=-length/4+j*length*.17
            left.extend([(-width*(1-j*.085),y),(-width*(.67-j*.065),y+4)])
            if f=="ragged":left.append((-width*(1-j*.07),y+6))
            right.extend([(width*(.95-j*.09),y),(width*(.62-j*.055),y+4)])
        self.shape(transform(left+[(0,length/2+4)]+list(reversed(right)),*center,angle),c)
        for j in range(6):
            y=-length/2+7+j*6;w=width*(1-j*.08)
            self.shape(transform([(-2,y+8),(-w,y-3),(-w+2,y+1),(-1,y+11)],*center,angle),shade(c,-.34),0)
            self.line(transform([(2,y+9),(w-2,y+1)],*center,angle),shade(blend(c,a,.24),.43),2)
        self.line(transform([(0,32),(0,-length/2)],*center,angle),shade(m,-.38),4)
        self.line(transform([(-1,31),(-1,-length/2+3)],*center,angle),shade(a,.65),2)
        if f=="quill":self.gem(18,55,4,6,m)
        if f=="owl":
            for j in range(3):
                x,y=transform([(-5,-10+j*10)],*center,angle)[0]
                self.ell(x,y,2.5,3.5,shade(c,-.48),0)

    def clockface(self,x,y,r,kind):
        c,a,m=self.c,self.a,self.m
        self.ring(x,y,r,r,m)
        self.ell(x,y,r-5,r-5,blend(a,(242,224,185),.47),0,True)
        for j in range(12):
            ang=j*math.tau/12
            self.line([(x+math.cos(ang)*(r-9),y+math.sin(ang)*(r-9)),(x+math.cos(ang)*(r-6),y+math.sin(ang)*(r-6))],shade(c,-.4),2)
        if kind=="compass":
            self.shape([(x,y-r+7),(x+5,y+3),(x,y+r-7),(x-5,y-3)],c,1,True)
            self.shape([(x,y-r+7),(x,y+1),(x-5,y-3)],a,0)
        elif kind=="sundial":
            self.shape([(x-6,y+6),(x+7,y-13),(x+8,y+5)],c,1,True)
        else:
            ang=.7+self.v*.6
            self.line([(x+math.sin(ang)*11,y-math.cos(ang)*11),(x,y),(x-8,y-6)],shade(c,-.44),3)
            self.line([(x,y),(x-2,y+10)],c,1)
        self.ell(x,y,3,3,m,1,True)
        self.line([(x-r+4,y-7),(x-r+6,y-13),(x-7,y-r+3)],shade(m,.62),2)

    def timepiece(self):
        f=self.form;c,a,m=self.c,self.a,self.m
        if f in ("watch","compass","clock","sundial","jadeclock","gear"):
            if f=="watch":
                self.ring(36,10,6,6,m)
                for j in range(3):self.ell(45+j*4,9+j*4,2,3,m,1,True)
                self.clockface(34,37,25,"watch")
                self.gem(36,58,6,5,a)
            elif f=="clock":
                self.shape([(14,58),(16,25),(24,12),(36,8),(48,12),(55,25),(57,58)],c)
                self.shape([(10,57),(60,57),(62,63),(9,63)],m,2,True)
                self.clockface(36,34,22,"watch")
                self.gem(36,57,5,5,a)
            elif f=="gear":
                pts=[]
                for j in range(32):
                    ang=j*math.tau/32;rr=29 if j%4 in (1,2) else 24
                    pts.append((36+rr*math.cos(ang),35+rr*math.sin(ang)))
                self.shape(pts,m,2,True)
                self.clockface(36,35,20,"compass")
                self.gem(36,35,6,6,a)
            else:
                self.shape([(36,5),(58,14),(64,36),(58,57),(36,66),(14,57),(8,36),(14,14)],c,2,True)
                self.clockface(36,35,24,"sundial" if f=="sundial" else "compass")
                for x,y in [(36,10),(60,35),(36,60),(11,35)]:self.gem(x,y,3,4,a)
            return
        if f=="shell":
            self.shape([(14,21),(26,10),(42,8),(57,18),(63,37),(50,56),(35,63),(21,56),(9,40)],c)
            for j in range(8):
                ang=j*math.tau/8
                self.line([(36,35),(36+math.cos(ang)*23,35+math.sin(ang)*24)],shade(a,.21),3)
            self.ell(36,34,10,10,a,1,True);self.gem(36,34,5,7,m);return
        if f in ("crystal","lantern"):
            self.shape([(36,6),(51,17),(55,46),(40,61),(23,54),(16,37),(20,17)],m,2,True)
            self.gem(35,33,17,24,c)
            self.shape([(21,17),(16,24),(13,47),(23,55),(28,51),(21,44),(23,26)],a,1)
            self.shape([(50,14),(55,20),(60,43),(50,55),(44,51),(53,43),(50,27)],a,1)
            self.gem(36,58,5,6,m);return
        if f=="bell":
            self.ring(36,10,6,6,m)
            self.shape([(22,15),(49,15),(53,22),(53,36),(59,48),(62,53),(58,59),(14,59),(10,53),(16,46),(19,36),(18,22)],c,2,True)
            self.shape([(14,50),(58,50),(62,55),(57,61),(15,61),(10,55)],m,1,True)
            self.ell(36,61,5,4,a,1,True)
            self.gem(36,30,7,11,a);self.carve(36,46,m);return
        # Sand and water clocks use actual glass/body silhouettes.
        wide=3+self.v
        self.shape([(18-wide,9),(54+wide,9),(52,18),(44,28),(38,34),(44,43),(53,51),(56,62),(16,62),(19,51),(28,43),(34,34),(28,28),(20,18)],m,2,True)
        self.shape([(20,16),(52,16),(46,24),(39,30),(36,35),(40,40),(48,49),(51,56),(21,56),(24,49),(32,40),(36,35),(32,30),(26,24)],blend(a,(136,190,193),.35),1)
        self.shape([(22,18),(50,18),(43,25),(36,31),(29,25)],c,0)
        self.shape([(23,54),(49,54),(43,48),(37,42),(34,46),(28,51)],c,0)
        self.block(35,32,2,10,shade(c,.42))
        self.line([(25,21),(28,25),(31,28)],shade(a,.75),2)
        self.line([(45,47),(48,51),(48,54)],shade(a,.64),1)
        if f=="waterclock":
            for x in (16,55):
                self.shape([(x-2,18),(x+2,18),(x+2,53),(x-2,53)],c,1,True)
        for y in (8,56):
            self.shape([(13-wide,y+2),(20,y),(52,y),(58+wide,y+2),(55+wide,y+8),(17-wide,y+8)],m,2,True)
            self.line([(19-wide,y+2),(51+wide,y+2)],shade(m,.58),2)
            self.gem(36,y+4,5,4,a)

    def vessel(self):
        f=self.form;c,a,m=self.c,self.a,self.m
        if f=="orb":
            self.ell(36,37,25,25,m,2,True);self.ell(36,36,20,20,c,1,True)
            self.gem(36,36,13,15,a);self.scint(23,19);return
        if f=="horn":
            self.shape([(8,16),(21,11),(26,17),(28,25),(37,35),(49,39),(60,36),(63,39),(56,52),(44,59),(30,56),(19,45),(14,30)],c)
            self.shape([(8,13),(21,8),(29,13),(29,20),(14,25),(8,22)],m,1,True)
            self.line([(22,28),(31,42),(43,47),(54,45)],shade(a,.47),4)
            self.gem(37,47,5,8,m);return
        if f=="cage":
            self.ring(36,9,6,5,m)
            self.ell(36,36,23,26,c);self.ell(36,36,17,21,shade(c,-.46),1)
            self.ell(36,37,12,12,a,1,True)
            for x in (19,28,44,53):
                self.line([(36,12),(x,25),(x,46),(36,60)],shade(m,-.36),4)
                self.line([(36,12),(x-1,26),(x-1,46),(36,60)],shade(m,.35),2)
            self.shape([(14,51),(58,51),(56,59),(16,59)],m,1,True);return
        if f in ("flask","bottle","gourd","lantern","ink","urn","amphora"):
            if f=="gourd":
                self.ell(34,26,13,15,c)
                self.ell(37,47,21,18,c)
                self.shape([(26,32),(44,32),(48,37),(24,37)],m,1,True)
                self.shape([(30,10),(39,9),(41,16),(29,17)],a,1,True)
                self.gem(37,49,8,10,a);self.carve(37,57,m);return
            neck={"flask":10,"bottle":8,"ink":13,"urn":17,"amphora":12,"lantern":15}[f]
            broad=25 if f in ("urn","amphora") else 22 if f in ("flask","lantern") else 19
            top=15 if f!="ink" else 23
            base=[(36-neck,top),(36+neck,top),(36+neck-2,top+11),(36+broad,top+20),(36+broad,51),(48,61),(24,61),(36-broad,51),(36-broad,top+20),(36-neck+2,top+11)]
            if f=="ink":
                base=[(22,25),(50,25),(60,38),(57,58),(48,63),(23,63),(15,56),(13,37)]
            self.shape(base,c,2,True)
            if f in ("urn","amphora"):
                for side in (-1,1):
                    x=36+side*20
                    self.shape([(x,22),(x+side*7,18),(x+side*12,23),(x+side*13,36),(x+side*3,43),(x,38),(x+side*9,34),(x+side*7,25),(x,28)],m,1,True)
            self.shape([(36-neck-2,top-6),(36+neck+2,top-6),(36+neck+4,top),(36-neck-4,top)],m,2,True)
            self.shape([(23,56),(49,56),(52,62),(20,62)],m,1,True)
            self.line([(20,35),(22,28),(27,25)],shade(c,.66),3)
            self.ornament(36,43,8,10);self.carve(36,54,m)
            if f in ("urn","amphora"):
                for side in (-1,1):
                    self.line([(36+side*11,35),(36+side*15,39),(36+side*13,49)],shade(m,.30),2)
            elif f=="bottle":
                self.line([(26,24),(24,32),(23,42)],shade(a,.48),2)
            elif f=="ink":
                self.line([(20,46),(23,56),(31,58)],shade(a,.38),2)
            return
        if f in ("teacup","bowl","mug","tankard","dice","stonecup","bonecup","ritualcup"):
            if f in ("teacup","mug","tankard"):self.ring(57,33,10,12,m)
            if f=="bonecup":
                for x in (16,55):self.shape([(x-3,43),(x+3,43),(x+7,58),(x+3,62),(x-4,57)],a,1)
            if f=="dice":
                self.shape([(14,13),(58,13),(54,57),(47,63),(25,63),(19,57)],c)
                self.ell(36,16,23,7,m,2,True)
                self.ell(36,16,16,4,shade(c,-.45),0)
                self.gem(36,37,10,12,a)
                self.shape([(43,35),(57,38),(57,52),(43,49)],a,1)
                for x,y in [(47,40),(52,44),(47,47)]:self.block(x,y,2,2,shade(c,-.5))
                return
            profiles={"teacup":[(12,20),(57,20),(54,39),(44,49),(26,49),(16,40)],
                      "bowl":[(7,26),(64,26),(57,43),(44,54),(28,54),(16,43)],
                      "mug":[(14,19),(49,19),(51,51),(43,58),(22,58),(12,52)],
                      "tankard":[(17,11),(51,11),(53,56),(47,62),(20,62),(14,56)],
                      "stonecup":[(11,20),(59,20),(54,43),(47,55),(24,55),(16,44)],
                      "bonecup":[(13,18),(58,18),(50,43),(44,51),(26,51),(20,41)],
                      "ritualcup":[(11,18),(60,18),(55,39),(47,48),(43,58),(28,58),(24,48),(16,40)]}
            self.shape(profiles[f],c,2,True)
            yy=profiles[f][0][1]
            self.ell(36,yy,25 if f=="bowl" else 22,7,m,2,True)
            self.ell(36,yy,18,3,shade(a,-.23),0)
            self.line([(18,yy+11),(21,yy+18),(24,yy+20)],shade(c,.6),3)
            if f=="teacup":
                self.ell(36,56,27,6,m,2,True);self.ell(36,55,19,3,a,0)
            else:self.shape([(19,54),(51,54),(54,60),(17,60)],m,1,True)
            self.ornament(35,37,6,9)
            if f=="tankard":self.carve(35,49,m)
            return
        width=23+self.v
        self.shape([(36-width,12),(36+width,12),(36+width-3,28),(44,37),(40,42),(40,54),(49,57),(51,63),(21,63),(23,57),(32,54),(32,42),(27,37),(36-width+3,28)],c,2,True)
        self.ell(36,13,width,8,m,2,True)
        self.ell(36,12,width-6,4,shade(c,-.45),0)
        self.shape([(32,40),(40,40),(40,55),(32,55)],m,1,True)
        self.ell(36,59,16,4,m,1,True)
        self.line([(18,22),(21,28),(26,32)],shade(c,.59),3)
        self.ornament(36,28,7,9);self.carve(36,38,m)
        self.line([(24,17),(31,20),(40,20),(48,17)],shade(m,.35),1)

    def crown(self):
        f=self.form;c,a,m=self.c,self.a,self.m
        if f=="masquerade":
            self.shape([(5,24),(18,11),(29,15),(36,23),(43,15),(54,11),(67,24),(61,43),(47,49),(36,37),(25,49),(11,43)],m,2,True)
            self.shape([(9,24),(18,17),(28,21),(34,31),(25,41),(15,38)],c,1)
            self.shape([(38,31),(44,21),(54,17),(63,24),(58,38),(47,41)],c,1)
            for x in (22,50):
                self.shape([(x-8,29),(x,25),(x+8,29),(x+5,35),(x-5,35)],(29,33,49),1)
            self.gem(36,20,5,8,a)
            self.line([(11,25),(18,20),(27,23)],shade(m,.65),2)
            self.line([(45,23),(54,20),(61,25)],shade(m,.65),2)
            self.shape([(52,40),(60,43),(64,60),(56,66),(51,55)],a,1)
            return
        if f in ("firecrest","watercrest","thundercrest","frostcrest"):
            if f=="firecrest":
                self.shape([(8,43),(15,23),(21,31),(31,12),(37,5),(44,25),(52,17),(64,43),(61,55),(12,55)],c,2,True)
                self.shape([(36,11),(43,29),(37,25),(29,43),(43,40),(47,31),(52,43),(45,50),(27,50),(21,41)],a,1)
            elif f=="watercrest":
                self.shape([(9,40),(14,30),(22,20),(35,30),(44,19),(55,24),(63,38),(60,55),(12,55)],m,2,True)
                self.shape([(13,39),(21,26),(32,37),(40,29),(49,22),(60,36),(50,46),(37,39),(27,48)],c,1)
                self.gem(36,26,6,12,a)
            elif f=="thundercrest":
                self.shape([(10,38),(16,17),(24,25),(28,5),(44,5),(40,23),(52,14),(62,38),(59,54),(12,54)],m,2,True)
                self.shape([(38,9),(30,31),(42,29),(30,49),(50,24),(38,26),(46,9)],c,1)
                self.line([(38,13),(34,25),(41,24)],shade(a,.56),2)
            else:
                self.shape([(9,42),(16,29),(23,36),(27,20),(36,5),(45,20),(49,36),(56,29),(63,42),(60,56),(12,56)],m,2,True)
                for x,y,w,h in [(21,35,6,11),(36,25,10,19),(51,35,6,11)]:
                    self.gem(x,y,w,h,c)
                    self.line([(x-2,y-h+3),(x-3,y-1)],shade(a,.6),1)
            self.shape([(10,49),(17,47),(55,47),(62,49),(57,60),(15,60)],m,1,True)
            self.ornament(36,54,5,4)
            return
        if f in ("earrings","monocle","glasses","talisman"):
            if f=="glasses":
                for x in (22,49):
                    self.ring(x,34,14,12,m);self.ell(x,34,9,7,a,0,True)
                    self.line([(x-5,30),(x-1,27)],shade(a,.7),2)
                self.line([(36,32),(38,32)],m,3)
                self.line([(9,31),(4,20)],m,3);self.line([(62,31),(67,20)],m,3)
            elif f=="monocle":
                self.ring(29,31,21,22,m);self.ell(29,31,16,17,a,0,True)
                self.line([(17,27),(24,18),(28,17)],shade(a,.72),3)
                for j in range(6):self.ell(51+j%2*3,31+j*5,2,4,m,1,True)
                self.gem(55,61,4,6,c)
            elif f=="earrings":
                for x,y in [(21,28),(49,34)]:
                    self.ring(x,y-12,5,7,m);self.gem(x,y+3,9,15,c);self.gem(x,y+20,4,6,a)
            else:
                self.shape([(17,10),(54,9),(58,18),(49,58),(36,64),(19,56),(13,19)],c)
                self.gem(36,31,12,17,a);self.carve(36,55,m)
            return
        if f in ("witchhat","top_hat","sailor","hunterhat","cap","bonnet","furhat","strawhat"):
            if f=="witchhat":
                self.shape([(14,43),(23,34),(26,22),(38,7),(53,9),(43,19),(49,32),(56,42)],c)
                self.shape([(6,44),(17,38),(37,42),(62,40),(66,47),(59,55),(39,60),(13,56),(6,51)],c)
                self.shape([(22,35),(48,31),(55,40),(22,45)],m,1,True);self.gem(38,38,7,7,a)
            elif f=="top_hat":
                self.shape([(22,12),(51,11),(48,38),(55,44),(16,44),(23,38)],c)
                self.ell(36,12,16,6,c,1)
                self.ell(36,47,29,10,c)
                self.shape([(21,29),(49,29),(50,38),(20,38)],a,1);self.gem(36,34,7,6,m)
            elif f=="strawhat":
                self.shape([(36,9),(44,15),(59,40),(65,46),(59,55),(13,55),(7,46),(15,40),(28,15)],c)
                for yy in (22,31,41,50):
                    self.line([(16+(40-yy)*.5,yy),(57-(40-yy)*.5,yy)],shade(m,.35),2)
                self.gem(36,37,5,9,a)
            elif f=="furhat":
                self.shape([(16,45),(14,26),(20,17),(28,12),(47,11),(56,20),(59,44)],c)
                self.shape([(12,33),(21,29),(31,33),(44,29),(61,33),(60,47),(54,53),(17,53),(11,46)],a)
                self.gem(36,41,5,8,m)
            elif f=="bonnet":
                self.ell(37,34,24,24,c);self.ell(37,35,17,16,a,1)
                self.shape([(14,39),(24,43),(35,58),(15,62),(8,52)],c)
                self.shape([(43,47),(53,39),(63,48),(55,64),(38,60)],m,1)
                self.gem(49,48,7,9,a)
            elif f=="sailor":
                self.shape([(9,39),(10,29),(23,36),(30,17),(36,11),(44,15),(51,35),(63,29),(64,41),(51,56),(21,56)],c)
                self.shape([(12,38),(29,44),(45,44),(61,38),(57,47),(48,52),(21,52),(15,46)],m,1,True)
                self.gem(36,43,6,7,a)
            else:
                self.shape([(16,41),(16,26),(25,18),(41,16),(53,27),(55,41)],c)
                self.shape([(9,40),(19,35),(48,36),(63,46),(58,53),(17,50)],m)
                self.shape([(19,31),(52,31),(54,39),(18,40)],a,1)
                if f=="hunterhat":
                    self.shape([(45,32),(48,17),(63,11),(60,22),(51,34)],a)
                    self.line([(45,35),(56,17)],shade(m,.5),2)
                else:self.gem(36,34,5,6,m)
            return
        if f in ("mask","foxmask","demon","helmet","samurai","tribal"):
            if f=="foxmask":
                outline=[(12,12),(26,21),(36,18),(48,21),(60,12),(60,39),(51,55),(36,65),(21,55),(12,39)]
            elif f=="demon":
                outline=[(10,13),(23,28),(27,12),(45,12),(49,28),(62,13),(61,40),(52,58),(37,64),(20,58),(11,40)]
            elif f in ("helmet","samurai"):
                outline=[(12,37),(15,19),(24,10),(48,10),(58,20),(61,37),(57,59),(46,63),(26,63),(15,56)]
            else:
                outline=[(10,23),(21,15),(36,10),(51,15),(62,23),(56,47),(44,60),(28,60),(16,48)]
            self.shape(outline,c,2,True)
            if f in ("helmet","samurai"):
                self.shape([(15,24),(24,13),(48,13),(57,24),(51,29),(21,29)],m,1,True)
                self.shape([(12,32),(23,29),(48,29),(62,32),(58,42),(14,42)],m,1,True)
                if f=="samurai":
                    self.shape([(36,20),(18,11),(12,5),(14,19),(29,28),(43,28),(58,19),(61,5),(53,11)],a,1,True)
            self.shape([(16,36),(27,32),(33,39),(26,44),(17,42)],shade(c,-.7),1)
            self.shape([(40,39),(46,32),(57,36),(56,43),(46,44)],shade(c,-.7),1)
            if f in ("foxmask","demon","tribal"):
                self.line([(18,27),(27,30),(30,33)],a,3)
                self.line([(54,27),(45,30),(42,33)],a,3)
            self.shape([(36,36),(41,46),(37,51),(32,46)],m,1,True)
            self.line([(25,55),(36,58),(47,55)],shade(c,-.45),3)
            self.gem(36,23,6,8,a)
            if f=="tribal":
                self.gem(20,18,4,8,m);self.gem(52,18,4,8,m)
            return
        if f in ("band","scarf","laurels","wreath"):
            if f in ("laurels","wreath"):
                self.shape([(9,28),(13,13),(23,22),(27,38),(36,47),(45,38),(49,22),(59,13),(63,28),(58,43),(48,56),(24,56),(13,43)],m)
                for side in (-1,1):
                    for j in range(4):
                        self.shape(transform([(0,6),(-5,-1),(-5,-10),(2,-12),(7,-3)],36+side*(17+j*3),47-j*9,side*(.35+j*.12)),c if j%2 else a,1)
                self.gem(36,48,7,7,m);return
            self.shape([(9,22),(21,14),(50,13),(63,24),(59,39),(46,48),(22,47),(11,39)],c)
            self.shape([(15,25),(24,20),(48,20),(57,26),(55,34),(45,39),(25,39),(17,34)],a,1)
            self.shape([(44,40),(62,54),(59,64),(44,57),(35,44)],c)
            self.gem(34,29,6,6,m)
            if f=="scarf":self.line([(20,43),(34,47),(47,43)],shade(a,.42),2)
            return
        if f=="ritual":
            self.shape([(8,34),(13,20),(21,30),(29,17),(36,5),(43,17),(51,30),(59,20),(64,34),(59,50),(13,50)],m,2,True)
            self.gem(36,25,11,18,c)
            for x in (16,56):self.gem(x,33,5,9,a)
        elif f in ("shellcrown","jadecrown","stonecrown","crystalcrown"):
            self.shape([(9,36),(14,25),(25,34),(30,13),(36,7),(43,13),(47,33),(58,24),(63,36),(57,51),(15,51)],m,2,True)
            for x,h,w in [(16,13,7),(26,17,7),(36,25,9),(46,17,7),(56,13,7)]:
                self.gem(x,38-h/3,w,h,c if x!=36 else a)
        else:
            self.shape([(8,18),(18,27),(24,14),(30,24),(36,8),(43,24),(49,14),(55,28),(64,18),(58,49),(14,49)],m,2,True)
            self.shape([(15,34),(23,33),(30,39),(36,27),(43,39),(50,33),(57,34),(56,45),(15,45)],c,1)
            self.gem(36,29,8,12,a);self.gem(22,35,4,7,c);self.gem(50,35,4,7,c)
        self.shape([(11,45),(19,42),(55,42),(61,46),(57,56),(15,56)],m,1,True)
        self.line([(17,47),(54,47)],shade(m,.57),2)
        for x in (22,36,50):self.gem(x,52,3,3,a)

def main():
    catalog={}
    for row in DESIGNS.strip().splitlines():
        key,colors,forms=row.split("|")
        catalog[key]=(colors.split(),forms.split())
    ids=re.findall(r'^  \["([^"]+)","[^"]+",\d,', (ROOT/"relic-data.js").read_text(encoding="utf-8"),re.M)
    assert set(ids)==set(catalog),(set(ids)-set(catalog),set(catalog)-set(ids))
    OUT.mkdir(exist_ok=True)
    count=0
    for key in ids:
        colors,forms=catalog[key]
        assert len(forms)==5
        for slot,form,method in zip(SLOTS,forms,("flower","feather","timepiece","vessel","crown")):
            if form=="none":continue
            art=Artist(key+"/"+slot,colors,form)
            getattr(art,method)()
            art.finish().save(OUT/(key+"-"+slot+".png"),optimize=True)
            count+=1
    assert count==309,count
    print("Generated",count,"independent pixel sprites.")
if __name__=="__main__":main()
