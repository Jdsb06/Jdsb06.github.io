export const symbols: Record<string, string> = {
  database: '<ellipse cx="24" cy="11" rx="15" ry="5"/><path d="M9 11v24c0 3 7 6 15 6s15-3 15-6V11M9 23c0 3 7 6 15 6s15-3 15-6M9 17c0 3 7 6 15 6s15-3 15-6"/>',
  memory: '<rect x="5" y="13" width="38" height="20" rx="2"/><path d="M11 33v6m7-6v6m7-6v6m7-6v6m7-6v6M11 9v4m7-4v4m7-4v4m7-4v4m7-4v4"/><path d="M11 20h9v6h-9zm17 0h9v6h-9z"/>',
  network: '<path d="M5 13h9l7 11 7-11h15M5 35h9l7-11 7 11h15M5 24h9m14 0h15"/><circle cx="5" cy="13" r="2"/><circle cx="43" cy="35" r="2"/><circle cx="21" cy="24" r="3" fill="currentColor"/>',
  chip: '<rect x="11" y="11" width="26" height="26" rx="3"/><path d="M17 4v7m7-7v7m7-7v7M17 37v7m7-7v7m7-7v7M4 17h7m-7 7h7m-7 7h7m26-14h7m-7 7h7m-7 7h7"/><path d="M19 19h10v10H19z"/>',
  model: '<path d="m9 13 15 11L9 35m15-11 15-11m-15 11 15 11"/><circle cx="9" cy="13" r="4"/><circle cx="9" cy="35" r="4"/><circle cx="24" cy="24" r="5"/><circle cx="39" cy="13" r="4"/><circle cx="39" cy="35" r="4"/>',
  ledger: '<path d="M9 8h28v32H9zM15 8v32M20 17h11m-11 7h11m-11 7h11M5 15h4m-4 9h4m-4 9h4"/>',
  web: '<rect x="6" y="9" width="36" height="30" rx="2"/><path d="M6 17h36M11 13h2m3 0h2M13 23h9v10h-9zm14 0h9m-9 5h9m-9 5h6"/>',
  chart: '<path d="M7 8v32h34M11 30l8-10 8 4 12-13"/><circle cx="19" cy="20" r="2"/><circle cx="27" cy="24" r="2"/><circle cx="39" cy="11" r="2"/>',
  tool: '<path d="M26 7H10v34h28V19zM26 7v12h12M24 22v12m-5-5 5 5 5-5"/>',
};

export function symbol(name: string) {
  return `<svg class="symbol" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
}

export const monogram = '<svg class="monogram" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="1" y="1" width="46" height="46" rx="2" stroke="currentColor"/><path d="M20 11v17a7 7 0 0 1-7 7H9m15-24h5a9 9 0 0 1 0 18h-5V11Zm0 18v6h11m3-1h2v2h-2z" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg>';

export const heroTraces = `<svg class="hero-traces" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
  <g class="traces"><path d="M266 193h-52l-24-27H112V106M330 194h53l23-28h64v-60M268 227h-97l-21 20h-38v50M327 227h87l18 20h38v50M300 245v71"/><path d="M66 106v110h46m358 31h49V106M112 297v29h100l18-19h70m170-10v29H368l-18-19h-50" class="aux"/><path d="M300 158v-33l-29-29h-71m100 29 29-29h62M65 260v55m455-55v55" class="aux"/></g>
  <g class="trace-terminals"><circle cx="214" cy="193" r="3"/><circle cx="383" cy="194" r="3"/><circle cx="171" cy="227" r="3"/><circle cx="414" cy="227" r="3"/><circle cx="300" cy="284" r="3"/><circle cx="65" cy="315" r="3"/><circle cx="520" cy="315" r="3"/><circle cx="200" cy="96" r="3"/><circle cx="391" cy="96" r="3"/></g>
</svg>`;

const artwork: Record<string, string> = {
  database: '<path d="M46 79h65l66-42h62l66 27h62M111 79l66 41h62l66-56M239 37l65-23m-65 106h128m-128 0 68 28h60" class="faint"/><path d="M46 79h65l66 41h62l66-56h62"/><g><circle cx="46" cy="79" r="6"/><circle cx="111" cy="79" r="6"/><circle cx="177" cy="37" r="5"/><circle cx="177" cy="120" r="6"/><circle cx="239" cy="37" r="5"/><circle cx="239" cy="120" r="6"/><circle cx="305" cy="64" r="6"/><circle cx="367" cy="64" r="6"/><circle cx="367" cy="148" r="5"/></g><text x="387" y="68">Q8</text><text x="27" y="113">N3</text>',
  network: '<path d="M28 49H422M28 82H422M28 115H422" class="faint"/><rect x="39" y="68" width="24" height="28"/><rect x="391" y="68" width="24" height="28"/><path d="M63 82h72l22-33h134l22 33h78m-256 0 22 33h134l22-33"/><path d="M174 49h23m18 0h23m18 0h23" stroke-width="9"/><path d="M179 115h25m57 0h25" stroke-width="3"/><circle cx="233" cy="115" r="5"/><text x="177" y="29">BULK</text><text x="177" y="142">PROBE</text>',
  memory: '<path d="M35 40h380v81H35zM54 59h53v43H54zm69 0h53v43h-53zm69 0h53v43h-53zm69 0h53v43h-53zm69 0h66v43h-66z"/><path d="M126 98l38-35m28 35 38-35m101 35 40-35" class="faint"/><text x="39" y="146">REGION</text>',
  tool: '<path d="M49 38h153v94H49zm0 22h153m-139-11h9m7 0h9m7 0h9m-20 38h84m-84 22h62M202 83h66m-10-8 10 8-10 8M289 62h74l26 23v47H289zm74 0v23h26m-51 1v29m-10-9 10 9 10-9"/><text x="68" y="151">REVIEW</text><text x="306" y="151">PDF</text>',
  chip: '<path d="M41 84h368M103 59V42h215v17" class="faint"/><path d="M45 61h64v47H45zm74 0h64v47h-64zm74 0h64v47h-64zm74 0h64v47h-64zm74 0h64v47h-64z"/><text x="66" y="89">IF</text><text x="142" y="89">ID</text><text x="213" y="89">EX</text><text x="284" y="89">MEM</text><text x="360" y="89">WB</text>',
  model: '<path d="M49 28v101h350M49 118l95-12 80-37 20-16 57-12 97-11" class="faint"/><path d="M49 123l45-3 27-24 55-4 35-29 72-8 28-20 87-8"/><path d="M243 29v100" stroke-dasharray="3 5"/><circle cx="243" cy="59" r="6"/><text x="262" y="115">THRESHOLD</text>',
};

export function caseArtwork(name: string) {
  return `<svg class="case-art" viewBox="0 0 450 166" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">${artwork[name]}</svg>`;
}
