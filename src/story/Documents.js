// All readable documents, tapes and evidence. `evidence` marks the five Truth fragments.
export const DOCS = {
  // ---------------- Chapter 1 — The House ----------------
  d_scratched: {
    title: 'A note under the mattress', style: 'child', chapter: 1,
    body: `<p>if your reading this your in the blue room.</p><p>dont scream. he likes it when you scream, he writes it down.</p><p>the vent behind the toy box goes somewhere. the screws come out. i hid the screwdriver in the toy box under the bear.</p><p>be quiet in the hall. he listens.</p><p>— M</p>`,
    know: 'Someone called "M" was kept in this room before me. She left me a way out through the vent.',
  },
  d_rules: {
    title: 'House Rules (framed)', style: 'typed', chapter: 1,
    body: `<h3>HOUSE RULES</h3><p>1. Doors are for adults.</p><p>2. Quiet children are safe children.</p><p>3. Every room has a reason.</p><p>4. Lights are a privilege.</p><p>5. You will leave when you are ready. You will know you are ready because you will have left.</p>`,
  },
  d_calendar: {
    title: 'Kitchen calendar', style: 'paper', chapter: 1,
    body: `<p><b>NOVEMBER.</b> No year printed. The pages before it have been torn out.</p><p>The <b>3rd</b> is circled twice in red ink. Underneath, very small: <i>"the day she left."</i></p><p>Nothing else is written on any day.</p>`,
    know: 'Kitchen calendar: November 3rd circled — "the day she left".',
  },
  d_study_note: {
    title: 'Note on the study desk', style: 'paper', chapter: 1,
    body: `<p>Every lock in this house is a date. That is how Father did it and that is how I do it.</p><p>The front door is the day she left. Month first, always — he was particular.</p><p>I have not changed it in thirty years. I will not start now.</p><p>— A.</p>`,
    know: 'The front door keypad is a date: the day "she" left, month first.',
  },
  d_closure: {
    title: 'Letter: Notice of Closure', style: 'typed', chapter: 1,
    body: `<p><b>STATE DEPARTMENT OF HEALTH — OFFICE OF RESEARCH OVERSIGHT</b></p><p>To: Dr. Elias Voss, Director, Halden Behavioural Annex<br>Re: Continuity Program — Notice of Closure</p><p>Following the review of 2 September, funding for the Continuity Program is withdrawn effective immediately. All minors enrolled are to be released to state custody no later than 1 December 1994.</p><p>We note your request that Subject 1 be "retained for continuity of care." This request is denied.</p><p>The site is to be decommissioned and sealed.</p>`,
    know: 'This house is tied to a closed research program — the "Continuity Program" at the Halden Annex.',
  },
  d_drawing: {
    title: 'A child\'s drawing', style: 'child', chapter: 1,
    body: `<p>(A house, drawn in black crayon. Around it, a bigger square. Around that, a bigger one. And another, and another, until the crayon runs off the page.)</p><p>(In the very middle, a small stick figure with no mouth.)</p><p>MY HOUSE<br>by Adrian age 7</p>`,
  },
  e_polaroids: {
    title: 'Evidence: The shoebox', style: 'paper', chapter: 1, evidence: 1,
    body: `<p>A shoebox of instant photographs. Eleven children, each photographed on the same blue bed I woke up on.</p><p>The white borders are labelled in one neat hand: <i>Subject 2 — 2003. Subject 3 — 2005. Subject 4…</i> all the way to <i>Subject 12 — Mara E. — 2024.</i></p><p>Under each name: <b>House: passed. Maze: passed.</b> Some have a third line: <b>Continued.</b></p><p>The twelfth slot in the box is empty. Someone has written on the cardboard: <b>13 — the boy.</b></p>`,
    know: 'There were eleven children before me. They all "passed" the house. Some were "continued". Mara was number 12.',
  },

  // ---------------- Chapter 2 — The Revelation ----------------
  d_annex_sign: {
    title: 'Sign on the guardhouse', style: 'typed', chapter: 2,
    body: `<p><b>HALDEN BEHAVIOURAL ANNEX</b><br>OUTDOOR CONDITIONING AREA — "THE YARDS"</p><p>Authorised staff only.<br>Subjects must remain within sight of a camera at all times.</p>`,
  },
  d_plate_memo: {
    title: 'Maintenance memo', style: 'typed', chapter: 2,
    body: `<p>LOCK YARD — GATE 1</p><p>Plate order changes weekly. Current order is painted on the wall behind the gate. Check it on <b>camera 2</b> from the guardhouse before stepping on anything.</p><p>Wrong order resets the gate and sounds the buzzer. He will hear the buzzer.</p>`,
    know: 'The Lock Yard gate opens when the four plates are stepped on in the order painted behind the gate — visible on camera 2 in the guardhouse.',
  },
  e_visitor_log: {
    title: 'Evidence: Visitor log', style: 'typed', chapter: 2, evidence: 2,
    body: `<p>A binder of visitor sheets, 1995 to now. Nearly every Sunday, the same entry: <i>"A. Voss — maintenance."</i></p><p>One page from 2009 is different:</p><p><i>"E. Voss — visitor — 14:00. Asked to see the house. Refused. Asked him to stop. Refused. Asked him whether he remembers the door. He laughed."</i></p><p>Pinned to the back cover: an obituary clipping. <b>Dr. Elias Voss, 1938–2011, psychologist.</b> "He is survived by his son, Adrian."</p>`,
    know: 'The man is Adrian Voss. His father, Dr. Elias Voss, ran the original program. Adrian has kept the site running since it closed.',
  },

  // ---------------- Chapter 3 — The Maze ----------------
  d_weight: {
    title: 'Stencilled warning', style: 'typed', chapter: 3,
    body: `<p><b>THE PLATES TAKE YOUR WEIGHT.</b></p><p>Below, scratched with something sharp: <i>crouch over them slow and they don't click — M</i></p>`,
    know: 'Alarm plates in the Orchard can be crossed safely if I crouch over them.',
  },
  d_shed: {
    title: 'Tag on a hook', style: 'paper', chapter: 3,
    body: `<p>"Floodgate valve wheel — keep in the Orchard shed. A full turn opens the Pumping Station gate. — A."</p>`,
    know: 'The valve wheel for the Pumping Station floodgate is kept in the Orchard shed.',
  },
  d_mara_crank: {
    title: 'Note wrapped around a crank', style: 'child', chapter: 3,
    body: `<p>found this in a toolbox and hid it here. its a crank for a hatch.</p><p>the big pipes go DOWN. theres a shaft under the place he calls the core. a ladder to the top. the hatch needs turning by hand.</p><p>if you find this and im not out, take it. dont wait for me.</p><p>— Mara (#12)</p>`,
    know: 'Mara says there\'s a service shaft beneath "the core" leading to the surface. Its hatch needs a hand crank.',
  },
  d_pump_log: {
    title: 'Pumping Station log', style: 'typed', chapter: 3,
    body: `<p>Junction 4 tripped again. Every relay has to be fed from the source before the Market gate will take current.</p><p>Spare maintenance card left in <b>Stall 9, under the till</b>. Stop leaving it there. — A.</p>`,
    know: 'A spare maintenance card is hidden in Stall 9 in the Market, under the till.',
  },
  e_diary: {
    title: 'Evidence: A boy\'s diary (1991)', style: 'child', chapter: 3, evidence: 3,
    body: `<p><b>day 212.</b> father moved the walls again in the night. he says the maze is never the same because the world is never the same.</p><p><b>day 230.</b> i found the door today. there was another room behind it. father was waiting in it with a notebook. he said well done adrian.</p><p><b>day 301.</b> i dont look for doors anymore. father says that means it is working.</p><p><b>day 340.</b> i drew the maze for him. he was so happy. he said one day i will build my own.</p>`,
    know: 'As a boy, Adrian Voss was Subject 1 of his father\'s program. He was trained to believe every exit leads to another room.',
  },

  // ---------------- Chapter 4 — The Facility ----------------
  d_med7: {
    title: 'Medical record: Subject 7', style: 'typed', chapter: 4,
    body: `<p>SUBJECT 7 — M, 10 Y.<br>House: 9 days. Maze: 41 days. Facility: 3 days.</p><p>Notes: Asked to go home on day 1. Stopped asking on day 30. On day 41 sat down in the Pumping Station and would not move.</p><p>Outcome: <b>Continued — transferred to Stage 5 (Observer).</b></p>`,
  },
  d_med12: {
    title: 'Medical record: Subject 12', style: 'typed', chapter: 4,
    body: `<p>SUBJECT 12 — MARA ELLISON, F, 11 Y.<br>House: 2 days (!). Maze: 16 days. Facility: holding, cell 12.</p><p>Notes: Resists. Hides tools. Leaves notes for the next subject. <i>Excellent.</i> She is teaching him the way I was never taught.</p><p>Outcome: pending.</p>`,
    know: 'Mara is alive. She\'s held in cell 12 in the facility.',
  },
  d_breaker_chart: {
    title: 'Load chart — Sub-level 2', style: 'typed', chapter: 4,
    body: `<p><b>BREAKER BOARD — SUB-LEVEL 2</b></p><p>A — Corridor lighting<br>B — Laboratory (primary)<br>C — Laboratory (secondary)<br>D — Elevator<br>E — Cell block locks<br>F — Camera network</p><p><b>MAXIMUM THREE CIRCUITS LIVE.</b> A fourth trips the main and kills everything — and makes one hell of a bang.</p><p>The lab door needs BOTH lab circuits.</p>`,
    know: 'The breaker board allows only three circuits at once. The lab door needs B and C. The elevator is D. Cell locks are E. Cameras are F.',
  },
  d_email: {
    title: 'Terminal: SYSTEM MESSAGES', style: 'screen', chapter: 4,
    body: `<p>&gt; STAGE 3 (FACILITY) ACTIVE — SUBJECT 13</p><p>&gt; STAGE 4 (CORE) STANDBY</p><p>&gt; STAGE 5 (OBSERVER) — CHAIR CALIBRATED. SUBJECT 13 HEIGHT 1.41M.</p><p>&gt; SUBJECT 14 ACQUISITION: SCHEDULED. LOCATION: [REDACTED]. DATE: 3 NOV.</p><p>&gt; NOTE TO SELF: he hides in the same places I did. Remember that.</p>`,
    know: 'He has already planned a fourteenth child, on November 3rd. And a "chair" has been calibrated for my height.',
  },
  d_archive_index: {
    title: 'Archive index card', style: 'typed', chapter: 4,
    body: `<p>ARCHIVE — RESTRICTED</p><p>Sessions 1–400: destroyed per order of the State, 1994.<br>Session 401: <i>retained by Dr. Voss. Do not archive. Do not play.</i></p><p>Access via the old ventilation run from Storage.</p>`,
    know: 'One recording — Session 401 — was never destroyed. The archive can be reached through a vent in Storage.',
  },
  e_report: {
    title: 'Evidence: Continuity Program — Final Report', style: 'typed', chapter: 4, evidence: 4,
    body: `<p><b>CONTINUITY PROGRAM — FINAL REPORT (DRAFT)</b><br>Dr. E. Voss, 1994</p><p><b>Hypothesis.</b> A child taught that every exit leads to another enclosure will cease to seek exits. Given time, he will build enclosures of his own.</p><p><b>Findings.</b> Subject 1 has begun drawing mazes unprompted. He no longer asks what is outside. He asks what is next.</p><p><b>Recommendation.</b> Continuation. The subject should not be released; release would interrupt the result.</p><p>(Handwritten in the margin, newer ink:) <i>The result was not interrupted, Father. I am the result.</i></p>`,
    know: 'The program\'s goal was a child who would stop looking for exits — and build mazes for others. Adrian is the "result".',
  },
  e_tape: {
    title: 'Evidence: Session 401 (tape)', style: 'paper', chapter: 4, evidence: 5,
    body: `<p><i>Transcript of the cassette.</i></p><p><b>MAN:</b> Where does the door go, Adrian?</p><p><b>BOY:</b> To another room.</p><p><b>MAN:</b> And after that room?</p><p><b>BOY:</b> Another room.</p><p><b>MAN:</b> Is there an outside?</p><p><b>BOY:</b> …There's a road. I saw it from the roof. There's a road and cars on it.</p><p><b>MAN:</b> That's a painting, Adrian. We've talked about the painting.</p><p><b>BOY:</b> …Another room.</p><p><b>MAN:</b> Good boy.</p>`,
    lines: [
      { who: 'tape', text: 'Where does the door go, Adrian?' },
      { who: 'child', text: 'To another room.' },
      { who: 'tape', text: 'And after that room?' },
      { who: 'child', text: 'Another room.' },
      { who: 'tape', text: 'Is there an outside?' },
      { who: 'child', text: "There's a road. I saw it from the roof. There's a road, and cars on it." },
      { who: 'tape', text: "That's a painting, Adrian. We've talked about the painting." },
      { who: 'child', text: 'Another room.' },
      { who: 'tape', text: 'Good boy.' },
    ],
    know: 'Session 401: Adrian once saw a real road from the roof. His father convinced him it was a painting. Proof of everything — if anyone outside could hear it.',
  },
  d_mara_intercom: {
    title: 'Mara, through the intercom', style: 'paper', chapter: 4,
    body: `<p>She said she's been here sixteen days in the cell. She said the cell lock is on its own circuit, and the console in the cell block releases it — if the lock has power.</p><p>She said if I let her out, he'll know. Alarms. Everything.</p><p>She said she knows where the shaft hatch is and she can hold it for me.</p>`,
    know: 'Mara can be released from the cell-block console if circuit E (cell locks) has power. It will trigger an alarm.',
  },

  // ---------------- Chapter 5 — The Core ----------------
  d_stage5: {
    title: 'Plaque: Stage 5', style: 'typed', chapter: 5,
    body: `<p><b>STAGE 5 — THE OBSERVER</b></p><p>The subject who completes the maze is offered the chair.</p><p>From the chair he will watch Subject 14.</p><p>He will learn to love the watching.</p><p><b>Continuity is preserved.</b></p>`,
  },
  d_shaft: {
    title: 'Service shaft notice', style: 'typed', chapter: 5,
    body: `<p><b>SERVICE SHAFT — SURFACE ACCESS</b></p><p>Lift panel requires <b>three (3)</b> 60A fuses. Spares are kept in the Pump Room, the Records Room and the Generator Room.</p><p>Top hatch is manual. Use the crank.</p>`,
    know: 'The service shaft lift needs three fuses (Pump Room, Records Room, Generator Room). The hatch needs a crank — or someone holding it.',
  },
  d_broadcast: {
    title: 'Transmitter console', style: 'screen', chapter: 5,
    body: `<p>&gt; EMERGENCY BROADCAST UNIT — HALDEN ANNEX</p><p>&gt; STATUS: DORMANT SINCE 1994</p><p>&gt; CAPABLE OF TRANSMITTING ON ALL CIVIL EMERGENCY BANDS</p><p>&gt; NO EVIDENCE LOADED</p>`,
  },
};

export const EVIDENCE_IDS = ['e_polaroids', 'e_visitor_log', 'e_diary', 'e_report', 'e_tape'];
