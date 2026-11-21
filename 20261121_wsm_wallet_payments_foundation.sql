-- WSM Pro Wallet & Payments foundation (2026-11-21)
-- Apply manually to the existing Supabase project. Live stored-value use requires compliance/provider approval.
create extension if not exists pgcrypto;

create table if not exists public.wsm_wallet_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 wallet_handle text not null unique,
 currency text not null default 'NGN' check(currency='NGN'),
 available_minor bigint not null default 0 check(available_minor>=0),
 reserved_minor bigint not null default 0 check(reserved_minor>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.wsm_wallet_transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 recipient_user_id uuid references auth.users(id) on delete set null,
 kind text not null check(kind in ('deposit','send','withdrawal')),
 amount_minor bigint not null check(amount_minor>0),
 currency text not null default 'NGN' check(currency='NGN'),
 status text not null check(status in ('pending','successful','reserved','cancelled','failed')),
 reference text not null unique,
 idempotency_key text,
 description text not null default '',
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,idempotency_key)
);
create table if not exists public.wsm_wallet_ledger (
 id uuid primary key default gen_random_uuid(),
 transaction_id uuid not null references public.wsm_wallet_transactions(id) on delete restrict,
 account_user_id uuid not null references auth.users(id) on delete restrict,
 entry_type text not null check(entry_type in ('credit','debit','reserve','release')),
 amount_minor bigint not null check(amount_minor>0),
 currency text not null default 'NGN' check(currency='NGN'),
 created_at timestamptz not null default now()
);
create table if not exists public.wsm_wallet_withdrawal_requests (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 transaction_id uuid not null references public.wsm_wallet_transactions(id) on delete restrict,
 amount_minor bigint not null check(amount_minor>0),
 bank_name text not null,
 account_name text not null,
 account_number_masked text not null,
 status text not null default 'pending_review' check(status in ('pending_review','approved','processing','paid','rejected','cancelled')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists wsm_wallet_transactions_user_created_idx on public.wsm_wallet_transactions(user_id,created_at desc);
create index if not exists wsm_wallet_ledger_account_idx on public.wsm_wallet_ledger(account_user_id,created_at desc);
create index if not exists wsm_wallet_withdrawals_user_idx on public.wsm_wallet_withdrawal_requests(user_id,created_at desc);

alter table public.wsm_wallet_accounts enable row level security;
alter table public.wsm_wallet_transactions enable row level security;
alter table public.wsm_wallet_ledger enable row level security;
alter table public.wsm_wallet_withdrawal_requests enable row level security;
revoke all on public.wsm_wallet_accounts,public.wsm_wallet_transactions,public.wsm_wallet_ledger,public.wsm_wallet_withdrawal_requests from anon,public,authenticated;
grant select on public.wsm_wallet_accounts,public.wsm_wallet_transactions,public.wsm_wallet_ledger,public.wsm_wallet_withdrawal_requests to authenticated;
drop policy if exists "wallet owner can read account" on public.wsm_wallet_accounts;
create policy "wallet owner can read account" on public.wsm_wallet_accounts for select to authenticated using(user_id=auth.uid());
drop policy if exists "wallet owner can read transactions" on public.wsm_wallet_transactions;
create policy "wallet owner can read transactions" on public.wsm_wallet_transactions for select to authenticated using(user_id=auth.uid() or recipient_user_id=auth.uid());
drop policy if exists "wallet owner can read ledger" on public.wsm_wallet_ledger;
create policy "wallet owner can read ledger" on public.wsm_wallet_ledger for select to authenticated using(account_user_id=auth.uid());
drop policy if exists "wallet owner can read withdrawals" on public.wsm_wallet_withdrawal_requests;
create policy "wallet owner can read withdrawals" on public.wsm_wallet_withdrawal_requests for select to authenticated using(user_id=auth.uid());

create or replace function public.wsm_wallet_ensure_account(p_user_id uuid)
returns public.wsm_wallet_accounts language plpgsql security definer set search_path=public,pg_temp as $$
declare r public.wsm_wallet_accounts;
begin
 insert into public.wsm_wallet_accounts(user_id,wallet_handle,currency)
 values(p_user_id,'WSM-'||upper(substr(encode(gen_random_bytes(8),'hex'),1,12)),'NGN')
 on conflict(user_id) do nothing;
 select * into r from public.wsm_wallet_accounts where user_id=p_user_id;
 return r;
end;$$;
revoke all on function public.wsm_wallet_ensure_account(uuid) from public,anon,authenticated;
grant execute on function public.wsm_wallet_ensure_account(uuid) to service_role;

create or replace function public.wsm_wallet_create_pending_deposit(p_user_id uuid,p_reference text,p_amount_minor bigint,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare t public.wsm_wallet_transactions;
begin
 if p_amount_minor<10000 or p_amount_minor>500000000 then raise exception 'Deposit amount outside allowed range'; end if;
 perform public.wsm_wallet_ensure_account(p_user_id);
 insert into public.wsm_wallet_transactions(user_id,kind,amount_minor,currency,status,reference,idempotency_key,description)
 values(p_user_id,'deposit',p_amount_minor,'NGN','pending',p_reference,p_idempotency_key,'Wallet deposit via Paystack')
 on conflict(reference) do nothing;
 select * into t from public.wsm_wallet_transactions where reference=p_reference;
 if t.user_id<>p_user_id or t.amount_minor<>p_amount_minor then raise exception 'Deposit reference conflict'; end if;
 return to_jsonb(t);
end;$$;
revoke all on function public.wsm_wallet_create_pending_deposit(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.wsm_wallet_create_pending_deposit(uuid,text,bigint,text) to service_role;

create or replace function public.wsm_wallet_credit_verified_deposit(p_user_id uuid,p_reference text,p_amount_minor bigint)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare t public.wsm_wallet_transactions; a public.wsm_wallet_accounts;
begin
 select * into t from public.wsm_wallet_transactions where reference=p_reference and kind='deposit' for update;
 if not found or t.user_id<>p_user_id or t.amount_minor<>p_amount_minor then raise exception 'Deposit does not match pending wallet transaction'; end if;
 if t.status='successful' then select * into a from public.wsm_wallet_accounts where user_id=p_user_id; return jsonb_build_object('already_credited',true,'account',to_jsonb(a)); end if;
 if t.status<>'pending' then raise exception 'Deposit is not pending'; end if;
 select * into a from public.wsm_wallet_accounts where user_id=p_user_id for update;
 update public.wsm_wallet_accounts set available_minor=available_minor+p_amount_minor,updated_at=now() where user_id=p_user_id returning * into a;
 update public.wsm_wallet_transactions set status='successful',updated_at=now() where id=t.id;
 insert into public.wsm_wallet_ledger(transaction_id,account_user_id,entry_type,amount_minor,currency) values(t.id,p_user_id,'credit',p_amount_minor,'NGN');
 return jsonb_build_object('already_credited',false,'account',to_jsonb(a));
end;$$;
revoke all on function public.wsm_wallet_credit_verified_deposit(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.wsm_wallet_credit_verified_deposit(uuid,text,bigint) to service_role;

create or replace function public.wsm_wallet_send(p_sender uuid,p_recipient uuid,p_amount_minor bigint,p_reference text,p_idempotency_key text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare s public.wsm_wallet_accounts; r public.wsm_wallet_accounts; t public.wsm_wallet_transactions;
begin
 if p_sender=p_recipient then raise exception 'Cannot send to your own wallet'; end if;
 if p_amount_minor<100 or p_amount_minor>100000000 then raise exception 'Transfer amount outside allowed range'; end if;
 perform public.wsm_wallet_ensure_account(p_sender); perform public.wsm_wallet_ensure_account(p_recipient);
 select * into t from public.wsm_wallet_transactions where user_id=p_sender and idempotency_key=p_idempotency_key;
 if found then return jsonb_build_object('duplicate',true,'transaction',to_jsonb(t)); end if;
 select * into s from public.wsm_wallet_accounts where user_id=p_sender for update;
 select * into r from public.wsm_wallet_accounts where user_id=p_recipient for update;
 if s.available_minor<p_amount_minor then raise exception 'Insufficient available wallet balance'; end if;
 insert into public.wsm_wallet_transactions(user_id,recipient_user_id,kind,amount_minor,currency,status,reference,idempotency_key,description)
 values(p_sender,p_recipient,'send',p_amount_minor,'NGN','successful',p_reference,p_idempotency_key,'Wallet transfer') returning * into t;
 update public.wsm_wallet_accounts set available_minor=available_minor-p_amount_minor,updated_at=now() where user_id=p_sender;
 update public.wsm_wallet_accounts set available_minor=available_minor+p_amount_minor,updated_at=now() where user_id=p_recipient;
 insert into public.wsm_wallet_ledger(transaction_id,account_user_id,entry_type,amount_minor,currency) values
 (t.id,p_sender,'debit',p_amount_minor,'NGN'),(t.id,p_recipient,'credit',p_amount_minor,'NGN');
 return jsonb_build_object('duplicate',false,'transaction',to_jsonb(t));
end;$$;
revoke all on function public.wsm_wallet_send(uuid,uuid,bigint,text,text) from public,anon,authenticated;
grant execute on function public.wsm_wallet_send(uuid,uuid,bigint,text,text) to service_role;

create or replace function public.wsm_wallet_request_withdrawal(p_user_id uuid,p_amount_minor bigint,p_reference text,p_bank_name text,p_account_name text,p_account_masked text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare a public.wsm_wallet_accounts; t public.wsm_wallet_transactions; w public.wsm_wallet_withdrawal_requests;
begin
 if p_amount_minor<50000 or p_amount_minor>100000000 then raise exception 'Withdrawal amount outside allowed range'; end if;
 select * into a from public.wsm_wallet_accounts where user_id=p_user_id for update;
 if not found or a.available_minor<p_amount_minor then raise exception 'Insufficient available wallet balance'; end if;
 insert into public.wsm_wallet_transactions(user_id,kind,amount_minor,currency,status,reference,description)
 values(p_user_id,'withdrawal',p_amount_minor,'NGN','reserved',p_reference,'Withdrawal request pending review') returning * into t;
 update public.wsm_wallet_accounts set available_minor=available_minor-p_amount_minor,reserved_minor=reserved_minor+p_amount_minor,updated_at=now() where user_id=p_user_id;
 insert into public.wsm_wallet_ledger(transaction_id,account_user_id,entry_type,amount_minor,currency) values(t.id,p_user_id,'reserve',p_amount_minor,'NGN');
 insert into public.wsm_wallet_withdrawal_requests(user_id,transaction_id,amount_minor,bank_name,account_name,account_number_masked)
 values(p_user_id,t.id,p_amount_minor,p_bank_name,p_account_name,p_account_masked) returning * into w;
 return jsonb_build_object('transaction',to_jsonb(t),'withdrawal',to_jsonb(w));
end;$$;
revoke all on function public.wsm_wallet_request_withdrawal(uuid,bigint,text,text,text,text) from public,anon,authenticated;
grant execute on function public.wsm_wallet_request_withdrawal(uuid,bigint,text,text,text,text) to service_role;

create or replace function public.wsm_wallet_cancel_withdrawal(p_user_id uuid,p_withdrawal_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare w public.wsm_wallet_withdrawal_requests; t public.wsm_wallet_transactions; a public.wsm_wallet_accounts;
begin
 select * into w from public.wsm_wallet_withdrawal_requests where id=p_withdrawal_id and user_id=p_user_id for update;
 if not found or w.status<>'pending_review' then raise exception 'Withdrawal can no longer be cancelled'; end if;
 select * into t from public.wsm_wallet_transactions where id=w.transaction_id for update;
 select * into a from public.wsm_wallet_accounts where user_id=p_user_id for update;
 update public.wsm_wallet_accounts set available_minor=available_minor+w.amount_minor,reserved_minor=reserved_minor-w.amount_minor,updated_at=now() where user_id=p_user_id;
 update public.wsm_wallet_withdrawal_requests set status='cancelled',updated_at=now() where id=w.id;
 update public.wsm_wallet_transactions set status='cancelled',updated_at=now() where id=t.id;
 insert into public.wsm_wallet_ledger(transaction_id,account_user_id,entry_type,amount_minor,currency) values(t.id,p_user_id,'release',w.amount_minor,'NGN');
 return jsonb_build_object('cancelled',true);
end;$$;
revoke all on function public.wsm_wallet_cancel_withdrawal(uuid,uuid) from public,anon,authenticated;
grant execute on function public.wsm_wallet_cancel_withdrawal(uuid,uuid) to service_role;
