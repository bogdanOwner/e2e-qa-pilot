# The message

Used by [check-regression](SKILL.md). A person who did not see the run must understand it in ten seconds, and must be able to check it.

## Short part, always

```text
<VERDICT>: <what the user of the app sees, or what is wrong with the test>
Tests: <count> (<case ids or titles>)
Proof: <one fact that can be checked, with a link or a file and line>
Not <closest other verdict>: <the fact that rules it out>
Likely cause: <commit, value, or reason>
Not checked: <only when a check was not possible>
Next: <what happens now, and who does it>
```

- The verdict is the first word. Use the names from the table in [SKILL.md](SKILL.md#4-choose-the-verdict), in capitals and with a space for the hyphen.
- One line per field, in plain words. No stack trace and no locator, unless the locator is the problem.
- **Proof** is something you saw: a response, a line of code, a sentence in a ticket. "The test timed out" is not proof. A `regression` needs two facts: what the app does, and where the opposite is written.
- **Not** names the verdict that a reader would suspect first. It is the check on your own answer. If you cannot fill it, the verdict is `unclear`.
- Write `Cause:` when it is proven and `Likely cause:` when it is not. Write `Cause: not found` instead of a guess.
- With several causes, begin with one line that counts them, such as `13 failed tests, 3 causes: 0 regressions, 1 intended change, 2 test problems.` Then one message per cause. A test with two causes is listed under both, and the first line says so.

## Long part, when it helps

Add it for a `regression`, for `flaky`, for `unclear`, when attempts of one test failed in different ways, when a document disagrees with the verdict, and when the person asks. Leave out what the short part already says.

- **Expected and actual**, with the step number and where the expected result is written.
- **Attempts:** a table with where it ran (CI or local), the commit, the result, the step, and what differed, such as the time or the screen variant.
- **Checked and ruled out:** one line per check, with its result.
- **Evidence:** the response, the quote, or the changed code, a few lines at most, and one screenshot of the failed step.
- **Also seen:** a problem that did not cause this failure, in one line.

## Examples

### Regression

```text
REGRESSION: a booking cannot be saved
Tests: 2 (QA-12, QA-15)
Proof: Save returns error 500. Step 4 of QA-12 expects "Booking saved".
Not flaky: failed 3 of 3 times in CI and once locally, at the same step.
Likely cause: frontend commit abc1234 "New booking form". No ticket, design, or pull request asks for this.
Next: no test was changed. Send this to the frontend team.
```

### Intended change

```text
INTENDED CHANGE: the profile now asks for a phone number before Save
Tests: 1 (QA-20)
Proof: ticket SHOP-88 says "Phone number is required". Commit def5678 adds the field.
Not a regression: the profile is saved when the phone number is filled in.
Cause: the test does not fill in the new field.
Next: shall I update the test? The expected result does not change.
```

### Test problem

```text
TEST PROBLEM: the test books a date that has passed
Tests: 4 (QA-31 to QA-34)
Proof: tests/booking.spec.ts:12 uses 2026-03-01. The API answers 400 "Date must be in the future".
Not a regression: rejecting a past date is correct. A booking for tomorrow is accepted.
Cause: a fixed date in the test.
Next: shall I compute the date from the day of the run?
```

### Flaky

```text
FLAKY: the search test sometimes checks the list too early
Tests: 1 (QA-40)
Proof: on commit 9ab0123 it failed 1 of 3 times in CI and passed locally.
Not a regression: the same results appear in every attempt, 1 to 6 seconds after the search.
Likely cause: slow answers from the search API. No failed request, experiment, or fixed data was found.
Next: is a search of up to 6 seconds acceptable? If yes, the test should wait for it. If no, this is an app problem.
```

### Environment

```text
ENVIRONMENT: the test site was down during the run
Tests: all 24
Proof: the first page returned 503 in every test, from 02:00 to 02:14.
Not a regression: the site answers now, and QA-12 passes locally.
Cause: the site did not respond.
Next: no test was changed. Run CI again when you are ready.
```

### Unclear

```text
UNCLEAR: the order page no longer shows the delivery date
Tests: 1 (QA-52)
Proof: step 3 of QA-52 expects a delivery date. The date now appears only in the email.
Not flaky: failed 3 of 3 times in CI and once locally.
Likely cause: frontend commit 77cd890 removed it. Nothing says whether that was wanted.
Next: was the delivery date removed from the order page on purpose? Yes: I offer a test update. No: it is a regression.
```
