import type { FrenchWord } from "../rules/lists/french";
export const CUSTOMERS = [
  ["Kaninchen", "🐰", "#fff5df"],
  ["Maus", "🐭", "#d6d6e0"],
  ["Katze", "🐱", "#f9bf67"],
  ["Bär", "🐻", "#db9c65"],
  ["Fuchs", "🦊", "#ff954a"],
  ["Hund", "🐶", "#f9ddad"],
  ["Panda", "🐼", "#fffaf0"],
  ["Schwein", "🐷", "#ffc4b4"],
  ["Koala", "🐨", "#c0c7d0"],
  ["Tiger", "🐯", "#ffaf50"],
] as const;

export function customerSVG(index: number) {
  const [name, , fur] = CUSTOMERS[index];
  const ears =
    name === "Kaninchen"
      ? `<use href="#mk-ear" transform="translate(-35 134) rotate(-17)"/><use href="#mk-ear" transform="translate(36 131) rotate(14)"/>
`
      : [1, -1]
          .map((side) => {
            const pointy = ["Fuchs", "Katze", "Schwein"].includes(name);
            const long = name === "Hund";
            const dark = name === "Panda" || long;
            const r = name === "Maus" || name === "Koala" ? 39 : 28;
            return `<g transform="translate(${side * 54} 161) scale(${side} 1)" fill="${dark ? "#694536" : fur}">${pointy ? '<path d="M-39 1L11-45 19 34Z"/><path d="M-17-4L6-27 10 8Z" fill="#f59686" stroke="none"/>' : long ? '<ellipse cx="22" cy="27" rx="21" ry="49" transform="rotate(-13)"/>' : `<circle r="${r}"/><circle r="${r - 10}" fill="#f0a896" stroke="none"/>`}</g>`;
          })
          .join("");
  const face = [-1, 1]
    .map((side) => {
      let marks = "";
      if (name === "Panda" || (name === "Hund" && side === 1))
        marks = '<ellipse cx="30" cy="201" rx="19" ry="23" fill="#ac8872"/>';
      if (name === "Tiger" || name === "Katze")
        marks =
          '<path d="M53 196l19-5m-18 17 18-3M15 148l-2 17" fill="none" stroke-linecap="round" stroke-width="6"/>';
      if (name === "Fuchs")
        marks = '<path d="M0 228Q24 192 74 203Q85 247 0 250Z" fill="#fff5df"/>';
      return `<g transform="scale(${side} 1)" stroke-width="0">${marks}</g>`;
    })
    .join("");
  return `<svg class="market-sky" viewBox="0 0 720 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
<linearGradient id="mk-sky" x2="0" y2="1"><stop stop-color="#81d4ea"/><stop offset="1" stop-color="#f8f6cd"/></linearGradient>
<g id="mk-house"><path fill="#f3c58a" d="M0 181h115v102H0z"/><path fill="#d88559" d="M0 181h115v9H0zM80 114h14v45H80z"/><path fill="#c96546" d="M-9 182l26-47h77l30 47z"/><g fill="#73939a" stroke="#fff1cd" stroke-width="5"><path d="M14 200h18v30H14zM79 200h18v30H79zM45 280v-34a12 12 0 0 1 24 0v34z"/></g></g>
<g id="mk-tree"><path d="M0 184v100" stroke="#96603b" stroke-width="16"/><g fill="#539954"><circle cy="173" r="52"/><circle cx="-31" cy="210" r="38"/><circle cx="23" cy="203" r="43"/></g><g fill="#7fba52"><circle cx="-13" cy="161" r="42"/><circle cx="-36" cy="192" r="36"/><circle cx="24" cy="185" r="35"/></g><path d="M-46 162q3-18 25-26m-36 56q0-12 9-16" stroke="#aada69" stroke-width="9" stroke-linecap="round" fill="none"/></g>
<g id="mk-stripe"><path d="M0 0h60v34a30 26 0 0 1-60 0Z" fill="var(--awning)"/><path d="M60 0h60v34a30 26 0 0 1-60 0Z" fill="#fff1d2"/><path d="M0 29h120v6H0z" fill="#853e2426"/></g>
<g id="mk-ear"><ellipse rx="23" ry="61" fill="${fur}" stroke="#71442f" stroke-width="3.5"/><ellipse cy="3" rx="12" ry="46" fill="#f7ad9c"/></g>
</defs>
<path fill="url(#mk-sky)" d="M0 0h720v300H0z"/><path d="M-19 108q9-19 29-19 22-38 61 0 28-4 40 19zm239 17q17-28 40-24 39-41 64 1 33 0 40 23z" fill="#fffdf0"/>
<use href="#mk-house" x="-14"/><use href="#mk-house" x="226"/><use href="#mk-house" x="364"/><use href="#mk-house" x="568"/><use href="#mk-tree" x="16"/><use href="#mk-tree" x="692"/>
<path d="M0 263q32-32 89-11t128 2 96-3 100 0 90 2 98-5 119 0v40H0" fill="#84b64f"/>
<path d="M8 0h20v288H8zM692 0h20v288h-20z" fill="#ae653d"/><path d="M10 0h6v280h-6zM694 0h6v280h-6z" fill="#e9a862"/>
<use href="#mk-stripe"/><use href="#mk-stripe" x="120"/><use href="#mk-stripe" x="240"/><use href="#mk-stripe" x="360"/><use href="#mk-stripe" x="480"/><use href="#mk-stripe" x="600"/>
<g transform="translate(142 0)" stroke="#71442f" stroke-width="3.5" stroke-linejoin="round">
${ears}<path d="M-62 284Q-59 215 0 215T63 284" fill="var(--awning)"/>
<path d="M-44 236l12 28h64l12-28" stroke="#ffca4e" stroke-width="13" fill="none"/>
<path fill="${fur}" d="M-74 203C-74 168-46 144-1 144S73 166 75 202Q88 253 1 253T-74 203Z"/>
${face}<g fill="#f8a895" stroke="none"><ellipse cx="-46" cy="221" rx="14" ry="8"/><ellipse cx="46" cy="221" rx="14" ry="8"/></g>
<g class="market-eyes" fill="#3e2e25" stroke="none"><ellipse cx="-29" cy="202" rx="6" ry="9"/><ellipse cx="29" cy="202" rx="6" ry="9"/><g fill="#fff"><circle cx="-31" cy="198" r="2"/><circle cx="27" cy="198" r="2"/></g></g>
<path class="market-happy" d="M-37 205q8-14 16 0m42 0q8-14 16 0" fill="none" stroke-width="5" stroke-linecap="round"/>
<path d="M-12 219q6 9 12-1 6 10 12 1M0 218v-5" fill="none" stroke-linecap="round"/><path d="M-6 210Q0 207 6 210L0 216Z" fill="#b95e59" stroke-width="2"/>
</g>
<path d="M0 273h720v27H0" fill="#e0aa6a"/><path d="M0 286h720" stroke="#a46439" stroke-width="8"/><path d="M0 273h720" stroke="#ffe0a2" stroke-width="7"/>
<g fill="${fur}" stroke="#71442f" stroke-width="3.5"><rect x="74" y="257" width="42" height="29" rx="15"/><rect x="169" y="257" width="42" height="29" rx="15"/></g>
</svg>`;
}
const drawings: Record<string, string> = {
  "la framboise": `<path d="M58 25Q59 13 69 7" stroke-width="5"/><g fill="#e34168" stroke="#a42e4f">${[3, 4, 3, 2, 1].map((n, row) => Array.from({ length: n }, (_, i) => `<circle cx="${60 + 17 * (i - (n - 1) / 2)}" cy="${29 + 13 * row}" r="11"/>`).join("")).join("")}</g><path fill="#79ac42" d="M60 17Q32 6 29 20L47 21 41 34 62 25 80 37 74 22 93 23Q88 5 60 17Z"/>`,
  "la prune":
    '<path d="M55 32Q53 19 67 8" stroke-width="5"/><path d="M59 21Q76 1 94 18 76 34 59 21" fill="#68af47"/><ellipse cx="60" cy="57" rx="33" ry="35" fill="#8b55a7"/><path d="M61 27q24 21 5 58" stroke="#623381"/><path d="M36 53q0-12 11-18" stroke="#d8b7ef" stroke-width="6"/>',
  "la confiture":
    '<rect x="29" y="23" width="62" height="65" rx="13" fill="#c13e5c"/><rect x="25" y="11" width="70" height="19" rx="6" fill="#ffb751"/><path d="M30 43H90V72H30Z" fill="#fff3d3"/><path d="M60 53C45 42 45 63 60 68 75 63 75 42 60 53Z" fill="#ef4543" stroke="none"/>',
  "la table":
    '<path d="M25 86V43H95V86M35 42V68M85 42V68" stroke-width="9"/><path d="M11 39L24 15H96L109 39V51H11Z" fill="#cd7943"/><path d="M11 39H109L96 15H24Z" fill="#ffbd75"/>',
  "la jupe":
    '<path d="M36 16H84Q90 53 106 76 64 96 14 76 32 48 36 16" fill="#bc68a9"/><path d="M37 29H83M50 32L39 81M70 32L81 81" stroke="#873976" stroke-width="4"/>',
  "le pull":
    '<path d="M44 14Q60 29 76 14L94 21 112 67 96 74 83 46 85 88H35L37 46 24 74 8 67 26 21Z" fill="#4297c1"/><path d="M36 50H84M36 64H84" stroke="#fff1d2" stroke-width="7"/>',
  "la veste":
    '<path d="M44 14L60 23 76 14 94 21 112 67 96 74 83 46 85 83H35L37 46 24 74 8 67 26 21Z" fill="#74ad7f"/><path d="M60 24V83M45 15L38 32 60 46 81 32 76 15M43 59H52M68 59H77"/>',
  "le pyjama":
    '<path d="M61 33H98L107 88H89L79 55 76 88H57Z" fill="#abb5ff"/><path d="M28 12Q38 22 48 12L60 16 72 51 60 54 54 37 56 65H20L22 37 16 54 4 51 16 16Z" fill="#abb5ff"/><path d="M34 22Q20 38 39 44L47 38Q32 38 34 22" fill="#fff3a3" stroke="none"/>',
  "la gomme":
    '<path d="M12 58L72 13 106 46 46 89Z" fill="#fff6ec"/><path d="M12 58L46 89 74 69 40 37Z" fill="#ee8082"/>',
  "la colle":
    '<rect x="40" y="26" width="40" height="63" rx="8" fill="#fff"/><path d="M38 31V17H49L55 7H65L70 17H82V31Z" fill="#e05638"/><path d="M40 43H80V74H40Z" fill="#f3bf52"/><path d="M60 47Q42 69 60 69T60 47" fill="#fff" stroke="none"/>',
  "l’arrosoir":
    '<circle cx="87" cy="51" r="22" stroke-width="9" stroke="#298169"/><path d="M39 47L15 25 9 31 40 75 46 88H88V31H39Z" fill="#53b087"/><path d="M6 38L21 18M39 33Q66-19 87 32" stroke="#298169" stroke-width="7"/>',
  "plein / pleine":
    '<path d="M30 14H90L82 87H38Z" fill="#fff"/><path d="M33 26H87L80 85H40Z" fill="#6bc7ed" stroke="none"/>',
  vide: '<path d="M30 14H90L82 87H38Z" fill="#fff"/>',
  "grand / grande": bag("#398ad4"),
  "petit / petite": `<g transform="translate(30 45) scale(.5)">${bag("#398ad4")}</g>`,
  "long / longue":
    '<path d="M7 41H94L114 50 94 59H7Z" fill="#f7be42"/><path d="M94 41V59M19 41V59"/>',
  "court / courte":
    '<path d="M34 41H70L90 50 70 59H34Z" fill="#f7be42"/><path d="M70 41V59M46 41V59"/>',

  "la pomme":
    '<path d="M61 35Q59 21 51 14" fill="none" stroke="#774222" stroke-width="6"/><path d="M61 25Q62 6 88 10 85 26 61 25Z" fill="#66a83c" stroke="#478637"/><path d="M60 31C24 14 13 53 33 80Q43 95 60 88 80 96 91 74C110 35 87 18 60 31Z" fill="#e64738" stroke="#a53329"/><path d="M32 63q12 28 40 16 17-9 23-29Q94 94 60 88 41 96 32 63" fill="#bf3029" stroke="none"/><path d="M36 51q1-10 12-12" stroke="#ffaf88" stroke-width="7"/>',
  "la poire":
    '<path d="M60 29q0-14 9-20" stroke="#774222" stroke-width="5"/><path d="M60 20Q55 3 35 9 40 24 60 20Z" fill="#599640" stroke="#478637"/><path d="M60 23C40 22 48 39 34 51Q9 89 60 91T86 51C73 37 81 23 60 23" fill="#b0cc43" stroke="#728c27"/><path d="M38 66q0-6 7-11" stroke="#ecf494" stroke-width="7"/><path d="M53 82q25 1 30-17" stroke="#93b632" stroke-width="6"/>',
  "la carotte":
    '<path d="M74 36Q64 9 76 9T82 31Q95 3 101 14T86 35Q115 23 111 36T82 43" fill="#69af45" stroke="#40843b"/><path d="M87 49Q77 68 20 89Q9 88 17 75T59 29C74 18 94 35 87 49" stroke="#bd571c" fill="#ff892c"/><path d="M54 36l9 8m-28 9 6 5m17 10-7-7" stroke="#dd621c" stroke-width="4"/><path d="M66 31q9-1 13 8" stroke="#ffd484" stroke-width="5"/>',
  "le bonnet":
    '<circle cx="60" cy="15" r="10" fill="#fff9e7"/><path d="M24 70Q20 21 60 21T96 70" fill="#e56250"/><path d="M25 51l14 7 13-9 15 9 14-9 14 7" stroke="#fff1ca" stroke-width="6"/><rect x="19" y="64" width="82" height="21" rx="8" fill="#ffeabd"/>',
  "les chaussettes":
    '<g fill="#509ac7"><path id="sock" d="M38 16H67L64 65Q65 82 48 84L17 84Q1 73 16 61L36 54Z"/><use href="#sock" transform="translate(39 2)" fill="#77c1dd"/></g><path d="M39 28h26M78 30h26" stroke="#fff7d4" stroke-width="8"/>',
  "l’écharpe":
    '<path d="M28 34h25l-4 50H23z" fill="#8d57aa"/><path d="M58 34h23l9 54H63z" fill="#9c65bb"/><rect x="17" y="17" width="85" height="31" rx="14" fill="#b580cd"/><path d="M26 70h22m17 4h20M39 19v27m41-27v27" stroke="#ffdb8d" stroke-width="6"/>',
  "l’école":
    '<path d="M60 29V5l22 6-22 8" fill="#e95644"/><path d="M14 43h92v44H14Z" fill="#ffdb80"/><path d="M9 46h102l-8-16H17Z" fill="#d66e49"/><path d="M39 42L60 23l21 19v45H39Z" fill="#fff1c7"/><path d="M35 42l25-22 25 22" stroke="#b94a36" stroke-width="6"/><circle cx="60" cy="46" r="10" fill="white"/><path d="M60 40v6l5 2"/><path d="M51 87V64h18v23M22 56h9v15h-9zM89 56h9v15h-9z" fill="#589bbb"/>',
  "le parc":
    '<path d="M7 86h105" stroke-width="7" stroke="#62963f"/><path d="M30 84V39" stroke-width="8"/><path d="M30 60Q-4 66 8 38 6 5 31 9 53 8 52 33 73 63 30 60" fill="#7db847" stroke="#477c37"/><path d="M58 83V60h44v23M54 71h52" stroke-width="5"/><rect x="50" y="48" width="60" height="14" rx="3" fill="#cf7e39"/>',
  "la maison":
    '<path d="M75 38V12h14v42" fill="#ab6844"/><path d="M22 47l38-30 38 30v40H22Z" fill="#fff1cf"/><path d="M12 50l48-39 48 39-7 8-41-33-41 33Z" fill="#e65d47"/><path d="M34 87V56h20v31" fill="#59a281"/><path d="M68 55h19v18H68Z" fill="#89cfe7"/>',
};
function bag(color: string) {
  return (
    '<path d="M44 38Q42 10 60 10T76 38" stroke-width="7"/><path d="M27 33H93L99 87H21Z" fill="' +
    color +
    '"/><path d="M39 48h42" stroke="#fff9e9" stroke-width="4"/><circle cx="44" cy="48" r="3" fill="#ffce55"/>'
  );
}
const colors: Record<string, string> = {
  rot: "#df4939",
  blau: "#398ad4",
  gelb: "#ffd23b",
  grün: "#65ba4e",
  orange: "#ff8d34",
  violett: "#9859cc",
  schwarz: "#272332",
  weiß: "#ffffff",
  grau: "#99969b",
  braun: "#995434",
};

