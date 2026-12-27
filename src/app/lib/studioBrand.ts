import { unzlibSync } from 'fflate';
import type { Player } from './careerRace.ts';
import { chartColors } from './chartColors.ts';

export const palettes = {
  yamalverse: {
    name:'Yamalverse', backdrop:'#192d54', sheet:chartColors.sheet, track:chartColors.grid,
    colors:{yamal:chartColors.focus, messi:chartColors.peer, ronaldo:chartColors.gold},
  },
  floodlights: {
    name:'Floodlights', backdrop:'#143e3f', sheet:'#081c23', track:'#24444a',
    colors:{yamal:'#88ffb6', messi:'#bc99ff', ronaldo:'#57dcff'},
  },
  'extra-time': {
    name:'Extra time', backdrop:'#512035', sheet:'#210f20', track:'#4a2536',
    colors:{yamal:'#ffd875', messi:'#ff7979', ronaldo:'#a0bdff'},
  },
};
export const templates = {classic:'Classic', broadcast:'Broadcast', editorial:'Editorial'};
export type Brand = {
  palette: keyof typeof palettes;
  template: keyof typeof templates;
  colors: Record<Player,string>;
  handle: string;
  logo: string | null;
};
export const defaultBrand: Brand = {
  palette:'yamalverse', template:'classic', colors:palettes.yamalverse.colors, handle:'', logo:null,
};
export const players: readonly Player[] = ['yamal','messi','ronaldo'];
export const logoSize = 128;
export const logoLimit = 70000;
const pngPrefix = 'data:image/png;base64,';

export function isDefaultBrand(brand: Brand) {
  return brand.palette===defaultBrand.palette && brand.template===defaultBrand.template &&
    !brand.handle && !brand.logo && players.every(p=>brand.colors[p]===defaultBrand.colors[p]);
}

export function brandSkin({brand,pro,logo}: {
  brand:Brand; pro:boolean; logo:HTMLImageElement|null;
}) {
  if (!pro && isDefaultBrand(brand)) return undefined;
  const {backdrop,sheet,track} = palettes[brand.palette];
  return {backdrop,sheet,track,colors:brand.colors,template:brand.template,handle:brand.handle,logo,preview:!pro};
}

function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit=0; bit<8; bit++) crc = (crc>>>1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

// Accept only small, static PNGs like those produced by the editor's canvas.
export function isLogo(input: unknown): input is string {
  if (typeof input!=='string' || input.length>logoLimit || !input.startsWith(pngPrefix)) return false;
  try {
    const encoded = input.slice(pngPrefix.length);
    const raw = atob(encoded);
    if (btoa(raw)!==encoded || !raw.startsWith('\x89PNG\r\n\x1a\n\0\0\0\rIHDR')) return false;
    const bytes = Uint8Array.from(raw, c=>c.charCodeAt(0));
    const data = new DataView(bytes.buffer);
    const width = data.getUint32(16), height = data.getUint32(20);
    if (!width || !height || width>logoSize || height>logoSize ||
      bytes[24]!==8 || bytes[26] || bytes[27] || bytes[28]) return false;
    const channels = new Map([[0,1],[2,3],[4,2],[6,4]]).get(bytes[25]);
    if (!channels) return false;

    const compressed = new Uint8Array(bytes.length);
    let size = 0;
    for (let offset=8; offset<bytes.length;) {
      const length = data.getUint32(offset);
      const type = raw.slice(offset+4,offset+8);
      const end = offset+8+length;
      if (end+4>bytes.length || data.getUint32(end)!==crc32(bytes.subarray(offset+4,end))) return false;
      if (type==='IDAT') {
        compressed.set(bytes.subarray(offset+8,end),size);
        size += length;
      } else if (type==='IEND') {
        if (length || !size || end+4!==bytes.length) return false;
        const stride = 1 + width*channels;
        const expected = stride*height;
        const pixels = unzlibSync(compressed.subarray(0,size),{out:new Uint8Array(expected+1)});
        if (pixels.length!==expected) return false;
        for (let y=0; y<height; y++) if (pixels[y*stride]>4) return false;
        return true;
      } else if (offset!==8 && !['sRGB','sBIT','cHRM','gAMA','pHYs','iCCP'].includes(type)) return false;
      offset = end+4;
    }
  } catch {
    return false;
  }
  return false;
}

function isKey<T extends object>(obj: T, key: unknown): key is keyof T {
  return typeof key==='string' && Object.hasOwn(obj,key);
}
function isColor(input: unknown): input is string {
  return typeof input==='string' && /^#[0-9a-f]{6}$/i.test(input);
}

export function readBrand(input: unknown): Brand | null {
  if (!input || typeof input!=='object' || Array.isArray(input) || Object.keys(input).length!==5 ||
    !('palette' in input) || !isKey(palettes,input.palette) ||
    !('template' in input) || !isKey(templates,input.template) ||
    !('handle' in input) || typeof input.handle!=='string' || !/^[a-z0-9_.]{0,18}$/i.test(input.handle) ||
    !('logo' in input) || !(input.logo===null || isLogo(input.logo)) ||
    !('colors' in input)) return null;
  const {colors, template, palette, handle, logo} = input;
  if (!colors || typeof colors!=='object' || Object.keys(colors).length!==players.length ||
    !('yamal' in colors) || !isColor(colors.yamal) ||
    !('messi' in colors) || !isColor(colors.messi) ||
    !('ronaldo' in colors) || !isColor(colors.ronaldo)) return null;
  return {template, palette, handle, logo, colors:{
    yamal:colors.yamal.toLowerCase(), messi:colors.messi.toLowerCase(), ronaldo:colors.ronaldo.toLowerCase(),
  }};
}
