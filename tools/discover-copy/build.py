# -*- coding: utf-8 -*-
import json, html, itertools
from data import P, A, C

HOL = {"xmas":"圣诞","ny":"元旦","cny":"春节","val":"情人节"}
TAGS = {
 "xmas":["#平安夜","#圣诞节","#圣诞仪式感","#烟花","#烟花拍照"],
 "ny":["#跨年","#元旦","#跨年仪式感","#烟花","#烟花拍照"],
 "cny":["#春节","#过年","#除夕","#烟花","#年味儿"],
 "val":["#情人节","#情人节惊喜","#浪漫","#烟花","#烟花拍照"],
 "scene":["#烟花","#烟花拍照"],
}
CTA = {"xmas":"先收藏⭐平安夜照着放","ny":"收藏起来，跨年夜照着放⭐","cny":"收藏⭐除夕照着来",
       "val":"收藏起来，情人节前偷偷准备🤫","scene":"先收藏⭐用得上的时候翻出来"}

# photo tips keyed by trigger; several phrasings rotated so neighbours differ
TIPS = {
 "s36":["仙女棒写字：手机开夜景模式或专业模式（快门1–2秒），手机放稳，人在镜头前一笔写完",
        "仙女棒合影：拍的人站在仙女棒后面半步，光斑会在脸前散开，记得关闪光灯",
        "情侣/朋友对着镜头一起画心，夜景模式按下快门后别动，光轨会连成一整颗"],
 "s18":["18寸仙女棒燃得快，拍小朋友直接录视频再截图，比单拍好抓",
        "小朋友拿仙女棒时用连拍，十几张里总有一张表情刚好"],
 "ground":["地面花低机位拍：手机贴近地面往上拍，花会显得很大，背景再带一点人",
           "向日葵、孔雀开屏这种地面花，拍的人蹲下来，镜头和花齐平，转圈的光会更满"],
 "jelly":["水母升空很快，提前开录像，比按快门来得及"],
 "loud":["鞭炮和礼炮要拍视频带声音，年味儿都在声音里，别只拍照"],
 "big":["大烟花竖屏录像，镜头切到0.5x广角，人站远一点、站在上风处，烟不容易糊镜头",
        "想要人和烟花同框：让朋友站在前面背对镜头，0.5x广角把人和烟花一起装进去",
        "点火前先对着天空对好焦、锁定曝光（长按屏幕），录出来不会忽明忽暗"],
 "dragon":["舞龙棒拍慢动作视频，动起来的光带比照片好看"],
}
REM = {
 "law":"放之前先看一眼小区和当地有没有禁放、限放通知，节日期间很多地方有专门规定",
 "big":"组合烟花放在平整、空旷的地面上，离人、车、树和楼都留足距离；点完火马上退开，由专人负责",
 "kids":"小朋友玩仙女棒和地面花要有大人在旁边，烧完的仙女棒放进水桶里",
 "scout":"提前白天去踩点，确认场地空旷、能放，晚上就不慌",
 "wait":"两组之间等一两分钟，烟散一散再点下一组",
}
rot = {k: itertools.cycle(v) for k, v in TIPS.items()}
s36fam = itertools.cycle(TIPS["s36"][:2])

def items(spec):
    out = []
    for x in spec.split("|"):
        h, _, q = x.partition("*")
        t, p = P[h]
        out.append((h, t, p, int(q or 1)))
    return out

def build(handle):
    aid, spec = A[handle]
    c = C[handle]
    key = handle.split("-")[0] if "-" in handle and handle.split("-")[0] in HOL else "scene"
    it = items(spec)
    total = round(sum(p * q for _, _, p, q in it), 2)
    hs = {h for h, *_ in it}
    big = [t for h, t, p, q in it if h.startswith("fwdesk") and p >= 500]
    nbig = sum(1 for h, t, p, q in it if h.startswith("fwdesk"))
    # photo tips: pick up to 2 by priority
    order = []
    if "仙女棒36寸" in hs: order.append("s36")
    if big: order.append("big")
    if "水母" in hs: order.append("jelly")
    if hs & {"网红向日葵-1","孔雀开屏","满地珍珠-1","彩菊烟花","小蘑菇-1"}: order.append("ground")
    if "18寸仙女棒" in hs: order.append("s18")
    if hs & {"大地红鞭炮","大鞭","礼炮100发","礼炮88发","礼炮49发"}: order.append("loud")
    if "舞龙棒-大号" in hs: order.append("dragon")
    if not big and any(h.startswith("fwdesk") for h in hs) and "big" not in order: order.append("big")
    def pick(k):
        if k == "s36":
            return TIPS["s36"][2] if key == "val" or handle == "langman" else next(s36fam)
        return next(rot[k])
    tips = [pick(k) for k in order[:2]]
    # reminders
    rem = [REM["law"]]
    if big or nbig >= 2: rem.append(REM["big"])
    if hs & {"18寸仙女棒","超棒哒烟花"} or key == "cny" or handle == "qinzi" or any(w in c["i"] + "".join(c.get("g", [])) for w in ("小朋友","带娃","亲子")): rem.append(REM["kids"])
    if key == "val" or handle in ("langman", "hunli"): rem.append(REM["scout"])
    if nbig >= 2 and not any(l.startswith("等") for l, _ in c["f"]): rem.append(REM["wait"])
    rem = rem[:3]
    tags = (TAGS[key] + c.get("g", []))
    seen = []; [seen.append(t) for t in tags if t not in seen]; tags = seen[:8]

    e = html.escape
    li = lambda xs: "".join(f"<li>{e(x)}</li>" for x in xs)
    body = (f"<p>{e(c['i'])}</p>"
            f"<h3>🎁 这套里有什么</h3><ul>{li([f'{t} ×{q}' for _, t, _, q in it])}</ul>"
            f"<h3>⏰ 怎么放</h3><ol>{''.join(f'<li><strong>{e(l)}：</strong>{e(x)}</li>' for l, x in c['f'])}</ol>"
            f"<h3>📸 怎么拍</h3><ul>{li(tips)}</ul>"
            f"<h3>⚠️ 放之前看一眼</h3><ul>{li(rem)}</ul>")
    fmt = lambda v: ("%g" % v)
    xhs = "\n".join([
        c["i"], "",
        "🎁 清单",
        *[f"{t} ×{q}" for _, t, _, q in it],
        f"合计 ¥{total:,.0f}（价格以店里为准）" if total == int(total) else f"合计 ¥{total:,.1f}（价格以店里为准）",
        "", "⏰ 怎么放",
        *[f"{n}. {l}：{x}" for n, (l, x) in enumerate(c["f"], 1)],
        "", "📸 怎么拍",
        *[f"· {t}" for t in tips],
        "", "⚠️ 放之前看一眼",
        *[f"· {r}" for r in rem],
        "", CTA[key],
    ])
    return dict(handle=handle, id=f"gid://shopify/Article/{aid}", total=total, summary=c["h"], body=body,
                xhs_title=c["t"], xhs_cover=f"¥{total:.0f}｜{c['c']}", xhs_body=xhs, xhs_tags=" ".join(tags))

out = [build(h) for h in A]
json.dump(out, open("/home/claude/disc/copy/out.json", "w"), ensure_ascii=False, indent=1)
for o in out:
    print(f"{o['handle']:10} ¥{o['total']:>7} {len(o['xhs_title']):>2}字 {o['xhs_title']}  | sum{len(o['summary'])}")
