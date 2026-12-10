// Candidate grids. Format: "LLLLL RRRRR" per row, columns pinky→index, index→pinky.
// An optional 6th right char is the outer-pinky key; "·" = no letter on that key.
// `thumb` is a letter on the right thumb.
// Sources: rpnfan/Anymak evaluation/symmetrical_german.txt, moutis/HandsDown JSON, Robitx/enthium,
// rpnfan/EnDeu README. Umlauts in source grids are dropped: all layouts are scored with the
// same umlaut scheme (layer over a/o/u/s), so where an author parked ä/ö/ü doesn't bias results.
export type Grid = { name: string; rows: [string, string, string]; thumb?: string; family: string; note?: string };
export const candidates: Grid[] = [
  { name: "QWERTY", family: "baseline", rows: ["qwert yuiop", "asdfg hjkl·", "zxcvb nm,.·"] },
  { name: "Colemak-DH", family: "english", rows: ["qwfpb jluy·", "arstg mneio", "zxcdv kh,.·"] },
  { name: "Canary", family: "english", rows: ["wlypb zfou·", "crstg mneia", "qjvdk xh·,."] },
  { name: "Graphite", family: "english", rows: ["bldwz ·fouj", "nrtsg yhaei,", "qxmcv kp.··"] },
  { name: "Gallium", family: "english", rows: ["bldcv jyou,", "nrtsg phaei", "xqmwz kf··."] },
  { name: "Focal", family: "english", rows: ["vlhgk qfouj", "srntb ycaei", "zxmdp ·w.·,"] },
  { name: "Sturdy", family: "english", rows: ["vmlcp xfouj", "strdy .naei", "zkqgw bh··,"] },
  { name: "Engram", family: "english", rows: ["byou· ·ldwv z", "ciea, .htsn q", "gxjk· ·rmfp"].map(s => s.replace(/ (\S)$/, "$1")) as any },
  { name: "HD Neu", family: "hands-down", rows: ["wfmpv ·.q·'", "rsntk ,aeih", "xcldg -uoyb"] , note: "z,j off-grid" },
  { name: "HD Vibranium-vv (official)", family: "hands-down thumb", thumb: "r", rows: ["xwmg· ·.·jb", "scntk ,aeih", "vpld· -uoyf"], note: "q,z off-grid (combos)" },
  { name: "Your layer 8 (z for j)", family: "hands-down thumb", thumb: "r", rows: ["xwmg· ·.·zb", "scntk ,aeih", "vpld· -uoyf"], note: "q,j off-grid" },
  { name: "HD Titanium", family: "hands-down thumb", thumb: "r", rows: ["jgmpv ;.···", "scntk ,aeih", "xfldw -uoyb"], note: "q,z off-grid" },
  { name: "HD Rhodium", family: "hands-down thumb", thumb: "r", rows: ["pxhgj ;.···", "csntk ,aeim", "bfldv -uoyw"], note: "q,z off-grid" },
  { name: "HD Promethium", family: "hands-down thumb", thumb: "r", rows: ["fpdlx ;uoyb", "snthk ,aeicz", "vwgmj -.···"], note: "q off-grid" },
  { name: "Enthium", family: "hands-down thumb", thumb: "r", rows: ["qyou- xldwz", "bciea, khtnsv", "··=.; jmgpf"] },
  { name: "KOY", family: "de+en", rows: ["k.o,y vgclz", "haeiu dtrnsf", "xq··· bpwmj"] },
  { name: "AdNW", family: "de+en", rows: ["ku·.· vgcljf", "hieao dtrns", "xy·,q bpwmz"] },
  { name: "KOU", family: "de+en", rows: ["k.ou· qgclfj", "haeiy btrns", "zx,·· pdwmv"] },
  { name: "XOY", family: "de+en", rows: ["x.o,y vgclj", "haeiu dtrnsf", "kq··· bpwmz"] },
  { name: "Noted", family: "de+en", rows: ["zyuaq pbmlfj", "csieo dtnrh", "vx··· wg,.k"] },
  { name: "Bone", family: "de+en", rows: ["jduax phlmw", "ctieo bnrsgq", "fv··· yz,.k"] },
  { name: "Neo2", family: "de+en", rows: ["xvlcw khgfq", "uiaeo snrtdy", "··· pz bm,.j".replace("··· pz","···pz")] },
  { name: "anymak:END", family: "de+en", rows: ["qkouy vdclfj", "haei, gtrns", "·z'.x bpmw·"] },
  { name: "EnDeu", family: "de+en", rows: ["q.ouy vdclf", "haei, gtrnsj", "k···x bpmwz"] },
  { name: "Pit-2.0", family: "de+en", rows: ["qkouy vdclj", "haeif gtrns", "z,.x· bpmw·"] },
  { name: "QOU-1.2", family: "de+en", rows: ["q·ouy vdclj z".replace(" z","z"), "haei· gtrnsf", "kx.,· bpmw·"] },
  { name: "KOY30variant", family: "de+en", rows: ["kfouy vdclj", "haei, gtrns", "xq.z· bpwm·"] },
];
// Same grids with their authors' native umlaut keys (no layer chord for ä/ö/ü/ß).
export const nativeUmlaut: Grid[] = [
  { name: "EnDeu native", family: "de+en", rows: ["q.ouy vdclfß", "haei, gtrnsj", "käöüx bpmwz"] },
  { name: "AdNW native", family: "de+en", rows: ["kuü.ä vgcljf", "hieao dtrnsß", "xyö,q bpwmz"] },
  { name: "KOY native", family: "de+en", rows: ["k.o,y vgclßz", "haeiu dtrnsf", "xqäüö bpwmj"] },
  { name: "KOU native", family: "de+en", rows: ["k.ouä qgclfj", "haeiy btrnsß", "zx,üö pdwmv"] },
  { name: "Noted native", family: "de+en", rows: ["zyuaq pbmlfj", "csieo dtnrhß", "vxüäö wg,.k"] },
  { name: "Bone native", family: "de+en", rows: ["jduax phlmwß", "ctieo bnrsgq", "fvüäö yz,.k"] },
];
// EnDeu-Y: EnDeu with y and ü swapped (fewer lateral stretches, y on a strong key). The first pick, before Mithril DE.
export const final: Grid = { name: "EnDeu-Y", family: "de+en", rows: ["q.ouü vdclfß", "haei, gtrnsj", "käöyx bpmwz"] };