function placement(key: string) {
  const apple = (x: number, y: number) =>
    `<g transform="translate(${x} ${y}) scale(.38)">${drawings["la pomme"]}</g>`;
  const sack = (x: number) =>
    `<g transform="translate(${x} 23) scale(.7)">${bag("#3894be")}</g>`;
  const table =
    '<path d="M25 88V52H95V88" stroke-width="8"/><rect x="11" y="46" width="98" height="10" rx="4" fill="#ca8046"/>';
  switch (key) {
    case "dans":
      return (
        '<path d="M18 45Q60-22 102 45" stroke-width="6"/>' +
        apple(37, 18) +
        '<path d="M15 44H105L94 84H26Z" fill="#bd7939"/>'
      );
    case "sur":
      return table + apple(37, 11);
    case "sous":
      return table + apple(37, 55);
    case "devant":
      return sack(15) + apple(45, 56);
    case "derrière":
      return apple(51, 26) + sack(12);
    case "entre":
      return sack(-18) + sack(54) + apple(37, 50);
    case "à côté de":
      return sack(-1) + apple(72, 49);
  }
}

export function picture(w: FrenchWord) {
  const shape =
    w.group === "colors"
      ? bag(colors[w.de])
      : w.group === "positions"
        ? placement(w.fr)
        : drawings[w.fr];
  if (!shape) return w.pic;
  return `<svg viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="88" rx="43" ry="6" fill="#bc733c" opacity=".27"/><g stroke="#694329" fill="none" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${shape}</g></svg>`;
}
