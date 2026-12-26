"""Draw the revised weapon inventory sprites directly on a 64px pixel grid."""

import math

from PIL import Image, ImageDraw, ImageFilter

from focus_and_bow_designs import BOWS, CATALYSTS, PALETTES, parse_designs


INK = "#171323"
INK_RGB = (23, 19, 35)
PAPER = "#f2d6a6"
BAYER2 = ((0.0, 0.5), (0.75, 0.25))
CATALYST_DESIGNS = parse_designs(CATALYSTS)
BOW_DESIGNS = parse_designs(BOWS)


def _hex_to_rgb(color):
    if isinstance(color, tuple):
        return color[:3]
    h = color.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def _mix_rgb(a, b, t):
    return tuple(max(0, min(255, round(x + (y - x) * t))) for x, y in zip(a, b))


class Sprite:
    def __init__(self, palette):
        self.shadow, self.body, self.light, self.trim, self.shine = (
            "#" + color for color in PALETTES[palette]
        )
        self.image = Image.new("RGBA", (64, 64))
        self.d = ImageDraw.Draw(self.image)

    def panel(self, points, color=None, edge=2):
        pts = [(round(x), round(y)) for x, y in points]
        if len(pts) < 3:
            return
        mask = Image.new("L", (64, 64), 0)
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        bbox = mask.getbbox()
        if not bbox:
            return
        base = _hex_to_rgb(color or self.body)
        if edge:
            r = 1 if edge <= 2 else 2
            edge_mask = mask.filter(ImageFilter.MaxFilter(r * 2 + 1))
            edge_col = (*_mix_rgb(INK_RGB, base, 0.14), 255)
            self.image.paste(edge_col, (0, 0), edge_mask)
        x0, y0, x1, y1 = bbox
        w = max(1, x1 - x0)
        h = max(1, y1 - y0)
        # Build a 5-step ramp anchored to the palette or given base color.
        ramp = [
            _mix_rgb(base, (12, 10, 24), 0.48),
            _mix_rgb(base, (12, 10, 24), 0.24),
            base,
            _mix_rgb(base, (255, 246, 224), 0.24),
            _mix_rgb(base, (255, 246, 224), 0.50),
        ]
        skin = Image.new("RGBA", (64, 64))
        px = skin.load()
        mp = mask.load()
        for y in range(y0, y1):
            for x in range(x0, x1):
                if not mp[x, y]:
                    continue
                nx = (x - x0) / w
                ny = (y - y0) / h
                f = 0.88 - (nx * 0.52 + ny * 0.44) + math.sin(nx * math.pi) * 0.08
                in_tl = x > 0 and y > 0 and mp[x - 1, y] and mp[x, y - 1]
                in_br = x < 63 and y < 63 and mp[x + 1, y] and mp[x, y + 1]
                if not in_tl and in_br:
                    f += 0.20
                elif not in_br and in_tl:
                    f -= 0.22
                dither = (BAYER2[y & 1][x & 1] - 0.375) * 0.14
                k = max(0, min(4, int((f + dither) * 4.8)))
                px[x, y] = (*ramp[k], 255)
        self.image.alpha_composite(skin)

    def line(self, points, color=None, width=1):
        self.d.line(points, fill=color or self.light, width=width, joint="curve")

    def ring(self, x, y, rx, ry, width=5):
        box = (x-rx, y-ry, x+rx, y+ry)
        self.d.ellipse(box, outline=INK, width=width+2)
        self.d.ellipse((box[0]+1, box[1]+1, box[2]-1, box[3]-1), outline=self.shadow, width=width)
        self.d.arc((box[0]+2, box[1]+2, box[2]-2, box[3]-2), 180, 322, fill=self.trim, width=2)
        self.d.arc((box[0]+3, box[1]+3, box[2]-3, box[3]-3), 62, 143, fill=self.body, width=2)

    def stone(self, x, y, rx, ry, color=None):
        points = [(x, y-ry), (x+rx, y-2), (x+rx-2, y+ry//2), (x, y+ry), (x-rx, y+ry//3), (x-rx, y-3)]
        self.panel(points, self.shadow)
        self.panel([(x, y-ry+2), (x+rx-2, y-2), (x-1, y+ry-2), (x-rx+2, y+ry//3)], color or self.light, 0)
        self.panel([(x, y-ry+2), (x+rx-2, y-2), (x-1, y+1), (x-rx+2, y-3)], self.shine, 0)
        self.line([(x-1, y+1), (x-1, y+ry-2)], self.body, 1)

    def band(self, x, y, w, h=4):
        self.d.rectangle((x-w//2, y-h//2, x+w//2, y+h//2), fill=self.trim, outline=INK)
        self.line([(x-w//2+1, y-h//2+1), (x+w//2-2, y-h//2+1)], self.shine)

    def sigil(self, motif, x=32, y=30, size=8, color=None):
        if motif == "plain":
            return
        color = color or self.shine
        def mark(points, w=2):
            self.line([(x+round(a*size/8), y+round(b*size/8)) for a,b in points], color, w)
        shapes = {
            "sun": [[(-5,0),(0,-5),(5,0),(0,5),(-5,0)], [(-8,0),(-7,0)], [(7,0),(8,0)], [(0,-8),(0,-7)], [(0,7),(0,8)]],
            "wave": [[(-8,2),(-4,-2),(0,1),(4,-2),(8,1)], [(-6,6),(-2,3),(2,6),(6,3)]],
            "wing": [[(-7,4),(-1,2),(7,-6),(5,1),(-1,6)], [(-1,3),(4,2)]],
            "crane": [[(-8,2),(-1,1),(3,-5),(7,-5),(8,-4)], [(-1,1),(-4,-4),(-8,-6)], [(0,2),(6,5)]],
            "heart": [[(-7,-2),(-4,-5),(0,-2),(4,-5),(7,-2),(6,2),(0,7),(-6,2),(-7,-2)]],
            "drop": [[(0,-8),(-5,1),(-4,5),(0,7),(4,5),(5,1),(0,-8)], [(-3,2),(-2,4)]],
            "key": [[(-6,-2),(-2,-6),(2,-2),(-2,2),(-6,-2)], [(1,0),(7,6),(4,8)], [(5,4),(2,6)]],
            "cloud": [[(-7,3),(-6,-1),(-3,-1),(-1,-4),(2,-4),(4,-1),(7,-1),(8,2),(7,4),(-5,4)]],
            "music": [[(-2,5),(-2,-5),(5,-7),(5,2)], [(-6,6),(-2,4)], [(1,3),(5,1)]],
            "cross": [[(-6,0),(6,0)], [(0,-6),(0,6)]],
            "spark": [[(-7,0),(0,-3),(0,-8),(2,-2),(7,0),(2,2),(0,7),(-2,2),(-7,0)]],
            "snow": [[(-7,0),(7,0)], [(-4,-6),(4,6)], [(4,-6),(-4,6)], [(-5,-3),(-3,-3)], [(3,3),(5,3)]],
            "moon": [[(4,-7),(-2,-6),(-6,-2),(-6,3),(-1,7),(5,6),(1,4),(-1,0),(0,-4),(4,-7)]],
            "eclipse": [[(4,-7),(-3,-6),(-6,0),(-3,6),(4,7)], [(4,-4),(7,0),(4,4)]],
            "hourglass": [[(-5,-6),(5,-6),(3,-3),(-3,3),(-5,6),(5,6),(3,3),(-3,-3),(-5,-6)]],
            "dragon": [[(-7,5),(-3,1),(-4,-5),(1,-2),(6,-5),(5,2),(1,4),(4,6)]],
            "fracture": [[(2,-8),(-2,-2),(2,-2),(-3,2),(0,3),(-4,8)]],
            "flame": [[(1,-8),(2,-2),(5,-3),(6,3),(3,7),(-3,7),(-6,2),(-2,-4),(-2,0),(1,-8)]],
            "smoke": [[(-7,6),(-2,5),(3,1),(2,-2),(-2,-3),(-2,-6),(2,-8)]],
            "seed": [[(-5,6),(-5,1),(3,-5),(6,-6),(6,0),(2,5),(-5,6)], [(-4,5),(4,-4)]],
            "eye": [[(-8,0),(-3,-4),(3,-4),(8,0),(3,4),(-3,4),(-8,0)], [(0,-2),(0,2)]],
            "chess": [[(-6,6),(6,6),(3,3),(3,-1),(6,-5),(2,-7),(-2,-7),(-4,-4),(0,-1),(-3,3),(-6,6)]],
            "compass": [[(0,-8),(-4,-1),(0,7),(4,-1),(0,-8)], [(-8,0),(-6,0)], [(6,0),(8,0)]],
            "crown": [[(-7,-4),(-4,5),(4,5),(7,-4),(3,-1),(0,-6),(-3,-1),(-7,-4)]],
        }
        if motif in ("blossom", "clover", "fruit", "pearl", "gear"):
            petals = 4 if motif == "clover" else 5
            for k in range(petals):
                angle = (k / petals-.25)*math.tau
                px = x+round(math.cos(angle)*size*.55)
                py = y+round(math.sin(angle)*size*.55)
                r = max(1, size//4)
                self.d.ellipse((px-r,py-r,px+r,py+r), fill=color)
            self.d.rectangle((x-1,y-1,x+1,y+1), fill=self.trim)
        else:
            for points in shapes[motif]:
                mark(points)


def book(s, form, motif):
    if form == "folio":
        s.panel([(7,18),(14,14),(27,16),(32,20),(37,16),(50,12),(58,16),(56,44),(41,48),(32,51),(21,47),(7,46)], s.shadow)
        s.panel([(9,18),(22,18),(32,23),(32,46),(23,42),(10,42)], PAPER)
        s.panel([(33,22),(48,15),(55,16),(53,41),(40,44),(33,48)], s.body)
        s.line([(13,21),(23,21),(29,25)], s.shine, 2)
        s.line([(15,27),(24,28),(28,31)], "#967857")
        s.line([(13,34),(24,35)], "#967857")
        s.line([(34,25),(48,19),(52,20)], s.light, 2)
        s.line([(32,22),(32,46)], s.trim, 2)
        s.sigil(motif,43,32,7)
        if motif == "drop":
            s.panel([(12,18),(21,17),(17,11),(19,8),(27,15),(32,20),(37,16),(45,8),(48,9),(47,14),(51,14),(40,22),(35,24),(30,23)],s.light)
            s.stone(32,50,5,8)
        elif motif == "music":
            for y in (26,29,32,35):
                s.line([(13,y),(22,y),(28,y+2)],"#a8845d")
            s.panel([(47,42),(51,41),(51,54),(48,52),(44,54)],s.trim)
        elif motif == "compass":
            for x,y in ((8,20),(55,18),(11,43),(51,43)):
                s.stone(x,y,4,5)
            s.band(32,48,14,5)
        elif motif == "spark":
            s.stone(32,17,5,7)
            s.sigil("spark",17,12,5)
            s.sigil("spark",51,51,4)
        else:
            s.stone(32,51,4,5)
        return
    xshift = 0 if form == "journal" else -3
    s.panel([(12,15),(45,7),(52,12),(50,45),(18,55),(11,50)], s.shadow)
    s.panel([(15,44),(46,37),(49,44),(18,52),(13,48)], PAPER)
    s.line([(17,48),(45,41)], "#956b48")
    s.panel([(15,14),(46,7),(50,11),(47,39),(16,48),(10,42),(10,20)], s.body)
    s.panel([(12,19),(17,16),(17,43),(13,45),(11,41)], s.shadow, 0)
    s.line([(18,16),(45,10),(47,12)], s.light, 2)
    s.line([(18,43),(45,36)], s.shadow, 2)
    for x,y in ((20,17),(44,12),(19,41),(43,35)):
        s.d.rectangle((x-1,y-1,x+1,y+1),fill=s.trim)
    s.sigil(motif,32+xshift,27,9)
    if form == "codex":
        s.panel([(9,27),(19,25),(20,29),(9,32)], s.trim)
        s.panel([(37,28),(50,24),(50,29),(38,32)], s.trim)
    if motif == "plain":
        s.line([(21,23),(33,21),(39,23)], PAPER, 2)
        s.line([(22,27),(34,25)], PAPER)
    if motif == "clover":
        s.panel([(38,9),(41,3),(45,4),(46,8),(51,4),(54,6),(53,11),(48,15)],s.trim)
        s.stone(32,44,4,5,s.trim)
    elif motif == "dragon":
        s.panel([(11,22),(5,16),(7,28),(11,32),(8,39),(6,45),(13,43),(18,36),(16,31)],s.trim)
        s.panel([(40,13),(47,8),(54,8),(49,14),(49,21),(45,17)],s.light)
    elif motif == "compass":
        s.panel([(31,46),(36,44),(37,54),(34,52),(31,56)],s.trim)
        s.d.rectangle((12,18,17,21),fill=s.trim)
        s.d.rectangle((12,36,17,39),fill=s.trim)


def make_catalyst(name):
    form, palette, motif = CATALYST_DESIGNS[name]
    s = Sprite(palette)
    if form in ("journal", "folio", "codex"):
        book(s, form, motif)
    elif form in ("ring", "rings", "astrolabe", "gyroscope"):
        s.ring(32,32,22,21,6)
        if form == "astrolabe":
            s.ring(32,32,15,23,3)
            s.line([(9,35),(23,27),(42,25),(54,30)],s.trim,2)
        elif form == "gyroscope":
            s.ring(32,31,12,25,5)
            s.band(32,33,44,5)
            for x in (12,52):
                s.stone(x,33,5,6)
        elif form == "rings":
            s.ring(25,24,12,13,5)
            s.ring(39,41,12,13,5)
        else:
            for x in (12,52):
                s.stone(x,30,5,8)
        s.stone(32,32,9,12)
        s.sigil(motif,32,32,6,s.shadow)
        s.stone(32,10,4,5)
        s.stone(32,53,4,6)
    elif form in ("pearl", "crescent", "comet", "eye"):
        if form == "crescent":
            s.panel([(44,6),(28,7),(16,14),(9,26),(10,39),(18,50),(34,55),(50,48),(54,37),(45,43),(33,44),(24,39),(19,32),(21,20),(31,12)], s.body)
            s.line([(44,7),(29,10),(17,17),(12,27),(14,39),(23,48),(34,51)],s.light,3)
            s.stone(37,30,10,12)
            s.sigil(motif,37,31,5,s.shadow)
        elif form == "comet":
            s.panel([(8,44),(19,42),(21,27),(28,16),(38,11),(50,15),(57,27),(50,43),(35,50),(22,49),(12,54),(16,48)], s.shadow)
            s.panel([(10,45),(24,42),(27,30),(35,26),(50,37),(43,44),(22,47)],s.body,0)
            s.stone(37,27,14,17)
            s.sigil(motif,37,28,7,s.shadow)
        elif form == "eye":
            s.panel([(5,31),(16,19),(30,14),(44,16),(59,30),(46,42),(31,47),(16,42)],s.trim)
            s.panel([(11,31),(22,23),(34,20),(47,24),(53,30),(42,38),(30,41),(19,38)],s.shadow)
            s.stone(32,31,11,15)
            s.sigil(motif,32,31,6,s.shadow)
        else:
            s.d.ellipse((15,12,49,46),fill=s.shadow,outline=INK,width=2)
            s.d.ellipse((18,14,45,40),fill=s.body)
            s.d.ellipse((22,17,39,32),fill=s.light)
            s.line([(22,24),(27,18),(32,18)],s.shine,2)
            s.sigil(motif,32,29,8,s.shine)
            s.panel([(7,34),(19,41),(32,43),(48,37),(55,31),(56,37),(50,46),(35,52),(20,48),(11,42)],s.trim)
            s.line([(17,44),(32,48),(46,43)],s.light,2)
    elif form in ("lantern", "chimes", "censer"):
        s.ring(32,15,7,9,3)
        if form == "lantern":
            s.panel([(27,15),(37,15),(45,22),(48,25),(44,28),(44,46),(38,50),(26,50),(19,45),(19,28),(15,25)],s.shadow)
            s.panel([(23,28),(41,28),(40,44),(24,44)],s.body)
            s.sigil(motif,32,36,8)
            s.band(32,26,24,5)
            s.band(32,47,22,5)
            s.stone(32,54,4,5)
        elif form == "chimes":
            for x,y,w in ((21,26,23),(40,33,24),(27,43,23)):
                s.panel([(x-5,y-9),(x+5,y-9),(x+6,y),(x+w//2,y+6),(x-w//2,y+6),(x-6,y)],s.body)
                s.line([(x-4,y-6),(x-4,y),(x-8,y+4)],s.light,2)
                s.band(x,y+5,w,4)
                s.stone(x,y+11,3,4)
            s.sigil(motif,40,32,5)
        else:
            s.panel([(9,32),(16,22),(23,24),(27,18),(37,18),(42,23),(48,22),(55,31),(52,43),(36,48),(17,45)],s.body)
            s.panel([(11,32),(23,33),(32,36),(43,33),(54,31),(51,43),(36,47),(17,44)],s.shadow)
            s.band(32,29,27,6)
            s.band(32,46,25,7)
            s.sigil(motif,32,37,7)
    elif form in ("flask", "ewer", "horn"):
        if form == "horn":
            s.panel([(7,24),(12,16),(31,20),(39,24),(56,17),(52,31),(44,40),(28,45),(17,41),(10,34)],s.body)
            s.line([(12,23),(21,22),(34,28),(47,25),(53,20)],s.light,3)
            s.ring(14,27,6,10,4)
            s.panel([(26,42),(32,41),(35,48),(43,50),(42,54),(20,54),(21,50),(28,48)],s.trim)
            s.sigil(motif,39,34,7)
        elif form == "ewer":
            s.panel([(30,12),(39,15),(40,22),(48,24),(57,18),(55,29),(49,34),(44,34),(44,44),(37,49),(22,50),(14,46),(13,38),(17,29),(22,26),(23,17)],s.body)
            s.ring(14,34,7,10,4)
            s.line([(19,37),(23,31),(33,27),(41,28)],s.light,3)
            s.band(32,21,21,4)
            s.sigil(motif,32,38,7)
            s.band(30,48,23,4)
        else:
            s.panel([(26,9),(38,9),(38,24),(48,28),(52,38),(47,48),(38,54),(25,54),(15,49),(11,40),(16,30),(26,24)],s.shadow)
            s.panel([(15,39),(23,36),(33,39),(43,34),(49,37),(45,47),(36,52),(26,52),(17,46)],s.body,0)
            s.line([(17,36),(22,29),(29,27),(29,13)],s.light,2)
            s.band(32,13,16,7)
            s.sigil(motif,33,42,7)
    elif form in ("fan", "lyre", "boomerang"):
        if form == "fan":
            s.panel([(8,37),(9,23),(16,13),(27,7),(40,9),(51,16),(56,26),(55,36),(32,51)],s.body)
            s.line([(9,31),(16,18),(28,11),(41,12),(51,20),(55,30)],s.light,3)
            for x,y in ((12,29),(20,19),(31,15),(41,17),(50,24)):
                s.line([(32,50),(x,y)],s.shadow,2)
            s.sigil(motif,32,27,10)
            s.stone(32,50,4,5)
        elif form == "lyre":
            s.panel([(10,14),(18,9),(24,13),(22,22),(23,35),(31,46),(39,37),(42,22),(40,13),(49,9),(54,16),(51,36),(43,47),(32,54),(20,48),(13,37)],s.body)
            s.line([(14,15),(16,32),(25,44),(32,49),(41,41),(49,24),(50,14)],s.light,2)
            s.band(32,20,25,6)
            for x in (26,30,34,38):
                s.line([(x,22),(x,43)],s.trim)
            s.sigil(motif,32,29,7)
        else:
            s.panel([(6,39),(13,22),(28,9),(38,10),(48,17),(58,34),(52,47),(46,42),(42,28),(33,23),(24,30),(18,42),(10,48)],s.body)
            s.line([(9,37),(17,23),(28,13),(39,15),(48,24),(54,35)],s.light,3)
            s.stone(13,39,5,6)
            s.stone(51,38,5,6)
            s.sigil(motif,32,17,7)
    elif form in ("board", "reliquary", "tablet", "scroll"):
        if form == "scroll":
            s.panel([(15,17),(46,8),(53,15),(48,41),(22,54),(11,47),(16,38)],PAPER)
            s.panel([(10,13),(43,5),(51,8),(54,14),(50,19),(44,18),(39,13),(18,20),(13,22),(8,19)],s.body)
            s.panel([(16,44),(45,35),(52,37),(54,43),(49,48),(20,57),(12,53),(10,48)],s.body)
            s.line([(17,46),(46,38),(51,40)],s.light,2)
            s.sigil(motif,33,29,9,s.shadow)
        elif form == "tablet":
            s.panel([(19,8),(40,11),(45,19),(42,48),(33,55),(14,50),(14,22)],s.body)
            s.panel([(23,14),(38,16),(40,21),(38,41),(32,48),(19,45),(19,23)],s.shadow)
            s.line([(17,21),(21,12),(37,14)],s.light,2)
            s.sigil(motif,30,30,10)
            s.band(29,44,16,3)
        else:
            s.panel([(8,27),(30,12),(56,22),(56,41),(34,52),(8,43)],s.shadow)
            s.panel([(8,25),(29,11),(56,21),(34,38)],s.body)
            s.line([(11,25),(30,14),(51,22),(33,34)],s.light,2)
            s.line([(34,39),(34,49),(53,40)],s.trim,2)
            if form == "board":
                for x,y in ((25,21),(32,25),(21,26),(37,21),(29,29)):
                    s.panel([(x-4,y),(x,y-3),(x+4,y),(x,y+3)],s.trim,0)
                s.sigil(motif,35,22,7)
            else:
                s.sigil(motif,32,24,9)
                s.stone(34,40,5,6)
    elif form in ("mirror", "locket", "crown"):
        if form == "crown":
            s.panel([(6,18),(15,23),(22,14),(31,7),(41,15),(49,22),(58,16),(53,39),(46,47),(32,53),(18,47),(10,37)],s.body)
            s.line([(10,21),(17,26),(23,19),(31,11),(42,20),(48,26),(54,21)],s.trim,3)
            s.band(32,40,33,6)
            s.stone(31,28,9,13)
            s.sigil(motif,31,30,6,s.shadow)
        else:
            cy=27 if form == "mirror" else 33
            s.ring(32,12,6,7,3)
            s.panel([(32,cy-17),(44,cy-13),(51,cy-3),(49,cy+11),(40,cy+17),(24,cy+17),(14,cy+11),(12,cy-2),(21,cy-14)],s.trim)
            s.d.ellipse((17,cy-12,46,cy+13),fill=s.shadow,outline=INK,width=2)
            s.d.ellipse((20,cy-9,43,cy+10),fill=s.body)
            s.line([(21,cy-3),(27,cy-8),(36,cy-8)],s.light,2)
            s.sigil(motif,32,cy+1,8)
            if form == "mirror":
                s.panel([(27,cy+15),(37,cy+15),(36,54),(31,59),(28,55)],s.body)
    elif form == "sprout":
        s.panel([(31,34),(23,28),(13,29),(7,23),(10,15),(22,18),(27,25),(25,13),(32,7),(37,13),(36,23),(45,15),(55,17),(56,25),(43,30),(36,35)],s.body)
        s.line([(12,20),(23,23),(30,31),(34,15)],s.light,2)
        s.line([(35,29),(45,22),(51,21)],s.light,2)
        s.stone(32,40,15,17)
        s.sigil(motif,32,41,8,s.shadow)
    else:
        raise ValueError(f"Unknown catalyst form: {form}")
    return s.image


# Each profile defines a different construction from upper tip to lower tip.
BOW_PROFILES = {
    "plain":    [(47,9),(35,10),(24,17),(19,26),(18,36),(23,47),(34,53),(47,55)],
    "long":     [(47,5),(40,7),(32,15),(24,23),(22,32),(24,41),(32,49),(40,57),(47,59)],
    "tall":     [(46,5),(41,13),(32,16),(26,23),(22,32),(26,41),(32,48),(41,51),(46,59)],
    "hooked":   [(49,8),(39,8),(39,14),(30,16),(23,23),(20,32),(23,41),(30,48),(38,50),(39,55),(49,55)],
    "flowing":  [(48,7),(38,7),(33,14),(21,16),(16,23),(23,30),(21,37),(17,42),(20,48),(36,49),(41,57),(48,57)],
    "swept":    [(48,9),(33,8),(20,13),(15,20),(17,26),(24,33),(24,41),(30,48),(43,54),(49,57)],
    "jagged":   [(49,7),(37,10),(29,8),(28,17),(18,23),(22,32),(18,41),(28,47),(29,56),(37,53),(49,57)],
    "sinuous":  [(47,7),(39,8),(35,14),(26,14),(18,20),(20,26),(25,32),(18,40),(19,47),(29,50),(38,49),(44,56),(47,57)],
    "compound": [(43,9),(34,10),(30,18),(23,20),(18,28),(18,36),(23,44),(30,46),(34,54),(43,55)],
    "angular":  [(49,8),(34,11),(28,19),(20,19),(16,29),(16,36),(22,44),(28,44),(34,53),(49,56)],
    "split":    [(45,6),(38,11),(28,12),(23,20),(25,27),(22,33),(24,39),(22,46),(29,53),(39,52),(47,58)],
    "lyrebow":  [(45,8),(35,8),(24,17),(20,26),(23,33),(20,40),(24,49),(34,55),(46,55)],
    "branch":   [(46,9),(36,8),(31,14),(24,16),(24,21),(17,25),(20,32),(16,37),(23,44),(25,50),(34,50),(38,56),(46,55)],
    "compact":  [(49,13),(36,10),(28,15),(20,18),(15,26),(15,38),(20,45),(28,48),(36,54),(49,51)],
}


def bow_ornaments(s, ornament, pts):
    x,y = min(pts, key=lambda p: abs(p[1]-32))
    if ornament in ("gear", "caliper", "chain"):
        for bx,by in (pts[1],pts[-2]):
            if ornament == "caliper":
                s.panel([(bx-6,by-3),(bx+6,by-3),(bx+7,by+4),(bx-4,by+6)],s.trim)
                for xmark in (-3,0,3):
                    s.line([(bx+xmark,by-1),(bx+xmark,by+1)],s.shadow)
            else:
                s.ring(bx,by,6,5,3)
                s.stone(bx,by,2,3)
        if ornament == "chain":
            for j in range(4):
                s.ring(x+7+j*3,y-12+j*7,3,4,2)
        return
    if ornament in ("wing", "feather", "bat", "claw", "thorn", "beak", "hook", "lightning", "branch", "leaf", "fish", "bolt"):
        for index, sign in ((2,-1),(-3,1)):
            bx,by = pts[index]
            if ornament in ("wing","feather","bat","leaf"):
                reach=13 if ornament in ("wing","bat") else 9
                s.panel([(bx+4,by+sign*2),(bx-reach,by+sign*10),(bx-reach+2,by+sign*3),(bx-reach+5,by+sign*2),(bx-reach+3,by-sign*2),(bx-2,by-sign*5)],s.light)
                s.line([(bx-1,by),(bx-reach+3,by+sign*5)],s.trim,2)
            else:
                reach=10 if ornament in ("beak","lightning","branch") else 7
                s.panel([(bx+3,by),(bx-reach,by+sign*9),(bx-reach+2,by+sign*3),(bx-reach+5,by+sign*2),(bx-2,by-sign*4)],s.trim)
                s.line([(bx-2,by),(bx-reach+3,by+sign*4)],s.shine,2)
                if ornament in ("branch","fish","lightning","claw"):
                    s.panel([(bx-1,by+sign),(bx-8,by-sign*6),(bx-1,by-sign*4)],s.body)
        return
    sigils = {
        "drop":"drop","star":"spark","snow":"snow","sun":"sun","crown":"crown",
        "heart":"heart","blossom":"blossom","moon":"moon","fracture":"fracture",
        "wave":"wave","cloud":"cloud","hourglass":"hourglass","magic":"spark",
        "lantern":"flame","lyre":"music","tuning":"music","scroll":"compass",
    }
    if ornament in sigils:
        for bx,by in (pts[2],pts[-3]):
            s.stone(bx,by,5,6)
            s.sigil(sigils[ornament],bx,by,4,s.shadow)
    if ornament in ("star","sun","snow","lightning"):
        ox = min(p[0] for p in pts)-5
        s.sigil(sigils.get(ornament,"spark"),ox,y-7,4)
        s.sigil("spark",ox+4,y+9,3,s.trim)
    if ornament == "moon":
        s.sigil("moon",x-8,y,7)
    elif ornament == "heart":
        s.sigil("heart",x-7,y-2,6)
    elif ornament in ("lyre","wave"):
        s.line([(x+8,y-11),(x+10,y),(x+7,y+12)],s.trim)
        s.sigil(sigils[ornament],x+16,y,6)
    elif ornament == "magic":
        for px,py,sz in ((x-5,y-11,4),(x+11,y+9,6),(x+20,y-13,3)):
            s.sigil("spark",px,py,sz)
    if ornament == "serpent":
        s.panel([(x+1,y-8),(x-4,y-10),(x-9,y-6),(x-8,y-1),(x-3,y+4),(x-2,y+9),(x+4,y+11),(x+5,y+7),(x+2,y+2),(x-3,y-3)],s.light)
        s.line([(x-5,y-6),(x-3,y-7)],s.shine,2)
    if ornament in ("cord","scroll","lantern","magic"):
        bx,by = pts[-3]
        s.line([(bx,by),(bx+5,by+5),(bx+11,by+7)],s.shine)
        s.panel([(bx+10,by+5),(bx+16,by+6),(bx+15,by+13),(bx+9,by+12)],s.trim)


def _draw_tapered_limb(s, pts, base_thickness, color, edge=1):
    """Build a sculpted bow limb polygon that tapers from the center riser to sharp tips."""
    n = len(pts)
    if n < 2:
        return
    outer, inner = [], []
    for i, (px, py) in enumerate(pts):
        if i == 0:
            tx, ty = pts[1][0] - px, pts[1][1] - py
        elif i == n - 1:
            tx, ty = px - pts[n - 2][0], py - pts[n - 2][1]
        else:
            tx, ty = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        length = math.hypot(tx, ty) or 1.0
        # Normal pointing outward (left of downward tangent)
        nx, ny = -ty / length, tx / length
        t = i / (n - 1)
        # Thickest near center (t=0.5), tapering smoothly toward tips (t=0, t=1).
        taper = 0.42 + 0.58 * math.sin(t * math.pi)
        half = base_thickness * 0.5 * taper
        outer.append((px - nx * half, py - ny * half))
        inner.append((px + nx * half, py + ny * half))
    poly = outer + list(reversed(inner))
    s.panel(poly, color, edge=edge)
    # Crisp inner highlight ridge along the outer back of the bow limb.
    ridge = [
        (
            outer[i][0] * 0.65 + pts[i][0] * 0.35,
            outer[i][1] * 0.65 + pts[i][1] * 0.35,
        )
        for i in range(1, n - 1)
    ]
    if len(ridge) >= 2:
        s.line(ridge, s.light, 1)


def make_bow(name, battle=False):
    profile, palette, ornament, wrap, angle = BOW_DESIGNS[name]
    s = Sprite(palette)
    if profile == "fork":
        points=[(20,16),(24,27),(29,33),(31,39),(29,54)]
        second=[(42,12),(41,24),(36,32),(31,39)]
        for limb in (points,second):
            _draw_tapered_limb(s, limb, 7.0, s.body, edge=1)
        if not battle:
            s.line([(20,15),(29,25),(42,11)],INK,3)
            s.line([(20,15),(29,25),(42,11)],s.trim,1)
            s.stone(29,25,5,4)
        for y in (43,47,51):
            s.band(30,y,6,3)
        return (s.image, (20,15), (42,11), (31,39)) if battle else s.image
    pts = BOW_PROFILES[profile]
    tip_a, tip_b = pts[0],pts[-1]
    gx,gy = min(pts, key=lambda p: abs(p[1]-32))
    if not battle:
        s.line([tip_a,tip_b],INK,2)
        s.line([tip_a,tip_b],s.shine,1)
        if profile == "compound":
            s.line([tip_a,(tip_a[0]-7,23),(tip_b[0]-6,44),tip_b],s.trim)
    if profile in ("split","lyrebow"):
        split=[(pts[i][0]+5,pts[i][1]) for i in range(1,len(pts)-1)]
        _draw_tapered_limb(s, [tip_a,*split,tip_b], 4.2, s.trim, edge=1)
    thickness = 6.8 if profile in ("plain","long") else 8.2
    _draw_tapered_limb(s, pts, thickness, s.body, edge=1)
    # Metallic/accent collar bands near upper & lower limbs for Genshin silhouette detail.
    if len(pts) >= 6:
        for idx in (2, len(pts) - 3):
            cx, cy = pts[idx]
            s.band(cx, cy, 5, 3)
    bow_ornaments(s,ornament,pts)
    for x,y in (tip_a,tip_b):
        s.stone(x,y,3 if ornament == "plain" else 4,4,s.trim)
    wrap_color = {"gold":s.trim,"silver":"#d3d6dc","tape":"#b0977e","leather":"#765449"}[wrap]
    s.panel([(gx-3,gy-6),(gx+3,gy-6),(gx+2,gy+6),(gx-2,gy+6)], wrap_color, edge=1)
    for dy in (-3, 0, 3):
        s.line([(gx-2,gy+dy),(gx+2,gy+dy-1)],s.shadow)
    if battle:
        return s.image, tip_a, tip_b, (gx, gy)
    rotated = s.image.rotate(int(angle),Image.Resampling.NEAREST,expand=True)
    sprite = rotated.crop(rotated.getbbox())
    sprite.thumbnail((58,58),Image.Resampling.NEAREST)
    result = Image.new("RGBA",(64,64))
    result.paste(sprite,((64-sprite.width)//2,(64-sprite.height)//2))
    return result
