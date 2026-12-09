# CONTENT-10 — Kiswahili review of 404 / error-page strings

Team review (not a native sign-off). Keys unchanged. 13 strings reviewed, 2 changed, 11 OK.

| Key | EN | Old SW | New SW | Reason |
| --- | --- | --- | --- | --- |
| `notFound.body` | The link may have changed. Let’s help you find what you need. | Huenda kiungo kimebadilika. Tafuta unachohitaji hapa. | Huenda kiungo kimebadilika. Tukusaidie kupata unachohitaji. | Old SW was an instruction; EN is an offer of help, so friendlier tone matches. +11% length |
| `recovery.adminHome` | Back to overview | Rudi muhtasari | Rudi kwenye muhtasari | Same wording as `adminCatalogue.back`. Admin only; 14 → 21 characters, single button line |
| `notFound.title`, `.cta` | We couldn’t find that page / Back to the shop | Ukurasa haukupatikana / Rudi dukani | OK | Matches `notFoundTitle` |
| `recovery.pause`, `.title`, `.body`, `.retry` | | Subiri kidogo / Ukurasa haujapakia / … | OK | Natural; "mwanzo" = nav.home |
| `recovery.home`, `.contact`, `.browse` | | Rudi mwanzo / Unahitaji msaada? Wasiliana nasi / Tafuta bidhaa unazohitaji | OK | "Wasiliana nasi" = footer.contactUs |
| `recovery.adminTitle`, `.adminBody`, `.adminMissingTitle`, `.adminMissingBody` | | | OK | Consistent with admin strings |
