import test from 'node:test';import assert from 'node:assert/strict';import {openDb,fingerprint} from '../../dev/db.mjs';
// Computed inside production by a read-only catalogue query on 26 December 2026.
const PRODUCTION={columns:'154 bd60c94414d83b1e073b640d41ef8382',constraints:'68 43ef3b7ade52ac28224521fa54d908f6',function_grants:'8 302be921ee6863f03ccdf3573792ffb7',functions:'8 68b1affa3afb6bd41fe5750950ca12f5',indexes:'24 be063c421a784491ce8a7cbada0db524',policies:'43 7f958807fccdbd651df22258f446e293',table_grants_rls:'16 fee5627f58d50ffa3f347ab883d8684e',triggers:'12 24a799f1b477c7e01460851b4e4f50fd'};
test('development database is structurally identical to production',async()=>{assert.deepEqual(await fingerprint(await openDb()),PRODUCTION)});
