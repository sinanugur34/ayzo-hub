-- Read-only aggregate report: last 28 complete days ending two days before today's UTC date.
-- Owner/admin only; no raw user IDs, subjects, referrers or individual sessions returned.
-- First session-start event within window determines category, not verified human source.
with bounds as (
  select date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '30 days' as start_at, date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '2 days' as end_at
), first_start as (
  select distinct on (e.session_id) e.session_id, e.created_at, case
    when e.properties->>'source' in ('ai_referral_chatgpt','ai_referral_claude','ai_referral_gemini','ai_referral_perplexity','ai_referral_copilot','ai_referral_grok','ai_referral_deepseek','ai_referral_meta','ai_referral_not_detected') then e.properties->>'source'
    else 'untagged' end as source
  from public.product_events e cross join bounds b
  where e.event_name = 'product_session_started' and e.created_at >= b.start_at and e.created_at < b.end_at
  order by e.session_id, e.created_at, e.id
), outcomes as (
  select s.source, s.session_id,
    coalesce(bool_or(e.event_name = 'intelligence_completed'), false) as completed_analysis,
    coalesce(bool_or(e.event_name = 'checkout_started'), false) as started_checkout,
    coalesce(bool_or(e.event_name = 'subscription_paid'), false) as paid_subscription
  from first_start s cross join bounds b
  left join public.product_events e on e.session_id = s.session_id and e.created_at >= s.created_at and e.created_at < b.end_at
    and e.event_name in ('intelligence_completed','checkout_started','subscription_paid')
  group by s.source, s.session_id
)
select source, count(*) as session_ids, count(*) filter (where completed_analysis) as analysis_session_ids,
  count(*) filter (where started_checkout) as checkout_session_ids,
  count(*) filter (where paid_subscription) as paid_session_ids
from outcomes group by source order by session_ids desc, source;
