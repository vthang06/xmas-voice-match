"""Bộ vẽ chi tiết (chibi toàn thân, viền đậm, đổ bóng 2 tông, lông bồng).
Dùng: python3 tools/detail_art.py src/data/characters
"""
import os, sys, glob

OUT = "#4A2C1C"          # viền nâu đậm
OW = 6                   # độ dày viền ngoài
_id = [0]
def uid(p):
    _id[0] += 1
    return f"{p}{_id[0]}"

def circles(cs):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in cs)

def fluff(cs, fill, shade=None, shade_cs=None, extra_paths=""):
    """Khối lông/mây: hợp các hình tròn, viền chỉ ở mép ngoài.
    Bóng: mỗi búi có một lưỡi liềm ở đáy (tự tính), nằm gọn trong khối."""
    shapes = circles(cs) + extra_paths
    cid, mid = uid("cf"), uid("mk")
    s = (f'<clipPath id="{cid}">{shapes}</clipPath>'
         f'<g fill="{OUT}" stroke="{OUT}" stroke-width="{OW*2}">{shapes}</g>'
         f'<g fill="{fill}">{shapes}</g>')
    if shade:
        # lưỡi liềm = búi tròn trừ đi chính nó dịch lên: vẽ bóng rồi phủ lại phần trên bằng màu lông
        lit = "".join(f'<circle cx="{x-r*.12:.1f}" cy="{y-r*.28:.1f}" r="{r*.92:.1f}"/>' for x, y, r in cs)
        s += f'<g clip-path="url(#{cid})"><g fill="{shade}">{circles(cs)}</g><g fill="{fill}">{lit}</g></g>'
    return s

def shaded(d, fill, shade_d=None, shade=None, hi_d=None, hi=None, sw=OW):
    """Mảng màu có đổ bóng + điểm sáng nằm gọn trong hình, viền vẽ sau cùng."""
    cid = uid("cs")
    s = f'<clipPath id="{cid}"><path d="{d}"/></clipPath><path d="{d}" fill="{fill}"/>'
    if shade_d: s += f'<path d="{shade_d}" fill="{shade}" clip-path="url(#{cid})"/>'
    if hi_d:    s += f'<path d="{hi_d}" fill="{hi}" clip-path="url(#{cid})"/>'
    return s + f'<path d="{d}" fill="none" stroke="{OUT}" stroke-width="{sw}" stroke-linejoin="round"/>'

def svg(label, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="{label}">\n'
            f'<g stroke-linecap="round" stroke-linejoin="round">\n{body}\n</g>\n</svg>\n')

# ---------------- 01 Ông già Noel ----------------
def santa():
    RED, RED_SH, RED_HI = "#C9362E", "#9C2722", "#E2604F"
    FUR, FUR_SH = "#FFFDF8", "#D5E6EA"
    SKIN, SKIN_SH = "#F6D2B5", "#E8AE8E"
    BOOT, BOOT_HI = "#3E302A", "#6B5A52"
    SACK, SACK_SH, SACK_HI = "#9A6A45", "#7A4E30", "#B98A5E"
    GOLD, GOLD_SH = "#E9B949", "#C08E2A"
    p = []
    # --- túi quà (sau lưng, bên phải) + quà nhô lên ---
    p.append(shaded("M282 172 L318 150 L340 186 L304 208 Z", "#F2B8C6", "M318 150 L340 186 L330 192 L310 160 Z", "#D98FA3"))
    p.append('<path d="M300 161 L322 197" stroke="#B83A3A" stroke-width="7"/>')
    p.append(shaded("M238 168 H282 V214 H238 Z", "#BFE3C8", "M268 168 H282 V214 H268 Z", "#8FC4A0"))
    p.append('<path d="M260 168 V214" stroke="#E9B949" stroke-width="7"/>')
    p.append(f'<path d="M332 168 L344 218" stroke="{OUT}" stroke-width="12"/><path d="M332 168 L344 218" stroke="{FUR}" stroke-width="6"/>')
    p.append(f'<circle cx="330" cy="158" r="24" fill="#BFE3C8" stroke="{OUT}" stroke-width="{OW}"/>'
             f'<path d="M330 158 m0 -4 a4 4 0 1 1 -4 4 a8 8 0 1 1 8 8 a12 12 0 1 1 -12 -12 a16 16 0 1 1 16 16" fill="none" stroke="#2F6B4F" stroke-width="4"/>')
    p.append(shaded("M262 214 Q246 228 250 262 Q256 330 318 336 Q384 334 386 270 Q388 222 346 206 Q318 198 300 206 Q282 200 262 214 Z", SACK,
                    "M386 270 Q388 222 346 206 Q372 240 360 290 Q344 326 300 334 Q384 334 386 270 Z", SACK_SH,
                    "M268 236 Q262 260 272 282 Q276 252 290 236 Q280 228 268 236 Z", SACK_HI))
    p.append(f'<path d="M262 214 Q290 226 318 212" fill="none" stroke="{OUT}" stroke-width="4"/>')
    p.append(shaded("M344 262 L362 256 L368 284 L350 290 Z", "#B48AD8", None, None))
    p.append(f'<path d="M346 266 l-6 -3 M366 280 l6 2 M350 288 l-2 6" stroke="{OUT}" stroke-width="3"/>')
    # --- giày ---
    p.append(shaded("M134 352 Q132 332 160 330 L186 330 Q194 346 192 360 L140 362 Q132 360 134 352 Z", BOOT, None, None, "M146 338 Q160 334 172 338 L170 344 Q158 340 148 344 Z", BOOT_HI))
    p.append(shaded("M210 330 L238 330 Q268 332 266 352 Q268 360 258 362 L208 360 Q206 346 210 330 Z", BOOT, None, None, "M228 338 Q242 334 254 340 L252 346 Q240 340 230 344 Z", BOOT_HI))
    # --- quần + viền lông ống quần ---
    p.append(shaded("M150 290 H196 V330 H154 Z", RED, "M180 290 H196 V330 H180 Z", RED_SH))
    p.append(shaded("M204 290 H250 L246 330 H204 Z", RED, "M232 290 H250 L246 330 H232 Z", RED_SH))
    p.append(fluff([(152, 328, 11), (166, 331, 11), (180, 331, 11), (192, 328, 10)], FUR, FUR_SH, [(172, 340, 12)]))
    p.append(fluff([(208, 328, 10), (222, 331, 11), (236, 331, 11), (248, 328, 11)], FUR, FUR_SH, [(232, 340, 12)]))
    # --- áo ---
    p.append(shaded("M132 306 Q126 248 158 214 Q200 200 242 214 Q274 248 268 306 Z", RED,
                    "M242 214 Q274 248 268 306 L234 306 Q252 258 230 214 Z", RED_SH,
                    "M150 236 Q144 260 146 290 L156 290 Q154 258 162 236 Z", RED_HI))
    p.append(fluff([(132, 304, 15), (150, 308, 15), (170, 310, 15), (190, 310, 15), (210, 310, 15), (230, 310, 15), (250, 308, 15), (268, 304, 15)],
                   FUR, FUR_SH, [(200, 326, 22), (150, 324, 18), (250, 324, 18)]))
    # thắt lưng + khóa
    p.append(shaded("M130 262 H270 V286 H130 Z", "#5A4842", "M130 278 H270 V286 H130 Z", "#43342F"))
    p.append(shaded("M180 256 H220 V292 H180 Z", GOLD, "M210 256 H220 V292 H210 Z", GOLD_SH))
    p.append(f'<path d="M190 266 H210 V282 H190 Z" fill="#5A4842" stroke="{OUT}" stroke-width="4"/>')
    p.append(f'<circle cx="200" cy="238" r="5" fill="{GOLD}" stroke="{OUT}" stroke-width="3"/>')
    # --- tay phải nắm miệng túi ---
    p.append(shaded("M240 218 Q270 214 284 236 L266 252 Q254 238 236 242 Z", RED, "M266 252 L284 236 L290 244 Z", RED_SH))
    p.append(fluff([(266, 248, 11), (276, 240, 11), (284, 232, 10)], FUR, FUR_SH, [(282, 252, 10)]))
    p.append(shaded("M270 214 Q290 196 304 210 Q310 226 292 236 Q276 238 270 226 Z", RED, "M304 210 Q310 226 292 236 L298 222 Z", RED_SH))
    # --- tay trái vẫy ---
    p.append(shaded("M160 222 Q130 214 112 178 L132 166 Q146 192 170 200 Z", RED, "M112 178 L132 166 L136 172 L118 184 Z", RED_SH))
    p.append(fluff([(112, 182, 12), (122, 175, 12), (132, 168, 11)], FUR, FUR_SH, [(128, 186, 10)]))
    p.append(shaded("M96 168 Q78 160 82 140 Q86 124 100 128 Q102 114 116 118 Q128 124 126 146 Q124 166 110 172 Z", RED,
                    "M126 146 Q124 166 110 172 Q118 152 116 132 Z", RED_SH))
    # --- mũ (chóp gập sang phải) ---
    p.append(shaded("M138 110 Q150 46 214 38 Q276 34 314 74 Q330 92 324 118 L304 112 Q300 92 284 86 Q276 104 262 112 Z", RED,
                    "M284 86 Q300 92 304 112 L324 118 Q330 92 314 74 Q300 70 284 86 Z", RED_SH,
                    "M164 76 Q176 54 206 48 Q184 64 176 86 Z", RED_HI))
    # --- mặt ---
    p.append(shaded("M136 158 a14 16 0 1 0 6 -28 Z", SKIN))
    p.append(shaded("M264 130 a14 16 0 1 1 6 28 Z", SKIN))
    p.append(shaded("M144 150 Q144 100 200 100 Q256 100 256 150 Q256 196 200 198 Q144 196 144 150 Z", SKIN,
                    "M232 104 Q256 116 256 150 Q256 186 226 196 Q246 160 232 104 Z", SKIN_SH))
    # râu
    beard = [(150, 170, 18), (158, 194, 20), (172, 214, 20), (190, 226, 20), (210, 226, 20), (228, 214, 20), (242, 194, 20), (250, 170, 18), (200, 200, 30), (176, 190, 22), (224, 190, 22)]
    p.append(fluff(beard, FUR, FUR_SH, [(200, 246, 30), (240, 222, 18), (160, 222, 18)]))
    p.append(f'<path d="M184 206 q4 10 2 18 M200 210 q2 10 0 20 M216 206 q-4 10 -2 18" fill="none" stroke="{FUR_SH}" stroke-width="3"/>')
    # ria + mũi + miệng
    p.append(f'<path d="M196 196 Q200 202 204 196" fill="#B83A3A" stroke="{OUT}" stroke-width="3"/>')
    p.append(fluff([(182, 182, 14), (168, 180, 10), (218, 182, 14), (232, 180, 10)], FUR, FUR_SH, [(200, 194, 10)]))
    p.append(f'<circle cx="200" cy="170" r="12" fill="#EE9A88" stroke="{OUT}" stroke-width="4"/><circle cx="196" cy="166" r="3.5" fill="#FFFFFF"/>')
    # mắt + má + lông mày
    for x in (174, 226):
        p.append(f'<ellipse cx="{x}" cy="146" rx="10" ry="13" fill="{OUT}"/><circle cx="{x+3}" cy="141" r="4" fill="#FFFFFF"/><circle cx="{x-3}" cy="151" r="1.8" fill="#FFFFFF"/>')
    p.append('<ellipse cx="160" cy="168" rx="10" ry="6" fill="#F2A0B4"/><ellipse cx="240" cy="168" rx="10" ry="6" fill="#F2A0B4"/>')
    p.append(fluff([(166, 124, 8), (176, 121, 9), (186, 124, 7)], FUR, FUR_SH, [(176, 130, 6)]))
    p.append(fluff([(214, 124, 7), (224, 121, 9), (234, 124, 8)], FUR, FUR_SH, [(224, 130, 6)]))
    # vành lông mũ + quả bông
    brim = [(136, 112, 16), (152, 106, 17), (170, 102, 17), (188, 100, 17), (206, 100, 17), (224, 101, 17), (242, 104, 17), (258, 108, 16), (270, 114, 14)]
    p.append(fluff(brim, FUR, FUR_SH, [(200, 124, 18), (150, 124, 14), (250, 126, 14)]))
    p.append(fluff([(326, 122, 16), (338, 110, 14), (318, 108, 13), (334, 130, 12)], FUR, FUR_SH, [(340, 132, 14)]))
    return svg("Ông già Noel", "\n".join(p))

