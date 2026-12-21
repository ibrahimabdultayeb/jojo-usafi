# S13 · Order speed trends

## What changed

Progress shows eight weeks ending with the selected scorecard week, just below Service. Choose Confirm, Prepare, Dispatch, Deliver or Total. Hover, tap or focus a week to see its median, 80th percentile and order count. The solid blue line is the median and the dashed amber line is the 80th percentile. A hollow dot marks a partial week. A gap means there was no measured time.

Owners and Managers can change opening hours in Store Settings. Order staff can read the timetable and the trend. The database checks the role, rejects stale edits and records who changed the hours with the old and new values.

## How the clock works

The plan supplies a default in D6. The shop opens Monday through Saturday from 08:00 inclusive to 18:00 exclusive in Dar es Salaam. Sunday is closed. Settings allow one shift per day, including overnight shifts. Overlapping shifts, equal endpoints and a completely closed week are rejected.

- Progress, weekly and monthly Goals, and the scorecard use elapsed minutes for orders **placed while open**. This includes elapsed time after closing if the order arrived before closing. Changing the timetable recalculates history.
- A Monday 23:00 order stays out of that median. It counts separately as on time if confirmed by Tuesday 09:00. A Tuesday 07:00 order has the same deadline. A Saturday night order has until Monday 09:00. For custom hours we count the first 60 open minutes, skipping closures. Deadlines still ahead are listed separately. Waiting-order alerts also use open minutes.
- Confirmation, preparation and dispatch belong to the week their stage began. Delivery and total time belong to the week of paid completion. Missing or reversed timestamps contribute no time. Demo orders are excluded.
- The comparison in **How this is counted** uses the same rules as Progress. A median needs 10 orders in each period. A meaningful change needs both 20% and 10 minutes. If needed, four-week comparisons pool individual orders. The after-hours line shows counts alone below 30 due orders.

## Local checks and rollback

This work stayed in a separate local Supabase stack. It used synthetic orders and local logins. No live database access, push or deployment.

| Check | Result |
| --- | --- |
| Application | 1,564 unit tests passed in 150 files. Typecheck, production build, offline schema and EN/SW checks passed. Lint passed with 12 existing warnings. |
| [Migration](../../../supabase/migrations/20261222153000_order_speed.sql) | Applied locally. Regenerated public types match the checked-in types, apart from the file header and trailing whitespace. |
| [Database tests](../../../tests/db/order-speed.sql) | Ten measured times from 1 to 10 minutes produced a median of 5.5 and an 80th percentile of 8.2. Two demos were excluded. Two of three outside-hours orders met their deadlines. All five stages, the scorecard and monthly Goals agreed with the expected values. |
| Clock | Passed the 23:00, pre-opening, overnight, closed Sunday, short shift, opening and closing tests. A Saturday 17:00 order reaches 60 minutes at closing. It only exceeds 60 open minutes after Monday 08:00. |
| Access | Owner, Manager and order staff could read. Only Owner and Manager could change hours. Disabled and non-staff users were refused. Anonymous callers had no execute grant. Results contained no customer or money fields. |
| Browser saves | Moving Monday opening from 08:00 to 09:00 as Manager changed the eligible count from 16 to 12 in both readers. A stale Owner edit was rejected. Restoring 08:00 as Owner brought both counts back to 16. Each successful change created one audit entry. |
| [Rollback rehearsal](rollback.sql) | Restored the previous scorecard, Goals and alert functions and removed S13 inside a transaction. The script ends with a rollback. All 199 local orders and the audit history survived. |

I also committed the reversal on the disposable database and reapplied the migration. While S13 was absent, the scorecard, Service and the rest of Settings stayed available. Speed showed a retry and the hours editor stayed hidden. Both returned after reapplying. A real reversal drops the hours column, so a custom timetable would need to be saved first.

The SQL tests use disposable fixtures and end in a rollback. Run them on an empty local database with these migrations applied, using PostgreSQL with `ON_ERROR_STOP` enabled. The checks above cover the focused S13 database suite. No shared-data test scripts ran.

## Screenshots and alignment

Chromium used authenticated local accounts with the production build. These are synthetic examples. The selected week has 16 in-hours confirmations, a 26-minute median and a 35-minute 80th percentile. Four of six outside-hours orders met their deadline. A missing week breaks both lines.

All 12 combinations below passed. [Measurements](results.json) cover all five stages, the hours summary and the Owner editor. The checks compared 840 dots and 600 line segments with the original weekly values and column centres. The largest difference was under 0.001 CSS pixels. Across 1,882 frames, the card height and the distance between dots and adjoining line ends changed by 0 pixels. No labels, rows or controls overlapped. Invalid hours left the editor height unchanged.

English used normal motion and Kiswahili used reduced motion. Keyboard checks covered stage switching, week selection and the counting disclosure. The current week showed partial coverage and a history without measured times showed no dots. [Additional checks](extra-widths.json) passed for the Owner in Kiswahili at 390, 430, 768, 1024, 1920 and 3440 pixels. All sizes were tested in browser viewports.

