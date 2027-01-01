// The owner's plans of 31 December 2026. The database keeps its own codes (basic_monthly and so on), so the names are given here once for the server, the website and the app.
export const PLAN_NAMES=['Free start','Starter','Pro','Max','Ultra'];
const KEYS=['','basic','growth','business','enterprise'];
export const WORKSPACES={basic_monthly:2,growth_monthly:7,business_monthly:10,enterprise_monthly:20,basic_annual:10,growth_annual:20,business_annual:30,enterprise_annual:40,lifetime_pro:null};
export const planCode=(tier,period)=>`${KEYS[tier]}_${period}`;
export function planLabel(code,otherwise=''){const [key,period]=String(code||'').split('_'),t=KEYS.indexOf(key);if(t>0)return `${PLAN_NAMES[t]}, ${period==='annual'?'annual':'monthly'}`;return {lifetime_pro:'Lifetime PRO',pro_monthly:'Earlier WSM Pro, monthly',pro_annual:'Earlier WSM Pro, annual',pro_lifetime:'Earlier WSM Pro, lifetime',workspace_monthly:'Extra workspaces, monthly',workspace_annual:'Extra workspaces, annual'}[code]||otherwise||String(code||'').replaceAll('_',' ')}
// What a year costs for each month, only to compare. The customer always pays the whole year at once.
export const perMonth=kobo=>Math.round(Number(kobo)/12);
// Without a number there is no limit.
export const workspaceWords=n=>n===null||n===undefined?'unlimited workspaces':n===1?'1 workspace':`${n} workspaces`;
