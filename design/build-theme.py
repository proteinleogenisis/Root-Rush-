ROUND=1.35  # corner roundness: 1 = tighter corners, 2 = very round
def cut(c): return f"inset(0 round calc({c}*{ROUND}))"
CUT=cut("var(--c)");KUT=cut("var(--k)")
BTN=""".big .opt .stp-b~button .small .ex #toHome .idk .tfb .seg .chaps~button .g-coins .stat .l-btn .practice .prg-up .calc-fab .ckeys~button .hk-keys~button .mus-opt .ty-k .ty-show .pf-wrap~.pf-btn .pf-wrap~.pf-now .qconf-yes .qconf-no .tile #trLearn #trSkip #acOutBtn #wfx#wfx~.txtb #wfx#wfx~.go #wfx#wfx~.rp #wfx#wfx~.pz #wfx#wfx~.side~.st .acshow""".split()
BTN=[b.replace("~"," ") for b in BTN]
PLATE=""".card .sk-ex .l-rule .st-tile .st-m .pf-wrap~.pf-side .pf-wrap~.pf-next .pf-wrap~.pf-rung .pf-wrap~.pf-nboost .l-problem .ltcard~.q .cdisp .tape .wk-sum .qconf .hk-in .hk-out:not(:empty) .aclab~input .fml .slot .rules52 #wfx#wfx~.og #wfx#wfx~.how .formula""".split()
PLATE=[b.replace("~"," ") for b in PLATE]
css=open(__import__("sys").path[0]+"/theme.src.css",encoding="utf8").read()
css=css.replace("@@ROUND@@",str(ROUND)).replace("@@BTN::before@@",",".join(b+"::before" for b in BTN)).replace("@@BTN@@",",".join(BTN)).replace("@@PLATE@@",",".join(PLATE)).replace("@@CUT@@",CUT).replace("@@KUT@@",KUT)
import re
css=re.sub(r"@@CUT (\S+?)@@",lambda m:cut(m[1]),css)
open("theme.css","w",encoding="utf8",newline="\n").write(css)
