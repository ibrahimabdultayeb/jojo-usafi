# Overview morning briefing

**Today in brief** appears just below the greeting. On phones the first three sentences are visible, followed by a button to reveal one or two more. The date range does not change what counts as today.

## What the briefing says and where it links

| Topic | What the reader can do |
| --- | --- |
| Orders waiting | Open new orders and orders awaiting confirmation. The wait starts when the oldest was placed. |
| Completed orders | Open yesterday’s completions or, on Monday in Tanzania, last week’s Progress scorecard. An S1 four-week comparison always names the four weeks. |
| Stock | Open the first item from Stock watch. Order staff jump to the read-only watch list. |
| Failed deliveries | Open failed orders using the existing Right now count. This works without S5 alerts. |
| Active deliveries | Open the confirmed, preparing and out-for-delivery queue. The shop records a preferred time without a scheduled date. |
| Collections | Only the Owner and Manager see the unpaid amount for orders out for delivery. Cash and digital payments are both possible. A separate line opens the unpaid list. On a busy day the amount fits in the fifth sentence alongside the queue count. |

A period without full coverage contributes no completed-order sentence. A covered zero is a real count. **Same** shows a count alone. **Too early** says the comparison needs more data. A failed read preserves other facts and adds a retry link. Only successful reads with nothing to report can say **All quiet**.

Stock estimates use the current 30-day Stock watch and the plan’s three-day supplier default (D8). Whole days determine the order deadline. Fewer than five units sold or unknown cover gives a low-stock message without a countdown. A supplier-specific deadline and the in-stock sales pace still depend on F4.

## Checks and local screenshots

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | No errors. Twelve existing warnings in unrelated files, nine in earlier QA scripts and three in app components. |
| `npm run i18n:check` | 2,021 matching keys |
| `npm test -- --reporter=dot` | 1,336 tests passed in 136 files, including 20 bilingual briefing tests |
| `npm run build` | Passed with the local Supabase configuration |

The first focused test exposed a partial-period count. The corrected logic checks coverage explicitly. Tests exercise measured zero, one and many, waiting times, both directions for each baseline, 2 versus 5, the Monday boundary, neutral results, incomplete reads, all quiet, stock, delivery and money permissions, including six facts condensed to five sentences.

### Signed-in captures

These images show the top of the built Overview using local test accounts on Monday 21 December 2026. The viewport height was extended for the pictures so the fixed navigation clears the action cards. The figures come from existing local demo data.

| Role and language | 390 px | 390 px open | 1440 px | 2560 px |
| --- | --- | --- | --- | --- |
| Owner · English | [Phone](owner-en-390.jpg) | [Expanded](owner-en-390-expanded.jpg) | [Desktop](owner-en-1440.jpg) | [Wide](owner-en-2560.jpg) |
| Owner · Kiswahili | [Phone](owner-sw-390.jpg) | [Expanded](owner-sw-390-expanded.jpg) | [Desktop](owner-sw-1440.jpg) | [Wide](owner-sw-2560.jpg) |
| Order staff · English | [Phone](order_staff-en-390.jpg) | [Expanded](order_staff-en-390-expanded.jpg) | [Desktop](order_staff-en-1440.jpg) | [Wide](order_staff-en-2560.jpg) |
| Order staff · Kiswahili | [Phone](order_staff-sw-390.jpg) | [Expanded](order_staff-sw-390-expanded.jpg) | [Desktop](order_staff-sw-1440.jpg) | [Wide](order_staff-sw-2560.jpg) |

The previous week (14–20 December) was marked **Not trading yet** and the website was **Not tracked** in S2. The briefing therefore omitted the progress sentence. The separate operational readers still had waiting orders, stock and deliveries. The Owner saw five lines and order staff saw four, with no collection amount or stock-edit link for order staff.

### Browser assertions

Chromium checked 32 signed-in layouts across both roles and languages at 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels. It also checked the eight expanded phone views. Motion was enabled at 430 and 1440 and reduced elsewhere.

- No horizontal page overflow or clipped briefing content. The measured centres of both icons and the sentence aligned in every row. The shortest control was 46 px high.
- The collapsed and expanded briefing fit above the fixed bottom navigation at 390 × 844 and 430 × 844. Enter expanded the list and Space collapsed it. The labels reflected the one or two remaining rows.
- The first pass exposed two layout problems. The range chart pushed the briefing down, and a more specific five-column rule squeezed the staff action cards. The briefing now comes first and the staff grid uses two columns on phones. At 390 px each first-column card measured 164.5 px.
- Switching to last month with Compare off preserved every sentence. Enter on the waiting line opened the two-stage Orders filter in all four role and language combinations.
- For order staff, the stock link originally scrolled the title under the fixed header. The final check placed the top of Stock watch 82 px down on phones and 84 px down at 3440, in both languages.
- The staff views contained no currency amount or collection line. The Owner’s views showed the outstanding TZS amount.

## Kiswahili sentences for native review

**Review pending.** Please check noun agreement for one and several orders, how the comparisons read aloud, and whether the stock advice is clear. Braces mark values supplied by the shop. The example counts below are for language review.

### Heading and phone controls

- Leo kwa ufupi
- Onyesha lingine 1
- Onyesha mengine {count}
- Onyesha machache

### Quiet queue and confirmation