# ================= BỘ CÔNG CỤ CHUNG =================
SNOW, CREAM, RED, PINE, GN = "#FFFDF8", "#F4E6D0", "#C9362E", "#2F6B4F", "#B9D36C"
PINK, SKY, MINT, BUTTER, GOLD = "#F2B8C6", "#A9D8E6", "#BFE3C8", "#F5D77A", "#E9B949"
BROWN, TAN, PURPLE, EYE, SKIN = "#9A6A45", "#C99A6B", "#8A4FC8", "#D86AC8", "#F6D2B5"
SILVER, ORANGE, BOOT, BLUSH, FUR_SH = "#D6DCE0", "#E8893A", "#3E302A", "#F2A0B4", "#D5E6EA"

def _mix(c, t, k):
    c = [int(c[i:i+2], 16) for i in (1, 3, 5)]; t = [int(t[i:i+2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(a + (b - a) * k):02X}" for a, b in zip(c, t))
dk = lambda c, k=.22: _mix(c, "#2A140A", k)     # tông tối
lt = lambda c, k=.38: _mix(c, "#FFFFFF", k)     # tông sáng

def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    return f"M{cx-rx} {cy} a{rx} {ry} 0 1 0 {2*rx} 0 a{rx} {ry} 0 1 0 {-2*rx} 0 Z"

def S(d, fill, k=8, hi=None, sw=OW, shade=None):
    """Mảng màu đổ bóng tự động: lưỡi liềm tối ở góc dưới-phải, (tùy chọn) vệt sáng."""
    cid = uid("s")
    s = (f'<clipPath id="{cid}"><path d="{d}"/></clipPath>'
         f'<path d="{d}" fill="{shade or dk(fill)}"/>'
         f'<g clip-path="url(#{cid})"><path d="{d}" fill="{fill}" transform="translate({-k} {-k*.85:.1f})"/></g>')
    if hi: s += f'<path d="{hi}" fill="{lt(fill)}" clip-path="url(#{cid})"/>'
    return s + f'<path d="{d}" fill="none" stroke="{OUT}" stroke-width="{sw}"/>'

def O(cx, cy, r, fill, k=None, hi=True, sw=OW):
    """Quả cầu đổ bóng + đốm sáng."""
    k = r * .22 if k is None else k
    h = ell(cx - r * .38, cy - r * .42, r * .22, r * .15) if hi else None
    return S(ell(cx, cy, r), fill, k, h, sw)

def limb(d, color, w=26):
    """Tay/chân/gậy: nét dày có viền."""
    return (f'<path d="{d}" fill="none" stroke="{OUT}" stroke-width="{w+12}"/>'
            f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}"/>')

def line(d, c=OUT, w=4):
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"/>'

def star_d(cx, cy, R, r=None, n=5, rot=-90):
    import math
    r = R * .45 if r is None else r
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n); rr = R if i % 2 == 0 else r
        pts.append(f"{cx + rr*math.cos(a):.1f} {cy + rr*math.sin(a):.1f}")
    return "M" + " L".join(pts) + " Z"

def FL(cs, fill=SNOW, shade=FUR_SH):
    return fluff(cs, fill, shade)

def row(x0, x1, y, r, step=None):
    step = step or r * 1.15
    n = max(2, round((x1 - x0) / step) + 1)
    return [(round(x0 + (x1 - x0) * i / (n - 1), 1), y, r) for i in range(n)]

def big_eyes(x1, x2, y, rx=11, ry=14):
    s = ""
    for x in (x1, x2):
        s += (f'<path d="{ell(x, y, rx, ry)}" fill="{OUT}"/><circle cx="{x+rx*.3:.1f}" cy="{y-ry*.35:.1f}" r="{rx*.42:.1f}" fill="#FFFFFF"/>'
              f'<circle cx="{x-rx*.3:.1f}" cy="{y+ry*.38:.1f}" r="{rx*.18:.1f}" fill="#FFFFFF"/>')
    return s
def calm_eyes(x1, x2, y, w=24, sw=6):
    return "".join(line(f"M{x-w/2} {y} Q{x} {y+w*.45} {x+w/2} {y}", OUT, sw) for x in (x1, x2))
def happy_eyes(x1, x2, y, w=24, sw=6):
    return "".join(line(f"M{x-w/2} {y} Q{x} {y-w*.5} {x+w/2} {y}", OUT, sw) for x in (x1, x2))
def blush(x, y, rx=14, ry=8):
    return f'<path d="{ell(x, y, rx, ry)}" fill="{BLUSH}"/>'
def smile(x, y, w=20, sw=5):
    return line(f"M{x-w/2} {y} Q{x} {y+w*.55} {x+w/2} {y}", OUT, sw)
def open_mouth(x, y, rx=11, ry=13):
    return (f'<path d="{ell(x, y, rx, ry)}" fill="#8E2A2A" stroke="{OUT}" stroke-width="5"/>'
            f'<path d="{ell(x, y+ry*.45, rx*.6, ry*.35)}" fill="#F08AA0"/>')
def gift(x, y, w, h, c, rib):
    m = x + w / 2
    return (S(f"M{x} {y} H{x+w} V{y+h} H{x} Z", c, 6) +
            f'<path d="M{m-5} {y} H{m+5} V{y+h} H{m-5} Z" fill="{rib}" stroke="{OUT}" stroke-width="3"/>' +
            S(f"M{m} {y} C{m-8} {y-18} {m-26} {y-16} {m-18} {y-3} Z", rib, 3, sw=4) +
            S(f"M{m} {y} C{m+8} {y-18} {m+26} {y-16} {m+18} {y-3} Z", rib, 3, sw=4))
def note(x, y, c=OUT):
    return (line(f"M{x} {y} V{y-34} L{x+20} {y-40} V{y-6}", OUT, 5) +
            f'<path d="{ell(x-7, y, 9, 7)}" fill="{c}" stroke="{OUT}" stroke-width="4"/><path d="{ell(x+13, y-6, 9, 7)}" fill="{c}" stroke="{OUT}" stroke-width="4"/>')
def spark(x, y, r=12, c=GOLD):
    return S(f"M{x} {y-r} Q{x} {y} {x+r} {y} Q{x} {y} {x} {y+r} Q{x} {y} {x-r} {y} Q{x} {y} {x} {y-r} Z", c, 2, sw=4)
def flake(x, y, r, c=SKY):
    d = f"M{x} {y-r} V{y+r} M{x-r*.87:.1f} {y-r/2:.1f} L{x+r*.87:.1f} {y+r/2:.1f} M{x-r*.87:.1f} {y+r/2:.1f} L{x+r*.87:.1f} {y-r/2:.1f}"
    return limb(d, c, 6)

# ================= GNOME CHIBI TOÀN THÂN =================
HEAD = "M110 178 Q110 100 200 100 Q290 100 290 178 Q290 254 200 254 Q110 254 110 178 Z"
def _ears():
    s = ""
    for d, st in (("M124 150 Q70 128 58 170 Q62 214 124 206 Z", "M74 158 h12 v34 h-12 Z"),
                  ("M276 150 Q330 128 342 170 Q338 214 276 206 Z", "M314 158 h12 v34 h-12 Z")):
        s += S(d, GN, 7) + f'<path d="{st}" fill="{PURPLE}" stroke="{OUT}" stroke-width="3" rx="6"/>'
    return s
def _star_eye(x):
    return (f'<path d="{ell(x, 186, 29)}" fill="#FFFFFF" stroke="{OUT}" stroke-width="5"/>' +
            O(x + 2, 188, 21, EYE, 5, hi=False, sw=3) +
            f'<path d="{star_d(x+2, 188, 11)}" fill="#FFFFFF"/><circle cx="{x-8}" cy="178" r="5" fill="#FFFFFF"/>')
def g_eyes(kind):
    if kind == "closed": return happy_eyes(168, 232, 194, 34, 7)
    if kind == "wink":   return happy_eyes(168, 999, 194, 34, 7) + _star_eye(232)
    return _star_eye(168) + _star_eye(232)
G_BROWS = {"stern": line("M134 146 L188 160 M266 146 L212 160", OUT, 8),
           "raised": line("M140 152 Q162 138 186 148 M214 148 Q238 138 260 152", OUT, 7), None: ""}
G_MOUTH = {"smile": f'<path d="M187 222 L213 222 L200 236 Z" fill="{CREAM}" stroke="{OUT}" stroke-width="4"/>',
           "open": open_mouth(200, 232), "grin": f'<path d="M176 220 Q200 256 224 220 Z" fill="#8E2A2A" stroke="{OUT}" stroke-width="5"/>'
                                                  f'<path d="M188 240 Q200 234 212 240 Q206 248 200 248 Q194 248 188 240 Z" fill="#F08AA0"/>',
           "smirk": line("M184 228 Q204 238 220 222", OUT, 5), "o": open_mouth(200, 230, 8, 9)}

def gnome(label, coat, hat, eye="star", brows=None, mouth="smile", back="", front="", face="",
          hands=((124, 304), (276, 304)), wear="", neck="", dress=False, feet="shoes", buttons=True, hat_back=""):
    p = [back]
    if not dress:
        pants = dk(coat, .35)
        p += [S("M168 318 H196 V350 H168 Z", pants, 4), S("M204 318 H232 V350 H204 Z", pants, 4)]
        if feet == "skates":
            p += [S("M160 336 H198 V362 Q178 368 160 362 Z", SNOW, 4), S("M202 336 H240 V362 Q222 368 202 362 Z", SNOW, 4),
                  line("M154 376 H204 M196 376 V366 M162 376 V366", "#8C8C8C", 5), line("M198 376 H248 M240 376 V366 M206 376 V366", "#8C8C8C", 5)]
        else:
            p += [S(ell(180, 356, 24, 13), BOOT, 4, ell(172, 350, 9, 4)), S(ell(220, 356, 24, 13), BOOT, 4, ell(212, 350, 9, 4))]
        p.append(S("M152 236 Q134 292 142 336 Q200 348 258 336 Q266 292 248 236 Z", coat, 10, "M160 250 Q150 286 154 320 L164 320 Q160 284 170 252 Z"))
        if buttons:
            p.append(O(200, 272, 6, lt(coat, .6), 2, hi=False, sw=3) + O(200, 300, 6, lt(coat, .6), 2, hi=False, sw=3))
    else:
        p.append(S("M152 236 Q118 316 108 352 Q200 368 292 352 Q282 316 248 236 Z", coat, 10, "M160 252 Q140 300 132 336 L144 338 Q152 298 170 254 Z"))
    p.append(neck)
    (lx, ly), (rx, ry) = hands
    p.append(limb(f"M164 252 Q{(164+lx)/2-14:.0f} {(252+ly)/2:.0f} {lx} {ly}", coat, 28))
    p.append(limb(f"M236 252 Q{(236+rx)/2+14:.0f} {(252+ry)/2:.0f} {rx} {ry}", coat, 28))
    p.append(hat_back)
    p.append(_ears())
    p.append(S(HEAD, GN, 12, "M132 160 Q138 120 176 110 Q150 132 146 166 Z"))
    p.append(hat)
    p += [g_eyes(eye), G_BROWS[brows], face, blush(134, 220), blush(266, 220), G_MOUTH[mouth], wear, front]
    p.append(O(lx, ly, 16, GN, 4) + O(rx, ry, 16, GN, 4))
    return svg(label, "\n".join(x for x in p if x))

# ---------- mũ ----------
def cone(c):
    return (S("M138 136 Q168 78 200 16 Q232 78 262 136 Z", c, 9, "M160 120 Q178 80 196 40 Q186 86 176 122 Z") +
            FL(row(130, 270, 132, 17)) + FL([(200, 18, 15), (188, 24, 10), (212, 24, 10)]))
def beanie(c):
    s = S("M130 140 Q130 56 200 56 Q270 56 270 140 Z", c, 9)
    s += line(" ".join(f"M{x} 128 Q{x+2} 96 {x+4} 70" for x in (160, 180, 200, 220, 240)), dk(c), 3)
    s += S("M124 122 Q200 110 276 122 L276 146 Q200 134 124 146 Z", CREAM, 4)
    return s + FL([(200, 52, 17), (188, 58, 11), (212, 58, 11)], CREAM, dk(CREAM, .12))
def toque():
    return (FL([(158, 84, 30), (200, 62, 36), (242, 84, 30), (180, 98, 22), (220, 98, 22)]) +
            S("M148 98 H252 V140 Q200 132 148 140 Z", SNOW, 5, shade=FUR_SH) + line("M178 106 V130 M200 106 V130 M222 106 V130", FUR_SH, 4))
def cap(c):
    return (S("M128 146 Q128 74 200 74 Q272 74 272 146 Z", c, 9) +
            S("M204 140 Q262 128 296 148 Q256 162 202 152 Z", dk(c, .3), 4) + O(200, 96, 10, GOLD, 2))
def beret(c):
    return (S("M122 146 Q110 96 200 90 Q294 92 280 140 Q200 122 122 146 Z", c, 8) + limb("M200 90 Q200 78 210 72", dk(c), 6))
def tiara():
    return (S("M156 128 L162 84 L180 108 L200 72 L220 108 L238 84 L244 128 Q200 118 156 128 Z", GOLD, 5) +
            O(200, 74, 7, PINK, 2) + O(162, 84, 6, MINT, 2) + O(238, 84, 6, MINT, 2))
def ice_crown():
    return (S("M138 130 L144 66 L170 98 L200 52 L230 98 L256 66 L262 130 Q200 116 138 130 Z", SKY, 7) +
            O(144, 66, 7, BUTTER, 2) + O(200, 52, 9, PINK, 2) + O(256, 66, 7, BUTTER, 2))
def halo():
    return (f'<path d="{ell(200, 62, 58, 15)}" fill="none" stroke="{OUT}" stroke-width="18"/>'
            f'<path d="{ell(200, 62, 58, 15)}" fill="none" stroke="{GOLD}" stroke-width="8"/>')
def headphones():
    return (limb("M112 176 Q104 70 200 70 Q296 70 288 176", "#5A4842", 12) +
            S("M92 150 h34 v56 h-34 Z", PINK, 5) + S("M274 150 h34 v56 h-34 Z", PINK, 5))
def star_hat():
    return S(star_d(200, 84, 34), GOLD, 6) + spark(244, 54, 9, SNOW)
GOGGLES = (limb("M112 150 H288", "#5A4842", 8) + O(170, 148, 20, SKY, 4, sw=7) + O(230, 148, 20, SKY, 4, sw=7))

def scarf(c, side=1):
    tx = 200 + side * 38
    return (S(f"M{tx-15} 252 L{tx-17} 304 L{tx+15} 304 L{tx+15} 248 Z", c, 5) +
            line(f"M{tx-10} 304 V314 M{tx} 304 V314 M{tx+10} 304 V314", OUT, 4) +
            S("M128 232 Q200 268 272 232 L274 254 Q200 292 126 254 Z", c, 6))

# ================= TỪNG NHÂN VẬT =================
def c02():
    p = [FL([(110, 352, 26), (150, 360, 26), (200, 362, 28), (250, 360, 26), (290, 352, 26)]),
         S("M182 316 H218 V356 H182 Z", BROWN, 5),
         S("M60 324 L200 150 L340 324 Q300 312 270 324 Q235 312 200 324 Q165 312 130 324 Q95 312 60 324 Z", PINE, 12),
         S("M92 238 L200 104 L308 238 Q276 226 254 238 Q227 226 200 238 Q173 226 146 238 Q119 226 92 238 Z", PINE, 10),
         S("M126 162 L200 46 L274 162 Q250 150 233 162 Q216 150 200 162 Q184 150 167 162 Q150 150 126 162 Z", PINE, 8),
         FL([(178, 92, 13), (200, 78, 15), (222, 92, 13)]), FL(row(96, 140, 236, 13)), FL(row(262, 306, 236, 13)),
         S(star_d(200, 40, 34), GOLD, 6),
         O(150, 196, 13, BUTTER), O(254, 186, 13, PINK), O(200, 130, 11, SKY), O(116, 300, 12, PINK), O(290, 296, 12, BUTTER),
         calm_eyes(172, 228, 262, 28, 7), smile(200, 282, 26, 6), blush(146, 280), blush(254, 280)]
    return svg("Cây thông cổ thụ", "\n".join(p))

def c05():
    p = [S("M160 300 H186 V356 H160 Z", TAN, 5), S("M214 300 H240 V356 H214 Z", TAN, 5),
         S("M156 344 H190 V364 H156 Z", "#5A3A26", 3), S("M210 344 H244 V364 H210 Z", "#5A3A26", 3),
         S("M140 250 Q132 330 200 332 Q268 330 260 250 Q200 226 140 250 Z", TAN, 10),
         limb("M156 118 Q140 76 112 56 M140 88 L108 92 M148 102 L122 74", "#7A4E30", 14),
         limb("M244 118 Q260 76 288 56 M260 88 L292 92 M252 102 L278 74", "#7A4E30", 14),
         S("M128 140 Q88 130 82 156 Q96 176 132 168 Z", TAN, 6), S("M272 140 Q312 130 318 156 Q304 176 268 168 Z", TAN, 6),
         S("M128 176 Q126 106 200 104 Q274 106 272 176 Q270 236 200 240 Q130 236 128 176 Z", TAN, 12, "M146 150 Q156 118 186 112 Q160 132 156 160 Z"),
         S(ell(200, 214, 42, 28), "#EAD2B0", 6), O(200, 198, 13, "#5A3A26", 3),
         big_eyes(166, 234, 172, 12, 15), line("M150 146 L180 154 M250 146 L220 154", OUT, 7),
         smile(200, 222, 18, 5), blush(150, 200), blush(250, 200),
         S("M150 240 Q200 262 250 240 L252 256 Q200 280 148 256 Z", RED, 5),
         line("M200 266 V274", OUT, 4), O(200, 286, 13, GOLD, 3), line("M192 290 H208", OUT, 4)]
    return svg("Tuần lộc dẫn đầu", "\n".join(p))

def c06():
    W2 = "#F7F5EE"
    p = [S(ell(168, 352, 30, 16), W2, 4, shade=FUR_SH), S(ell(232, 352, 30, 16), W2, 4, shade=FUR_SH),
         O(168, 354, 9, PINK, 2, hi=False, sw=3), O(232, 354, 9, PINK, 2, hi=False, sw=3),
         S("M130 340 Q112 250 200 236 Q288 250 270 340 Q200 356 130 340 Z", W2, 12, shade=FUR_SH),
         S(ell(200, 300, 40, 30), "#FFFFFF", 4, shade=FUR_SH),
         limb("M140 266 Q120 296 132 318", W2, 30), limb("M260 266 Q280 296 268 318", W2, 30),
         O(124, 110, 26, W2, 5), O(276, 110, 26, W2, 5), O(124, 110, 13, PINK, 3, hi=False, sw=3), O(276, 110, 13, PINK, 3, hi=False, sw=3),
         S(ell(200, 170, 82, 74), W2, 12, ell(162, 130, 22, 14), shade=FUR_SH),
         S(ell(200, 196, 34, 24), CREAM, 5), S(ell(200, 182, 14, 10), "#4A2C1C", 3),
         big_eyes(166, 234, 158, 10, 13), smile(200, 206, 20, 5), blush(140, 192), blush(260, 192),
         scarf(RED, 1).replace("M128 232 Q200 268 272 232 L274 254 Q200 292 126 254 Z", "M124 226 Q200 264 276 226 L278 250 Q200 290 122 250 Z")]
    return svg("Gấu Bắc Cực", "\n".join(p))

def c10():
    BR, BRD = "#B83A3A", "#8E2A2A"
    bricks = "M70 140 H330 M70 190 H120 M280 190 H330 M70 240 H120 M280 240 H330 M70 290 H120 M280 290 H330 M140 100 V140 M260 100 V140 M95 140 V190 M305 190 V240 M95 240 V290 M305 290 V340"
    p = [S("M70 100 H330 V352 H70 Z", BR, 12), line(bricks, BRD, 5),
         S("M120 352 V232 Q120 172 200 172 Q280 172 280 232 V352 Z", "#4A2B1A", 6, shade="#2E1A10"),
         limb("M138 338 L262 318", BROWN, 22), limb("M138 318 L262 338", "#B07A50", 22),
         S("M144 330 Q130 264 172 228 Q170 252 188 260 Q190 216 222 196 Q214 240 238 258 Q266 290 252 330 Z", "#F0913A", 6),
         S("M164 330 Q156 290 186 266 Q194 290 210 288 Q228 306 222 330 Z", BUTTER, 4),
         happy_eyes(184, 206, 304, 14, 5), smile(195, 314, 12, 4),
         S("M50 80 H350 V104 H50 Z", BROWN, 6), FL(row(52, 348, 78, 13)),
         S("M86 104 V136 H72 Q56 136 58 152 Q62 166 82 164 H104 V104 Z", MINT, 5), FL([(94, 110, 9), (82, 110, 9)]),
         S("M314 104 V136 H300 Q284 136 286 152 Q290 166 310 164 H332 V104 Z", PINK, 5), FL([(322, 110, 9), (310, 110, 9)])]
    return svg("Lò sưởi tí tách", "\n".join(p))

def c13():
    p = [limb("M120 236 L64 192 M80 204 L70 176", BROWN, 9), limb("M280 236 L336 192 M320 204 L330 176", BROWN, 9),
         O(60, 186, 15, RED, 3), O(340, 186, 15, RED, 3),
         O(200, 290, 82, "#FFFFFF", 14), O(200, 268, 8, "#3A2A24", 2), O(200, 300, 8, "#3A2A24", 2), O(200, 332, 8, "#3A2A24", 2),
         O(200, 156, 70, "#FFFFFF", 12),
         beanie(MINT).replace("M130 140 Q130 56", "M134 132 Q134 56"),
         big_eyes(172, 228, 150, 10, 13), S("M200 170 L254 180 L200 190 Z", ORANGE, 4),
         "".join(f'<circle cx="{x}" cy="{y}" r="4.5" fill="#3A2A24"/>' for x, y in ((174, 200), (186, 207), (200, 209), (214, 207), (226, 200))),
         blush(148, 186), blush(252, 186), scarf(RED, -1).replace("M128 232 Q200 268 272 232 L274 254 Q200 292 126 254 Z", "M136 212 Q200 246 264 212 L266 234 Q200 268 134 234 Z")]
    return svg("Người tuyết", "\n".join(p))

def c14():
    p = [limb("M40 352 Q200 330 360 352", BROWN, 16), S(ell(150, 344, 34, 10), PINE, 3), O(186, 344, 8, RED, 2),
         line("M170 334 V350 M182 334 V350 M218 334 V350 M230 334 V350", ORANGE, 6),
         S("M118 96 L134 52 L162 88 Z", "#FFFFFF", 4, shade=FUR_SH), S("M282 96 L266 52 L238 88 Z", "#FFFFFF", 4, shade=FUR_SH),
         S("M200 70 Q316 78 312 214 Q308 336 200 338 Q92 336 88 214 Q84 78 200 70 Z", "#FFFFFF", 14, shade=FUR_SH),
         S("M96 190 Q70 270 130 316 Q130 246 96 190 Z", CREAM, 6), S("M304 190 Q330 270 270 316 Q270 246 304 190 Z", CREAM, 6),
         line("M160 252 l8 8 l8 -8 M206 270 l8 8 l8 -8 M174 296 l8 8 l8 -8 M238 236 l8 8 l8 -8 M146 284 l8 8 l8 -8", "#8C8C8C", 4),
         O(160, 160, 38, BUTTER, 6), O(240, 160, 38, BUTTER, 6), O(160, 168, 17, OUT, 3, hi=False), O(240, 168, 17, OUT, 3, hi=False),
         '<circle cx="166" cy="162" r="5" fill="#FFF"/><circle cx="246" cy="162" r="5" fill="#FFF"/>',
         S("M120 154 Q160 118 200 154 Q160 140 120 154 Z", "#FFFFFF", 3), S("M200 154 Q240 118 280 154 Q240 140 200 154 Z", "#FFFFFF", 3),
         S("M186 192 L214 192 L200 216 Z", ORANGE, 3)]
    return svg("Cú tuyết", "\n".join(p))

def c18():
    p = [limb("M190 70 L174 116 M210 70 L226 116", RED, 10),
         S("M200 76 Q118 76 114 196 Q110 284 74 316 H326 Q290 284 286 196 Q282 76 200 76 Z", GOLD, 14, "M146 130 Q156 98 186 90 Q160 118 156 190 L146 190 Z"),
         S("M64 310 H336 V340 Q200 352 64 340 Z", GOLD, 6), O(200, 362, 20, BROWN, 4),
         S("M200 78 C188 44 146 44 152 68 C156 84 182 86 200 78 Z", RED, 5), S("M200 78 C212 44 254 44 248 68 C244 84 218 86 200 78 Z", RED, 5), O(200, 76, 11, RED, 3),
         S("M168 64 Q150 34 180 26 Q178 50 196 60 Z", PINE, 4), S("M232 64 Q250 34 220 26 Q222 50 204 60 Z", PINE, 4),
         calm_eyes(168, 232, 200, 30, 7), open_mouth(200, 244, 12, 15), blush(146, 230), blush(254, 230)]
    return svg("Chuông nhà thờ", "\n".join(p))

def c22():
    p = [S(ell(176, 362, 22, 11), BOOT, 4), S(ell(224, 362, 22, 11), BOOT, 4),
         S("M136 238 Q106 320 102 354 Q200 372 298 354 Q294 320 264 238 Z", RED, 12, "M148 256 Q128 300 122 338 L134 340 Q142 298 160 256 Z"),
         FL(row(104, 296, 352, 15)),
         S("M164 260 H236 V340 Q200 352 164 340 Z", "#FFFFFF", 6, shade=FUR_SH), S("M176 300 H224 V320 H176 Z", PINK, 3),
         limb("M148 254 Q130 286 150 306", RED, 28), limb("M252 254 Q270 286 250 306", RED, 28),
         S("M140 300 Q200 286 260 300 Q258 318 200 322 Q142 318 140 300 Z", SILVER, 5),
         O(176, 296, 13, TAN, 3), O(204, 292, 13, TAN, 3), O(230, 298, 13, TAN, 3),
         O(150, 306, 15, SKIN, 3), O(250, 306, 15, SKIN, 3),
         FL([(200, 70, 30), (180, 80, 20), (220, 80, 20)]), S("M162 66 C150 50 130 54 134 68 C138 78 152 78 162 66 Z", RED, 3),
         FL([(200, 104, 50), (150, 122, 32), (250, 122, 32), (136, 164, 24), (264, 164, 24)]),
         S(ell(200, 172, 66, 64), SKIN, 10),
         S("M138 150 Q146 108 200 110 Q254 108 262 150 Q236 128 200 130 Q164 128 138 150 Z", "#FFFFFF", 4, shade=FUR_SH),
         FL(row(152, 248, 244, 12)),
         f'<path d="{ell(170, 174, 22)}" fill="none" stroke="{OUT}" stroke-width="5"/><path d="{ell(230, 174, 22)}" fill="none" stroke="{OUT}" stroke-width="5"/>' + line("M192 174 H208", OUT, 5),
         happy_eyes(170, 230, 180, 20, 5), O(200, 196, 9, "#EE9A88", 2), smile(200, 214, 22, 5), blush(150, 204), blush(250, 204)]
    return svg("Bà Noel", "\n".join(p))

def c25():
    p = [S(star_d(200, 196, 168, 76), GOLD, 16, "M150 150 Q170 100 196 60 Q186 120 168 170 Z"),
         big_eyes(170, 230, 196, 13, 16), f'<path d="M176 232 Q200 268 224 232 Z" fill="#8E2A2A" stroke="{OUT}" stroke-width="5"/>',
         blush(142, 232, 16, 9), blush(258, 232, 16, 9),
         spark(62, 70, 18), spark(344, 78, 14), spark(350, 300, 15, SNOW), spark(52, 286, 12, SNOW)]
    return svg("Ngôi sao đỉnh thông", "\n".join(p))

def _bell(cx, cy, c):
    return (O(cx, cy, 70, c, 12) + line(f"M{cx-36} {cy+40} Q{cx} {cy+54} {cx+36} {cy+40}", OUT, 7) + O(cx, cy + 48, 8, OUT, 2, hi=False) +
            O(cx, cy - 72, 11, c, 3) + happy_eyes(cx - 22, cx + 22, cy - 6, 20, 6) + smile(cx, cy + 12, 16, 5) + blush(cx - 40, cy + 8) + blush(cx + 40, cy + 8))
def c29():
    p = [limb("M200 82 Q152 92 120 140 M200 82 Q258 98 282 166", RED, 9),
         _bell(116, 222, GOLD), _bell(282, 246, SILVER),
         S("M200 82 C186 48 140 48 146 74 C150 90 178 92 200 82 Z", RED, 5), S("M200 82 C214 48 260 48 254 74 C250 90 222 92 200 82 Z", RED, 5),
         S("M170 70 Q152 36 184 28 Q182 54 198 64 Z", PINE, 4), S("M230 70 Q248 36 216 28 Q218 54 202 64 Z", PINE, 4), O(200, 80, 12, RED, 3)]
    return svg("Chuông leng keng", "\n".join(p))

def c30():
    arm = "M200 200 V52 M200 96 L172 68 M200 96 L228 68 M200 140 L178 120 M200 140 L222 120"
    p = ["".join(f'<g transform="rotate({a} 200 200)">{limb(arm, SKY, 14)}</g>' for a in range(0, 360, 60)),
         "".join(f'<g transform="rotate({a} 200 200)">{O(200, 46, 10, "#FFFFFF", 2)}</g>' for a in range(0, 360, 60)),
         O(200, 200, 60, "#FFFFFF", 10), happy_eyes(178, 222, 194, 22, 6), smile(200, 214, 16, 5), blush(164, 212), blush(236, 212),
         spark(64, 330, 12, SKY), spark(340, 64, 10, SKY)]
    return svg("Bông tuyết", "\n".join(p))

def c33():
    p = [limb("M30 352 Q200 330 370 356", BROWN, 16), S("M60 346 Q92 316 128 342 Q94 360 60 346 Z", PINE, 4), O(126, 346, 10, RED, 2), O(142, 352, 10, RED, 2),
         S("M290 220 L370 180 L356 252 Z", "#7A4E30", 6),
         O(214, 232, 108, BROWN, 16),
         S("M120 200 Q112 290 186 324 Q262 334 280 268 Q244 212 192 192 Q150 180 120 200 Z", "#E07A4A", 10),
         S("M236 246 Q292 248 306 296 Q262 300 236 246 Z", "#7A4E30", 5),
         S("M112 182 L70 194 L112 206 Z", GOLD, 3), big_eyes(152, 999, 168, 12, 15), blush(150, 196),
         line("M184 334 V356 M222 334 V356", ORANGE, 7), note(60, 120), note(110, 70)]
    return svg("Chim cổ đỏ", "\n".join(p))

def c37():
    cane = "M250 372 V150 Q250 66 180 66 Q116 66 116 136"
    p = [f'<path d="{cane}" fill="none" stroke="{OUT}" stroke-width="72"/>',
         f'<path d="{cane}" fill="none" stroke="#FFFFFF" stroke-width="60"/>',
         f'<path d="{cane}" fill="none" stroke="{RED}" stroke-width="60" stroke-dasharray="22 26" stroke-linecap="butt"/>',
         f'<path d="M232 150 V360" fill="none" stroke="#FFFFFF" stroke-width="10" opacity=".55"/>',
         O(250, 238, 44, "#FFFFFF", 7), big_eyes(234, 266, 232, 8, 10), smile(250, 254, 14, 4), blush(222, 250, 9, 5), blush(278, 250, 9, 5),
         S("M250 312 C232 290 196 296 206 318 C214 330 236 326 250 312 Z", PINE, 4), S("M250 312 C268 290 304 296 294 318 C286 330 264 326 250 312 Z", PINE, 4), O(250, 312, 11, RED, 3),
         spark(72, 250, 16), spark(340, 110, 12, SNOW)]
    return svg("Kẹo gậy", "\n".join(p))

def c38():
    p = [S("M74 210 L102 98 L330 98 L302 210 Z", PINK, 10), S("M96 196 L118 112 L310 112 L288 196 Z", "#F7D4DE", 4),
         limb("M192 196 V158", "#8C8C8C", 6), S(star_d(192, 140, 26), GOLD, 4),
         S("M66 210 H316 V350 Q190 362 66 350 Z", BUTTER, 14, "M82 226 Q78 280 84 330 L96 330 Q92 280 96 226 Z"),
         S("M60 198 H322 V222 H60 Z", GOLD, 5),
         limb("M316 280 H346 V244 H366", "#5A4842", 8), O(368, 244, 12, GOLD, 3),
         happy_eyes(162, 222, 280, 26, 6), smile(192, 304, 20, 5), blush(132, 300), blush(252, 300),
         note(92, 76, RED), note(290, 64, PINE)]
    return svg("Hộp nhạc", "\n".join(p))

def wings(c1, c2=None):
    c2 = c2 or c1
    return (S("M150 276 C110 220 40 226 30 274 C50 282 56 304 80 300 C84 324 118 330 140 310 Z", c1, 8, shade=None if c1 != SNOW else FUR_SH) +
            S("M250 276 C290 220 360 226 370 274 C350 282 344 304 320 300 C316 324 282 330 260 310 Z", c2, 8, shade=None if c2 != SNOW else FUR_SH))

G = {}
G[3] = lambda: gnome("Vua Tuyết", SKY, ice_crown(), brows="stern",
    back=S("M140 236 Q100 320 96 360 H304 Q300 320 260 236 Z", RED, 12),
    neck=FL(row(140, 260, 244, 16)) + "".join(f'<circle cx="{x}" cy="250" r="4" fill="#3A2A24"/>' for x in (160, 200, 240)),
    front=limb("M300 360 L336 110", BROWN, 12) + O(340, 96, 28, "#FFFFFF", 5) + flake(340, 96, 17), hands=((126, 306), (310, 280)), buttons=False)
G[4] = lambda: gnome("Người giữ Sổ Ngoan – Hư", PINE, cone(BROWN),
    face=f'<path d="{ell(168, 186, 34)}" fill="none" stroke="{OUT}" stroke-width="6"/><path d="{ell(232, 186, 34)}" fill="none" stroke="{OUT}" stroke-width="6"/>' + line("M202 186 H198", OUT, 6),
    front=(S("M132 286 L200 298 L200 360 L132 348 Z", SNOW, 6, shade=FUR_SH) + S("M200 298 L268 286 L268 348 L200 360 Z", SNOW, 6, shade=FUR_SH) +
           line("M150 322 L162 334 L184 310", PINE, 7) + line("M220 312 L244 336 M244 312 L220 336", RED, 7)),
    hands=((132, 318), (268, 318)))
G[7] = lambda: gnome("Bác lái xe trượt tuyết", RED, beanie(SKY) + GOGGLES, brows="raised", mouth="open",
    front=limb("M138 300 Q200 372 262 300", BROWN, 9) + O(200, 334, 13, GOLD, 3), hands=((138, 300), (262, 300)))
G[8] = lambda: gnome("Bác tìm cây thông", BROWN, beanie(RED), eye="closed",
    front=S("M300 344 H320 V368 H300 Z", BROWN, 3) + S("M252 348 L310 238 L368 348 Z", PINE, 8) + S("M264 296 L310 196 L356 296 Z", PINE, 7) + FL([(298, 226, 10), (310, 214, 11), (322, 226, 10)]),
    hands=((124, 304), (290, 300)))
G[9] = lambda: gnome("Bác thợ bánh gừng", CREAM, toque(), mouth="grin", buttons=False,
    neck=S("M160 250 H240 V334 Q200 342 160 334 Z", "#FFFFFF", 6, shade=FUR_SH),
    front=(S("M94 196 C76 196 74 218 86 224 L62 232 C52 238 60 250 70 246 L84 242 L76 274 C74 284 86 286 92 278 L98 262 L104 278 C110 286 122 284 120 274 L112 242 L126 246 C136 250 144 238 134 232 L110 224 C122 218 120 196 94 196 Z", TAN, 6) +
           '<circle cx="88" cy="210" r="3.5" fill="#3A2A24"/><circle cx="100" cy="210" r="3.5" fill="#3A2A24"/>' + line("M86 220 Q94 226 102 220", "#FFFFFF", 3) +
           line("M66 238 L74 236 M118 236 L126 238", "#FFFFFF", 3) + O(94, 240, 4, RED, 1, hi=False, sw=2) + O(94, 254, 4, MINT, 1, hi=False, sw=2)),
    hands=((112, 262), (276, 304)))
G[11] = lambda: gnome("Trưởng làng Noel", RED, cone(PINE), mouth="o",
    face=FL([(186, 226, 11), (172, 222, 8), (214, 226, 11), (228, 222, 8)]),
    neck=limb("M164 246 Q200 300 236 246", GOLD, 6) + O(200, 296, 16, GOLD, 4) + S(star_d(200, 296, 8), "#C08E2A", 1, sw=2),
    front=S("M270 250 h30 v74 h-30 Z", CREAM, 5) + O(285, 250, 9, dk(CREAM), 2, hi=False, sw=4) + line("M278 270 H292 M278 284 H292 M278 298 H292", OUT, 3),
    hands=((124, 304), (270, 292)), buttons=False)
G[12] = lambda: gnome("Phát thanh viên Đài Bắc Cực", SKY, headphones(), eye="closed", mouth="open",
    front=limb("M200 372 V320", "#5A4842", 10) + S(ell(200, 286, 22, 32), SILVER, 5) + line("M184 276 H216 M184 290 H216", dk(SILVER, .3), 3),
    hands=((176, 300), (224, 300)), buttons=False)
G[15] = lambda: gnome("Ông chủ tiệm đồ chơi", PINE, cone(BUTTER), mouth="grin",
    neck=S("M176 244 L200 256 L224 244 L224 270 L200 258 L176 270 Z", RED, 3) + O(200, 257, 6, dk(RED), 1, hi=False, sw=3),
    front=gift(58, 290, 66, 56, PINK, RED) + gift(66, 236, 50, 46, SKY, GOLD), hands=((122, 300), (276, 304)), buttons=False)
G[16] = lambda: gnome("Thợ chế tạo đồ chơi", SKY, cone(BROWN) + GOGGLES,
    front=(limb("M282 300 L322 230", SILVER, 12) + S("M310 206 A22 22 0 1 1 338 236 L326 226 L320 214 Z", SILVER, 4) +
           S("M48 318 H112 V352 H48 Z", RED, 5) + S("M80 290 H102 V318 H80 Z", RED, 4) + O(62, 358, 11, "#5A4842", 3) + O(98, 358, 11, "#5A4842", 3)),
    hands=((126, 304), (284, 298)))
G[17] = lambda: gnome("Chú lùn quản xưởng", RED, cone(PINE), brows="raised", mouth="open",
    front=S("M56 248 H124 V340 H56 Z", BROWN, 6) + S("M68 262 H112 V328 H68 Z", "#FFFFFF", 3) + S("M74 240 H106 V256 H74 Z", SILVER, 3) + line("M76 280 H104 M76 296 H104 M76 312 H94", OUT, 4),
    hands=((120, 290), (276, 304)))
G[19] = lambda: gnome("Diễn viên kịch Giáng Sinh", PINK, beret(RED), eye="wink", mouth="grin",
    front=(limb("M298 300 L306 340", BROWN, 7) + S("M262 228 Q306 208 344 230 Q350 290 302 302 Q260 290 262 228 Z", BUTTER, 6) +
           happy_eyes(284, 324, 254, 20, 5) + f'<path d="M286 274 Q304 296 322 274 Z" fill="#8E2A2A" stroke="{OUT}" stroke-width="4"/>'),
    hands=((124, 304), (300, 312)))
G[20] = lambda: gnome("Thám tử tìm quà thất lạc", BROWN, cap(TAN), brows="raised", mouth="smirk",
    neck=S("M160 240 L200 270 L240 240 L232 262 L200 282 L168 262 Z", dk(BROWN, .15), 3),
    front=limb("M282 304 L312 262", "#5A3A26", 12) + O(330, 232, 34, SKY, 6, sw=10) + line("M310 220 Q318 206 334 206", "#FFFFFF", 5),
    hands=((124, 304), (284, 302)))
G[21] = lambda: gnome("Chú lùn", PINE, cone(RED), eye="wink", mouth="grin",
    back=gift(262, 250, 80, 72, BUTTER, RED), hands=((96, 210), (268, 296)))
G[23] = lambda: gnome("Bếp trưởng tiệc Giáng Sinh", "#FFFFFF", toque(), brows="raised", mouth="open", buttons=False, wear=scarf(RED, -1),
    front=(S(ell(200, 346, 98, 22), SILVER, 5) + S("M128 340 Q128 276 200 276 Q272 276 272 340 Z", "#C8783E", 10, "M146 320 Q150 296 176 288 Q160 304 158 322 Z") +
           limb("M262 300 L296 280", "#FFFFFF", 12) + limb("M138 300 L104 280", "#FFFFFF", 12)),
    hands=((112, 340), (288, 340)))
G[24] = lambda: gnome("Cô giáo trường Tuần lộc", MINT, cone(PINK),
    front=(S("M28 226 H124 V306 H28 Z", BROWN, 6) + S("M40 238 H112 V294 H40 Z", PINE, 4) +
           line("M54 282 L64 252 L74 282 M57 272 H71 M86 252 V282 Q100 282 100 274 Q100 266 86 266 Q100 266 100 260 Q100 252 86 252", "#FFFFFF", 4) +
           limb("M282 300 L346 216", BROWN, 7) + O(348, 212, 8, RED, 2)),
    hands=((122, 292), (280, 302)))
G[26] = lambda: gnome("Cô bán cacao nóng", PINK, beanie(BUTTER), eye="closed", buttons=False,
    front=(limb("M236 288 Q262 288 262 308 Q262 328 236 328", "#FFFFFF", 9) + S("M160 274 H236 V336 Q236 352 220 352 H176 Q160 352 160 336 Z", "#FFFFFF", 7, shade=FUR_SH) +
           S(ell(198, 276, 36, 8), "#6E4628", 3) + S("M180 262 h16 v14 h-16 Z", "#FFFFFF", 3, shade=FUR_SH) + S(star_d(198, 316, 12), RED, 2, sw=3)),
    hands=((160, 312), (236, 312)))
G[27] = lambda: gnome("Ca sĩ", PINE, cone(SKY), eye="closed", mouth="open", buttons=False, wear=scarf(RED, -1),
    front=S("M132 286 L200 298 L268 286 L268 346 L200 358 L132 346 Z", RED, 8) + line("M200 298 V358", OUT, 4) + note(330, 110) + note(56, 140),
    hands=((132, 316), (268, 316)))
G[28] = lambda: gnome("Thợ chụp ảnh Noel", BUTTER, beret(PINE), eye="wink", buttons=False,
    front=(S("M150 262 h36 v16 h-36 Z", "#3A2A24", 3) + S("M126 272 H274 V352 H126 Z", "#5A3A26", 10) +
           O(204, 312, 30, SILVER, 5) + O(204, 312, 16, SKY, 4) + O(250, 288, 7, GOLD, 2)),
    hands=((126, 312), (274, 312)))
G[31] = lambda: gnome("Bưu tá Bắc Cực", RED, cap(PINE), mouth="grin", buttons=False,
    back=S("M236 300 H330 V358 Q330 370 318 370 H248 Q236 370 236 358 Z", BUTTER, 8) + S("M236 300 H330 L320 330 H246 Z", dk(BUTTER, .12), 4),
    neck=limb("M150 244 L270 340", BROWN, 12),
    front=S("M40 222 H118 V276 H40 Z", "#FFFFFF", 6, shade=FUR_SH) + line("M40 222 L79 254 L118 222", OUT, 4) + O(79, 256, 8, RED, 2),
    hands=((114, 262), (276, 304)))
G[32] = lambda: gnome("Thợ may áo cho Ông già Noel", MINT, cone(RED), mouth="smirk", buttons=False,
    neck=limb("M166 240 Q158 290 166 336", BUTTER, 14) + limb("M234 240 Q242 290 234 336", BUTTER, 14) +
         line("M152 266 H166 M152 286 H166 M154 306 H168 M234 266 H248 M234 286 H248 M232 306 H246", OUT, 3),
    front=(line("M320 300 Q346 280 344 220", RED, 4) + S("M276 284 h44 v54 h-44 Z", RED, 6) +
           S("M268 276 h60 v14 h-60 Z", TAN, 3) + S("M268 334 h60 v14 h-60 Z", TAN, 3) + limb("M340 236 L356 188", SILVER, 4)),
    hands=((124, 304), (282, 310)))
G[34] = lambda: gnome("Thiên thần nhỏ", "#FFFFFF", halo(), eye="closed", mouth="o", dress=True, back=wings(SNOW),
    front=note(330, 120), hands=((182, 296), (218, 296)))
G[35] = lambda: gnome("Nàng trượt băng", PINK, beanie(SKY), mouth="grin", buttons=False, feet="skates", wear=scarf(MINT, 1),
    hands=((96, 268), (304, 268)))
G[36] = lambda: gnome("Người viết thiệp Giáng Sinh", BUTTER, cone(PINK), eye="closed", buttons=False,
    front=(S("M112 268 H210 V346 H112 Z", "#FFFFFF", 7, shade=FUR_SH) +
           S("M161 326 L138 304 C130 292 146 280 161 294 C176 280 192 292 184 304 Z", RED, 3) +
           limb("M266 330 L318 254", GOLD, 9) + S("M318 254 L326 236 L310 246 Z", "#3A2A24", 2, sw=3)),
    hands=((122, 310), (268, 324)))
G[39] = lambda: gnome("Công chúa Tuyết", PINK, tiara(), dress=True,
    back=S("M146 236 Q96 330 90 368 H310 Q304 330 254 236 Z", CREAM, 10),
    neck=limb("M164 246 L200 276 L236 246", GOLD, 4) + O(200, 280, 8, SKY, 2),
    front=limb("M296 300 L332 236", GOLD, 6) + O(338, 222, 24, "#FFFFFF", 4) + flake(338, 222, 15), hands=((132, 310), (294, 302)))
G[40] = lambda: gnome("Tiên Ánh Sao", BUTTER, star_hat(), eye="closed", dress=True, back=wings(MINT, SKY),
    front=limb("M290 300 L334 214", BROWN, 7) + S(star_d(340, 200, 30), GOLD, 5) + spark(370, 160, 10, SNOW) + spark(312, 162, 8, SNOW),
    hands=((132, 310), (290, 302)))

ART = {1: santa, 2: c02, 5: c05, 6: c06, 10: c10, 13: c13, 14: c14, 18: c18, 22: c22, 25: c25, 29: c29, 30: c30, 33: c33, 37: c37, 38: c38}
ART.update(G)
assert len(ART) == 40, len(ART)

if __name__ == "__main__":
    out = sys.argv[1]
    for n, fn in ART.items():
        d = glob.glob(os.path.join(out, f"{n:02d}-*"))[0]
        with open(os.path.join(d, "art.svg"), "w", encoding="utf-8") as f:
            f.write(fn())
    print("da ghi", len(ART), "hinh chi tiet")
