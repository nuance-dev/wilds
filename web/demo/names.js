// Given names, all invented: no two alike, and always the same ones for the same demo.
const FIRST =
  'Oska Bruna Tove Milo Juno Piet Sable Wren Luma Ravi Nell Ansel Mika Dara Esme Lotte Imani Sten Yuki Cleo Arlo Petra Niko Zadie Suri Opal Remy Tilda Noor Finn ' +
  'Greta Ike Maren Rook Hedda Kaia Leif Mabel Odette Pilar Quill Runa Thea Ugo Wim Xenia Yara Zeno Bram Cora Elke Fyn Gia Jory Lior Orla Pim Tess Una Vito Zola ' +
  'Anouk Basil Ciro Edda Gwen Moss Pia Signe Ursa Vik Willa Amos Birgit Ebbe Flora Holly Knut Lida Nera Osmo Perla Senna Tycho Viggo Ylva Bea Eino Fern Gil Isak ' +
  'Silas Toril Vida Zelda Britt Dora Faye Hilde Karin Moa Tuva Viola';
const ON = ['b', 'br', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 'sk', 't', 'tr', 'v', 'y', 'z', ''];
const IN = ['a', 'e', 'i', 'o', 'u', 'a', 'o', 'i'];
const MID = ['l', 'm', 'n', 'nn', 'r', 'rl', 'sk', 'lm', 'v', 'nd', 'lv', 'rn', 'll', 'mb', 'z', 'st'];
const END = ['a', 'o', 'i', 'e', 'el', 'en', 'is', 'a', 'o', 'ek', 'u'];
const NO =
  /^(h|f|p|d|k|s)[iu](t|n|m)|nig|neg|fag|rap|nazi|ana[ls]|pen[ie]s|jap|kill|slav|gull|moron|dumb|bimb|turd|pist|pest|hors|bast|dild|poon|coon|goll|nust|volvo|travis|boris|sora|elmo|siskel|lando|bandi|homb|bomu|lamb|^hande$|^have$|kilo|damen|gerne|salve|dilv|sele$|yamb|vumb|zamb|munn|kista/i;
export function namer(r) {
  const used = new Set(),
    list = FIRST.split(' ');
  return () => {
    for (;;) {
      const pick = (l) => l[Math.floor(r() * l.length)];
      let n = list.length ? list.splice(Math.floor(r() * list.length), 1)[0] : pick(ON) + pick(IN) + pick(MID) + pick(END);
      n = n[0].toUpperCase() + n.slice(1);
      if (used.has(n) || NO.test(n) || n.length < 3) continue;
      used.add(n);
      return n;
    }
  };
}
