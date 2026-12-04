/*
# Seed template library

1. Overview
   Populates the shared `templates` table with the launch playbooks the
   Templates page displays. Rows are matched on title so re-running the
   migration never duplicates them.
2. Tables Modified
   - `templates`: inserts 10 rows (6 basic, 4 pro-only). No schema changes.
3. Security
   - No changes; rows follow the existing read-only-for-clients policy.
*/

INSERT INTO public.templates (title, description, category, content, is_pro_only)
SELECT v.title, v.description, v.category, v.content, v.is_pro_only
FROM (VALUES
  (
    'Side project launch checklist',
    'A step-by-step checklist to take your side project from idea to launch day.',
    'Launch',
    E'Week 1: Validate the idea\n- Talk to 5 potential users\n- Write a one-sentence pitch\n\nWeek 2: Build a landing page\n- Clear headline and call to action\n- Collect emails\n\nWeek 3: Launch\n- Post to 3 communities\n- Email your list\n- Ask every signup for feedback',
    false
  ),
  (
    'Weekly progress review',
    'A short weekly ritual to review what shipped and pick the next priority.',
    'Planning',
    E'Every Friday (15 minutes):\n1. List what shipped this week\n2. Mark tasks that moved the project forward\n3. Pick ONE priority for next week\n4. Log any revenue for the week\n5. Note one thing to stop doing',
    false
  ),
  (
    'Simple revenue log habit',
    'A monthly routine to keep your revenue logs accurate and useful.',
    'Revenue',
    E'First day of each month:\n- Log total revenue for the finished month\n- Note the biggest source (launch, affiliate, ads)\n- Compare against your monthly target\n- Decide one experiment for the coming month',
    false
  ),
  (
    'Task breakdown worksheet',
    'Turn a vague goal into small tasks you can finish in one sitting.',
    'Planning',
    E'For each goal ask:\n1. What is the finish line?\n2. What are the 3 steps before it?\n3. Does any step take more than 2 hours? Split it.\n4. Give every step a due date and priority\n5. Schedule the first step today',
    false
  ),
  (
    'Customer feedback script',
    'Five questions that get honest answers from early users.',
    'Growth',
    E'1. What were you doing before you found this?\n2. What almost stopped you from signing up?\n3. What do you use most?\n4. What is missing?\n5. Would you pay for this? Why (not)?',
    false
  ),
  (
    'Pricing worksheet',
    'Work out a price for your product in ten minutes.',
    'Revenue',
    E'1. What does the problem cost your user today (time or money)?\n2. What do 3 competitors charge?\n3. What is the value of one solved problem per month?\n4. Pick a price at 10-20% of that value\n5. Test with 5 users before committing',
    false
  ),
  (
    'Product launch announcement pack',
    'Ready-to-adapt announcement copy for launch day across communities and email.',
    'Launch',
    E'Tagline: [one line, benefit first]\n\nCommunity post:\n- What I built and who it is for\n- The problem I hit personally\n- What is free vs paid\n- Ask: feedback first, sales second\n\nEmail to early signups:\n- Thank them by name\n- One concrete win they can get today\n- Clear link and a single ask',
    true
  ),
  (
    'Growth experiment tracker',
    'A simple system to run one growth experiment per week without losing focus.',
    'Growth',
    E'Per experiment, record:\n- Hypothesis: we believe [change] will cause [result]\n- Metric: the one number that proves it\n- Duration: max 7 days\n- Result: ship, iterate, or kill\n\nRules: one experiment at a time. Write the result down even when it fails.',
    true
  ),
  (
    'Monthly metrics summary template',
    'A one-page report of project health you can share or review monthly.',
    'Planning',
    E'Month: [YYYY-MM]\n\nPortfolio:\n- Active projects and their status\n- Shipped this month\n\nNumbers:\n- Revenue this month vs target\n- Tasks completed vs created\n\nDecisions for next month:\n- Continue / pivot / pause per project\n- One focus metric per project',
    true
  ),
  (
    'Retention email sequence',
    'A three-email sequence to keep new signups active in their first month.',
    'Growth',
    E'Email 1 (day 0): Welcome + the fastest first win\nEmail 2 (day 3): One advanced tip based on what they have not tried\nEmail 3 (day 10): Ask what is blocking them, offer a direct reply address\n\nKeep every email under 120 words with one link.',
    true
  )
) AS v(title, description, category, content, is_pro_only)
WHERE NOT EXISTS (
  SELECT 1 FROM public.templates t WHERE t.title = v.title
);