- Hali ni shwari — hakuna maagizo yanayosubiri wala tahadhari za bidhaa kuisha.
- Agizo 1 linasubiri kuthibitishwa.
- Maagizo {count} yanasubiri kuthibitishwa.
- Agizo 1 limesubiri kuthibitishwa kwa {age}.
- Kati ya maagizo {count} yanayosubiri kuthibitishwa, la kwanza limesubiri {age}.

Possible values for `{age}` are “dakika 1”, “dakika {count}”, “saa 1”, “saa {count}”, “siku 1”, “siku {count}”.

### Completed orders

The three sentence forms use a period and an optional comparison. A Same verdict leaves out the comparison.

- {period} hakuna agizo lililokamilika{comparison}.
- {period} agizo 1 lilikamilika{comparison}.
- {period} maagizo {count} yalikamilika{comparison}.

Periods are “Jana”, “Wiki iliyopita” and “Katika wiki 4 kamili zilizopita”. Examples below include each comparison, the small sample wording and a neutral count.

| Meaning | Sentence for review |
| --- | --- |
| Measured zero, no direction | Jana hakuna agizo lililokamilika. |
| Too early | Jana agizo 1 lilikamilika, lakini bado ni mapema kulinganisha. |
| Above a typical Monday | Jana maagizo 36 yalikamilika, zaidi ya 20 ya kawaida siku ya Jumatatu. |
| Below a typical Monday | Jana maagizo 20 yalikamilika, chini ya 36 ya kawaida siku ya Jumatatu. |
| Above the same day last week | Jana maagizo 36 yalikamilika, zaidi ya 20 ya siku kama hiyo wiki iliyotangulia. |
| Below the same day last week | Jana maagizo 20 yalikamilika, chini ya 36 ya siku kama hiyo wiki iliyotangulia. |
| Above a typical week | Wiki iliyopita maagizo 36 yalikamilika, zaidi ya 20 ya kawaida kwa wiki. |
| Below a typical week | Wiki iliyopita maagizo 20 yalikamilika, chini ya 36 ya kawaida kwa wiki. |
| Above the week before | Wiki iliyopita maagizo 36 yalikamilika, zaidi ya 20 ya wiki iliyotangulia. |
| Below the week before | Wiki iliyopita maagizo 20 yalikamilika, chini ya 36 ya wiki iliyotangulia. |
| Above the prior four weeks | Katika wiki 4 kamili zilizopita maagizo 36 yalikamilika, zaidi ya 20 ya wiki 4 zilizotangulia. |
| Below the prior four weeks | Katika wiki 4 kamili zilizopita maagizo 20 yalikamilika, chini ya 36 ya wiki 4 zilizotangulia. |

### Stock

- {name} imeisha.
- {name} imebaki kidogo.
- Kwa kasi hii ya mauzo, {name} inaweza kuisha kabla ya siku moja kupita{reorder}.
- Kwa kasi hii ya mauzo, {name} inaweza kuisha baada ya siku 1 hivi{reorder}.
- Kwa kasi hii ya mauzo, {name} inaweza kuisha baada ya siku {count} hivi{reorder}.

The reorder phrase is empty for order staff. For stock managers, the two possible endings are shown here.

- Kwa kasi hii ya mauzo, Multix 5L inaweza kuisha baada ya siku 1 hivi — agiza tena leo.
- Kwa kasi hii ya mauzo, Multix 5L inaweza kuisha baada ya siku 5 hivi — agiza tena kufikia Jumatano.

### Delivery queue and money

- Agizo 1 halikufikishwa na linahitaji kufuatiliwa.
- Maagizo {count} hayakufikishwa na yanahitaji kufuatiliwa.
- Agizo 1 lipo kwenye foleni ya usafirishaji ya leo.
- Maagizo {count} yapo kwenye foleni ya usafirishaji ya leo.

Only the Owner and Manager can see these three forms.

- Kusanya {amount} kwa maagizo yaliyo njiani.
- Agizo 1 lipo kwenye foleni ya leo na kiasi cha kukusanya ni {amount}.
- Maagizo {count} yapo kwenye foleni ya leo na kiasi cha kukusanya ni {amount}.

## Handoff and limitations

| Commit | Changes |
| --- | --- |
| `fbfbeb0b` | Merged `setup/granular-workspace-2026-12-09` after the S4 report at `aee6acfc`. |
| `88b8834c`, `e48817b9` | Pure functions and tests in `src/lib/admin/briefing.ts` and `briefing.test.ts`. English and Kiswahili templates in `src/lib/i18n/dictionaries/`. |
| `7ce9289a`, `fd786131` | Integrated `AdminOverview.tsx` with `MorningBriefing.tsx`, `BriefingRows.tsx` and `briefing.module.css`. Shared the stock read and linked the stock card in `Operations.tsx` and `DashboardCard.tsx`. Corrected phone columns and scroll spacing in `overview.module.css` and `operations.module.css`. |

Only the local Supabase stack at `127.0.0.1:54321` was used, selected with `scripts/dev/Use-LocalSupabase.ps1`. The application server was stopped. No shared QA mutation suites, account resets, pushes or deployments ran.

The captures cover simulated screens in Chromium. The Manager role, covered comparisons, quiet queue and read failures have unit coverage. The signed-in run used the two requested roles and the existing data. The next review is the Kiswahili wording above.
