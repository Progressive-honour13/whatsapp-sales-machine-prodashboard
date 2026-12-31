// Numbers typed the local way, for countries where the database rule is missing or drops a digit (WSM-211, WSM-212).
// The result starts with + and the country code, which the database keeps exactly as it is. Every other number passes through untouched.
const CODE={MW:'265',CI:'225',CG:'242',MZ:'258',BW:'267',NA:'264',LS:'266',SZ:'268',MU:'230',MG:'261',AO:'244',CD:'243',GA:'241',TD:'235',CF:'236',GQ:'240',GM:'220',SL:'232',LR:'231',GN:'224',GW:'245',ML:'223',BF:'226',NE:'227',MR:'222',CV:'238',SO:'252',DJ:'253',ER:'291',SS:'211',SD:'249',BI:'257',LY:'218'};
const KEEPS_ZERO=new Set(['225','242']); // Côte d'Ivoire and the Republic of the Congo: the first 0 is part of the number.
export const localPhone=phone=>{const s=String(phone||'').replace(/[^0-9+]/g,'');return Boolean(s)&&!s.startsWith('+')&&!s.startsWith('00')};
export function international(phone,country){
 const cc=CODE[country];if(!cc||!localPhone(phone))return phone;let d=String(phone).replace(/\D/g,'');
 if(!d.startsWith(cc)||d.length<cc.length+7)d=cc+(KEEPS_ZERO.has(cc)?d:d.replace(/^0+/,''));
 return d.length>=8&&d.length<=15?'+'+d:phone;
}
