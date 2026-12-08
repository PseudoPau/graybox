# Actual incomplete recording attempt

The first real-keyboard recording stopped making progress between the release stop near e 5.03 and target e 5.17; `waitForFunction` timed out after 95 seconds. No page/console/HTTP error was recorded and the owned browser closed normally. That attempt did not reach the endpoint or return and is not used as a completed delivery movie. The recorded report is preserved. No unrecorded cause is asserted.

The replacement harness retains real key input only, reads position/clock/focus/visibility during travel and logs/reissues an actual key release/press if input progress stalls. It never sets position/time, edits the movie or bypasses the runtime navigation mechanism. On failure it also attempts a final state/screenshot and raw partial movie capture.
