-- Samjha Do - optional sample data
-- Adds a few realistic topics, explanations, and "Me too" counts so the feed
-- looks alive for a demo. This only inserts rows; it does NOT change the schema
-- and it does NOT delete anything.
--
-- Safe to re-run: existing rows are skipped.
-- Run it in Supabase Dashboard > SQL Editor after supabase-setup.sql.

-- 1) Topics
insert into public.topics (id, title, details, author_name, created_at) values
  (
    '00000000-0000-4000-8000-000000000001',
    'How does JWT authentication actually work?',
    'I can log in and get a token, but I do not understand what is inside it or why the server trusts it.',
    'Ayesha',
    now() - interval '2 days'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'I do not really understand Big-O notation',
    'I see O(n) and O(log n) everywhere, but how do I figure out which one my own code is?',
    null,
    now() - interval '3 days'
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    'Why does my CSS flexbox still not center things?',
    'I set display: flex and justify-content: center, but it stays on the left. What am I missing?',
    'Rahul',
    now() - interval '5 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    'What is the difference between TCP and UDP?',
    'Both send data. Why do video calls use UDP but websites use TCP?',
    null,
    now() - interval '6 days'
  ),
  (
    '00000000-0000-4000-8000-000000000005',
    'How do database indexes make queries faster?',
    'Adding an index feels like magic. What does the database actually store, and when should I add one?',
    'Meera',
    now() - interval '1 day'
  ),
  (
    '00000000-0000-4000-8000-000000000006',
    'React useEffect cleanup: when does it actually run?',
    'I see the returned function in examples, but I cannot tell when React calls it or why.',
    null,
    now() - interval '8 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000007',
    'Git rebase vs merge - which one should I use?',
    'My team says never rebase main. Why not, and what should I do with my own branch?',
    'Zain',
    now() - interval '4 days'
  ),
  (
    '00000000-0000-4000-8000-000000000008',
    'What actually happens when I type a URL and press Enter?',
    'I want the full story: DNS, TCP, HTTP, and the browser. Where do I start?',
    null,
    now() - interval '2 hours'
  )
on conflict (id) do nothing;

-- 2) Explanations (topics 004 and 008 are left unanswered on purpose so the
--    "Needs help" filter has something to show).
insert into public.explanations (id, topic_id, body, author_name, created_at) values
  (
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000001',
    'A JWT has three parts: header, payload, and signature. The payload stores claims like the user id. The server signs it with a secret, so it can verify the token was not changed. But anyone can read the payload, so never put passwords in it.',
    'Imran',
    now() - interval '1 day'
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000001',
    'Treat the token like a signed ID card. Your server checks the signature, so it does not need to store a session. That is why JWT is called stateless authentication.',
    null,
    now() - interval '20 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000103',
    '00000000-0000-4000-8000-000000000002',
    'Big-O describes how work grows as the input grows, not exact seconds. A loop over n items is O(n). Halving the problem each step is O(log n). Two nested loops over the same list are usually O(n squared).',
    'Sana',
    now() - interval '2 days'
  ),
  (
    '00000000-0000-4000-8000-000000000104',
    '00000000-0000-4000-8000-000000000003',
    'Centering needs a defined axis. For a row, justify-content centers horizontally and align-items centers vertically. A common gotcha is that the parent has no height, or the child is wider than the parent.',
    'Dev',
    now() - interval '4 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000105',
    '00000000-0000-4000-8000-000000000003',
    'If the element is a block with a fixed width, margin: 0 auto also centers it. Flex centering only works on a child of a flex container.',
    null,
    now() - interval '3 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000106',
    '00000000-0000-4000-8000-000000000005',
    'Think of an index like the index of a book. Instead of scanning every row, the database jumps straight to matching entries. The trade-off is extra storage and slower writes, because every insert has to update the index too.',
    'Omar',
    now() - interval '18 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000107',
    '00000000-0000-4000-8000-000000000006',
    'The cleanup function runs before the effect runs again, and once more when the component unmounts. Use it to clear timers, cancel requests, or unsubscribe. In development with StrictMode, effects run twice, so you will see cleanup run once early.',
    'Sana',
    now() - interval '7 hours'
  ),
  (
    '00000000-0000-4000-8000-000000000108',
    '00000000-0000-4000-8000-000000000007',
    'Merge keeps history and adds a merge commit. Rebase rewrites your commits on top of the target branch and gives a straight line. Rebase your own feature branch; avoid rebasing shared branches like main.',
    null,
    now() - interval '3 days'
  )
on conflict (id) do nothing;

-- 3) "Me too" counts (one row per topic/browser_id pair).
insert into public.topic_me_toos (topic_id, browser_id)
select t.topic_id, 'seed-browser-' || g.i
from (values
  ('00000000-0000-4000-8000-000000000001'::uuid, 5),
  ('00000000-0000-4000-8000-000000000002'::uuid, 2),
  ('00000000-0000-4000-8000-000000000003'::uuid, 7),
  ('00000000-0000-4000-8000-000000000004'::uuid, 3),
  ('00000000-0000-4000-8000-000000000005'::uuid, 4),
  ('00000000-0000-4000-8000-000000000006'::uuid, 1),
  ('00000000-0000-4000-8000-000000000007'::uuid, 2),
  ('00000000-0000-4000-8000-000000000008'::uuid, 6)
) as t(topic_id, n)
cross join lateral generate_series(1, t.n) as g(i)
on conflict (topic_id, browser_id) do nothing;
