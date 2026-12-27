import { readBrand, type Brand } from './studioBrand.ts';
import { isSiteLanguage, type SiteLanguage } from './siteLanguages.ts';

export type Kit = {slot:number;name:string;brand:Brand;locale:SiteLanguage};
export type Drop = {id:number;date:string;opponent:string;games:number};
export type Workspace = {kits:Kit[];drops:Drop[]};

export function isSlot(value:unknown): value is number {
  return value===1 || value===2 || value===3;
}

export function readKit(input:unknown):Kit|null {
  if (!input || typeof input!=='object' || Object.keys(input).length!==4 ||
    !('slot' in input && isSlot(input.slot)) || !('locale' in input && isSiteLanguage(input.locale)) ||
    !('name' in input && typeof input.name==='string') || !('brand' in input)) return null;
  const name=input.name.trim();
  if (!name || name.length>30 || /[<>\p{Cc}\p{Cf}]/u.test(name)) return null;
  const brand=readBrand(input.brand);
  return brand ? {slot:input.slot,name,brand,locale:input.locale} : null;
}

export function readDrop(value:unknown):Drop|null {
  if (!value || typeof value!=='object' ||
    !('id' in value && typeof value.id==='number' && Number.isSafeInteger(value.id) && value.id>0) ||
    !('games' in value && typeof value.games==='number' && Number.isSafeInteger(value.games) && value.games>0) ||
    !('date' in value && typeof value.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value.date)) ||
    !('opponent' in value && typeof value.opponent==='string' && value.opponent.length>0)) return null;
  return {id:value.id,date:value.date,opponent:value.opponent,games:value.games};
}

export function readWorkspace(value:unknown):Workspace|null {
  if (!value || typeof value!=='object' || !('kits' in value && Array.isArray(value.kits)) ||
    !('drops' in value && Array.isArray(value.drops)) || value.kits.length>3) return null;
  const kits=value.kits.map(readKit);
  const drops=value.drops.map(readDrop);
  if (!kits.every(k=>k!==null) || !drops.every(d=>d!==null)) return null;
  return {kits,drops};
}

export type WorkspaceAction =
  | {action:'save';kit:Kit}
  | {action:'delete';slot:number}
  | {action:'export'}
  | {action:'pack'|'delivery';id:number};

export function readAction(input:unknown): WorkspaceAction|null {
  if (!input || typeof input!=='object' || !('action' in input)) return null;
  const keys=Object.keys(input).length;
  if (keys===1 && input.action==='export') return {action:'export'};
  if (keys!==2) return null;
  if (input.action==='save' && 'kit' in input) {
    const kit=readKit(input.kit);
    return kit ? {action:'save',kit} : null;
  }
  if (input.action==='delete' && 'slot' in input && isSlot(input.slot))
    return {action:'delete',slot:input.slot};
  if ((input.action==='pack'||input.action==='delivery') && 'id' in input && typeof input.id==='number' && Number.isSafeInteger(input.id) && input.id>0)
    return {action:input.action,id:input.id};
  return null;
}