| Role | Language | Width | Progress | Settings | Editor |
| --- | --- | ---: | --- | --- | --- |
| Owner | EN | 390 | [Speed](owner-en-390-speed.jpg) | [Hours](owner-en-390-hours.jpg) | [Edit](owner-en-390-edit.jpg) |
| Owner | EN | 1440 | [Speed](owner-en-1440-speed.jpg) | [Hours](owner-en-1440-hours.jpg) | [Edit](owner-en-1440-edit.jpg) |
| Owner | EN | 2560 | [Speed](owner-en-2560-speed.jpg) | [Hours](owner-en-2560-hours.jpg) | [Edit](owner-en-2560-edit.jpg) |
| Owner | SW | 390 | [Speed](owner-sw-390-speed.jpg) | [Hours](owner-sw-390-hours.jpg) | [Edit](owner-sw-390-edit.jpg) |
| Owner | SW | 1440 | [Speed](owner-sw-1440-speed.jpg) | [Hours](owner-sw-1440-hours.jpg) | [Edit](owner-sw-1440-edit.jpg) |
| Owner | SW | 2560 | [Speed](owner-sw-2560-speed.jpg) | [Hours](owner-sw-2560-hours.jpg) | [Edit](owner-sw-2560-edit.jpg) |
| Order staff | EN | 390 | [Speed](staff-en-390-speed.jpg) | [Hours](staff-en-390-hours.jpg) | Read only |
| Order staff | EN | 1440 | [Speed](staff-en-1440-speed.jpg) | [Hours](staff-en-1440-hours.jpg) | Read only |
| Order staff | EN | 2560 | [Speed](staff-en-2560-speed.jpg) | [Hours](staff-en-2560-hours.jpg) | Read only |
| Order staff | SW | 390 | [Speed](staff-sw-390-speed.jpg) | [Hours](staff-sw-390-hours.jpg) | Read only |
| Order staff | SW | 1440 | [Speed](staff-sw-1440-speed.jpg) | [Hours](staff-sw-1440-hours.jpg) | Read only |
| Order staff | SW | 2560 | [Speed](staff-sw-2560-speed.jpg) | [Hours](staff-sw-2560-hours.jpg) | Read only |

## Kiswahili for native review

The Activity Log reuses “Saa za kazi” for opening hours. Weekday names come from the browser’s Kiswahili calendar. Please check the time and percentile wording, especially the meaning of the first hour after reopening.

| English | Kiswahili |
| --- | --- |
| Order speed | Kasi ya kuhudumia maagizo |
| 8 weeks | Wiki 8 |
| Order stage | Hatua ya agizo |
| Confirm | Thibitisha |
| Prepare | Andaa |
| Dispatch | Tuma |
| Deliver | Fikisha |
| Total | Jumla |
| Median | Muda wa kati |
| 80% within | 80% ndani ya |
| Orders | Maagizo |
| Minutes | Dakika |
| Outside opening hours | Nje ya saa za kazi |
| Confirmed by the end of the first open hour | Yaliyothibitishwa ndani ya saa ya kwanza ya kazi |
| Awaiting deadline | Yanayosubiri muda wa mwisho |
| No orders outside opening hours | Hakuna maagizo nje ya saa za kazi |
| No times recorded for this stage | Hakuna muda uliorekodiwa kwa hatua hii |
| How this is counted | Jinsi tunavyohesabu |
| Median is the middle time. The second line shows the 80th percentile. Shorter is faster. | Muda wa kati ni thamani ya katikati. Mstari wa pili unaonyesha muda ambao asilimia 80 ya maagizo hayakuzidi. Muda mfupi ni bora. |
| Confirmation uses elapsed time for orders placed while open. Other orders have until the end of the first hour of trading after placement. We count them once that deadline passes. | Muda wa kuthibitisha unahusu maagizo yaliyowekwa duka likiwa wazi. Maagizo mengine yana hadi mwisho wa saa ya kwanza ya kazi baada ya kuwekwa. Tunayahesabu muda huo ukiisha. |
| Preparation runs from confirmation to preparing, dispatch from preparing to dispatch, delivery from dispatch to paid completion and total from placement to paid completion. | Maandalizi huanzia uthibitisho hadi kuanza kuandaa, utumaji tangu kuanza kuandaa hadi kutuma, na ufikishaji tangu kutuma hadi kukamilisha na kulipa. Jumla huanzia agizo lilipowekwa hadi kukamilika na kulipwa. |
| Open dots mark partial weeks. Gaps mean no measured time. We need 10 orders per period to judge the median and 30 due orders to show an after-hours percentage. Demo orders are excluded. | Nukta tupu ni wiki zisizokamilika. Pengo linamaanisha muda haukupimwa. Tunahitaji maagizo 10 kwa kila kipindi ili kutathmini muda wa kati na maagizo 30 yaliyofikia muda wa mwisho ili kuonyesha asilimia ya nje ya saa za kazi. Maagizo ya majaribio hayahesabiwi. |
| Median for the selected week | Muda wa kati kwa wiki iliyochaguliwa |
| Order speed is unavailable. | Kasi ya kuhudumia maagizo haipatikani. |
| Opening hours | Saa za kazi |
| Hours | Saa |
| These hours apply to past and future confirmations and waiting-order alerts in Tanzania time. | Saa hizi zinatumika kwa uthibitisho wa zamani na ujao na arifa za maagizo yanayosubiri kwa saa za Tanzania. |
| Open | Wazi |
| Closed | Imefungwa |
| Opens | Hufungua |
| Closes | Hufunga |
| An earlier closing time means the next day. | Saa ya kufunga ikiwa mapema zaidi, duka hufungwa siku inayofuata. |
| Edit hours | Badili saa |
| Save hours | Hifadhi saa |
| Opening hours saved | Saa za kazi zimehifadhiwa |
| Open at least one day and check for equal, missing or overlapping times. | Fungua angalau siku moja na uhakiki saa zinazofanana, zinazokosekana au zinazoingiliana. |
| Settings changed. Reload before editing. | Mipangilio imebadilika. Pakia upya kabla ya kubadili. |
| Couldn’t save hours. Try again. | Imeshindikana kuhifadhi saa. Jaribu tena. |
| Opening hours are unavailable. | Saa za kazi hazipatikani. |
| Day | Siku |
| None due yet | Bado muda haujafika |
| {hits} of {due} | {hits} kati ya {due} |
