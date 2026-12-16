# SkillPath browser release checklist

Use test accounts, two different goals, a verified test sender and a staging database. Record the commit, browser, viewport, result and evidence for each run. Simulate delays and errors only on local fixtures or staging.

## Five release checks

| ID | Action | Pass condition |
| --- | --- | --- |
| R1 | Visit the homepage with a slow session check. Refresh a protected route, then simulate a temporary API failure. | Public content renders immediately. Protected content waits for verification. A temporary outage offers Retry. |
| R2 | Register, verify in a new tab, sign in and reset the password from email. Repeat registration with mail disabled, restore mail and resend. | Both deep links open. Only the new password works. Delivery failure offers a resend for the pending account. |
| R3 | Submit a goal twice, complete two steps quickly and reload. Switch to another goal using the keyboard and refresh again. | One goal is created per submission. Both completions persist, the dashboard agrees and the URL matches the selected goal. |
| R4 | Regenerate a partly completed goal with an empty or unavailable provider. Then return a valid replacement. | Failure leaves the original plan and percentage intact. Only a confirmed, successful replacement resets progress. |
| R5 | Visit the API root and check `/api/health` directly and through the frontend. Open verification, reset and roadmap paths directly. | The API root responds without a file error. Health reports 200 with a connected database and 503 when disconnected. Frontend routes load on refresh. |

## Targeted regression checks

| Area | Action and expected result |
| --- | --- |
| Account | Enter a wrong current password. Profile stays open with an error and a join date. Simulate failed logout and confirm it shows an error. Retry successfully. |
| Lessons and quizzes | Delay the first request and select another topic. Only the latest topic appears. An incomplete quiz awards no credit. Passing a five-question quiz updates its own step. |
| Chat | Send a question during a simulated provider error. Reload chat and retry. The original question remains available and appears once after the reply. |
| Projects | Switch goals during loading. Verify ideas match the selected goal. Save one, refresh and open Saved. Choose an empty difficulty and clear the filter. Malformed suggestions must leave navigation usable. |
| Resources and admin | Search for literal punctuation. Simulate failed resource reads, then retry. Fail an admin status change and confirm an error appears without changing the status. |
| Keyboard and contrast | Use Enter and Space to select a goal. Open Delete, tab inside the dialog and press Escape. Focus returns to Delete. Verify password and Send buttons have names. Check both themes for at least 4.5 to 1 contrast on normal input and button text. |
| Mobile and storage | Use the [Wi-Fi setup](../README.md#testing-on-a-phone-over-wi-fi). At 320 px open the current page from the drawer. It closes. Disable browser storage and check that the site still renders. |
| Footer | Follow the GitHub icon to the Skillpath repository. No social icon should link to an empty fragment. |
