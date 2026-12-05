// Notes, letters, files and tapes. `evidence` marks the five pieces needed for the broadcast.
// `know` is the line that goes into the journal's Notes tab.
export const DOCS = {
  // ---------------- Chapter 1: The House ----------------
  d_scratched: {
    title: 'Folded note', style: 'child', chapter: 1,
    body: `<p>if your reading this your in the blue room</p><p>dont scream. he likes it</p><p>theres a vent in the wall by the door. the screws come out. i hid the screwdriver in the toy box under the bear</p><p>he isnt in the house. hes outside. he watches</p><p>M</p>`,
    know: 'Someone called M was in this room before me. The vent cover comes off with a screwdriver from the toy box.',
  },
  d_rules: {
    title: 'House rules', style: 'typed', chapter: 1,
    body: `<h3>HOUSE RULES</h3><p>1. Stay in your room.</p><p>2. Be quiet.</p><p>3. Lights out at nine.</p><p>4. Don't touch the front door.</p><p>5. You leave when you're ready.</p>`,
  },
  d_calendar: {
    title: 'Kitchen calendar', style: 'paper', chapter: 1,
    body: `<p><b>NOVEMBER</b>. No year. The other months have been torn out.</p><p>The 3rd is circled twice in red pen. Written under it, small: <i>the day she left</i></p><p>Nothing else on any of the other days.</p>`,
    know: 'Kitchen calendar: November 3rd is circled. "The day she left."',
  },
  d_study_note: {
    title: 'Note on the desk', style: 'paper', chapter: 1,
    body: `<p>Front door code hasn't changed. Still the day she left. Month then day, like Dad always did it.</p><p>Don't change it.</p><p>A</p>`,
    know: 'The front door code is the day "she" left. Month, then day.',
  },
  d_closure: {
    title: 'Letter, 1994', style: 'typed', chapter: 1,
    body: `<p><b>STATE DEPARTMENT OF HEALTH</b><br>Office of Research Oversight</p><p>Dr. Elias Voss<br>Halden Behavioural Annex</p><p>Dr. Voss,</p><p>After the review on 2 September, funding for your program has been withdrawn. All children enrolled must be handed over to state care by 1 December 1994.</p><p>Your request to keep Subject 1 on site is denied.</p><p>The site will be closed and sealed.</p>`,
    know: 'This place used to be a research program for children. The state shut it down in 1994.',
  },
  d_drawing: {
    title: 'Drawing', style: 'child', chapter: 1,
    body: `<p>(A house in black crayon. A square drawn around it. Then a bigger square around that, and another, until the crayon goes off the edge of the paper.)</p><p>(A stick figure in the middle. No mouth.)</p><p>MY HOUSE<br>Adrian, 7</p>`,
  },
  e_polaroids: {
    title: 'Shoebox of photos', style: 'paper', chapter: 1, evidence: 1,
    body: `<p>Instant photos. Eleven kids. Every one of them is sitting on the blue bed I woke up on.</p><p>Names on the white strip at the bottom. <i>2, 2003. 3, 2005. 4, 2006.</i> Up to <i>12, Mara E., 2024.</i></p><p>Under most of them: <b>house ok, yard ok</b>. A few just say <b>kept</b>.</p><p>There's a gap at the end of the row. Pencil on the cardboard: <b>13</b>.</p>`,
    know: 'Eleven kids were here before me. Mara was number 12. I\'m 13.',
  },

  // ---------------- Chapter 2: Outside ----------------
  d_annex_sign: {
    title: 'Sign', style: 'typed', chapter: 2,
    body: `<p><b>HALDEN BEHAVIOURAL ANNEX</b></p><p>OUTDOOR AREA. STAFF ONLY.</p><p>Children must stay in view of a camera at all times.</p>`,
  },
  d_plate_memo: {
    title: 'Memo', style: 'typed', chapter: 2,
    body: `<p>GATE 1</p><p>Plate order changes every week. It's painted on the wall behind the gate. You can see it on camera 2 from the guard hut.</p><p>Wrong order sets off the buzzer and resets it.</p>`,
    know: 'The gate opens if I step on the four plates in the right order. The order is painted behind the gate. Camera 2 in the guard hut shows it.',
  },
  e_visitor_log: {
    title: 'Visitor book', style: 'typed', chapter: 2, evidence: 2,
    body: `<p>Visitor sheets from 1995 to now. Almost every Sunday, one line: <i>A. Voss, maintenance.</i></p><p>One page from 2009 is different:</p><p><i>E. Voss, visitor, 2pm. Asked to see the house. I said no. Asked me to stop. I said no.</i></p><p>Taped inside the back cover is a newspaper clipping. <b>Dr. Elias Voss, 1938 to 2011.</b> "He leaves a son, Adrian."</p>`,
    know: 'His name is Adrian Voss. His father, Dr. Elias Voss, ran this place. Adrian kept it going after it closed.',
  },

  // ---------------- Chapter 3: The Maze ----------------
  d_weight: {
    title: 'Scratched warning', style: 'typed', chapter: 3,
    body: `<p>Painted: <b>WATCH THE PLATES</b></p><p>Scratched under it: <i>crouch and go slow and they dont click. M</i></p>`,
    know: 'The alarm plates in the Orchard don\'t go off if I crouch over them.',
  },
  d_shed: {
    title: 'Tag on a hook', style: 'paper', chapter: 3,
    body: `<p>Floodgate wheel. Keep it in the shed. A.</p>`,
    know: 'The wheel for the floodgate is in the Orchard shed.',
  },
  d_mara_crank: {
    title: 'Note wrapped round a crank', style: 'child', chapter: 3,
    body: `<p>found this in a toolbox. its a handle for a hatch</p><p>theres a shaft going up under the big room he calls the core. ladder at the top but the hatch needs winding open</p><p>if you find this take it. dont wait for me</p><p>Mara</p>`,
    know: 'Mara says there\'s a shaft up to the surface under "the core". The hatch at the top needs this crank.',
  },
  d_pump_log: {
    title: 'Pump log', style: 'typed', chapter: 3,
    body: `<p>Junction 4 tripped again. All the relays need feeding from the source or the Market gate won't open.</p><p>Spare card is in stall 9, under the till. Stop leaving it there. A.</p>`,
    know: 'There\'s a spare keycard in stall 9 in the Market, under the till.',
  },
  e_diary: {
    title: 'Diary, 1991', style: 'child', chapter: 3, evidence: 3,
    body: `<p><b>day 212.</b> dad moved the walls again last night. he says thats what the world does</p><p><b>day 230.</b> i found the door today. there was another room. dad was in it with his notebook. he said well done adrian</p><p><b>day 301.</b> i dont look for doors anymore. dad says that means its working</p><p><b>day 340.</b> i drew him a maze. he was really happy. he said one day ill make my own</p>`,
    know: 'When Adrian was a boy he was kept here by his own father, and taught that every door just leads to another room.',
  },

  // ---------------- Chapter 4: The Facility ----------------
  d_med7: {
    title: 'File: 7', style: 'typed', chapter: 4,
    body: `<p>7. Boy, 10.</p><p>House 9 days. Yard 41 days. Below 3 days.</p><p>Asked to go home on day 1. Stopped asking around day 30. Sat down in the pump room on day 41 and wouldn't get up.</p><p><b>Moved to the chair.</b></p>`,
  },
  d_med12: {
    title: 'File: 12', style: 'typed', chapter: 4,
    body: `<p>12. Mara Ellison, girl, 11.</p><p>House 2 days. Yard 16 days. Below: holding, cell 12.</p><p>Fights. Hides tools. Leaves notes for the next one. I never thought to do that.</p>`,
    know: 'Mara is alive. She\'s in cell 12.',
  },
  d_breaker_chart: {
    title: 'Breaker chart', style: 'typed', chapter: 4,
    body: `<p><b>BREAKER BOARD, LEVEL 2</b></p><p>A. Corridor lights<br>B. Lab 1<br>C. Lab 2<br>D. Lift<br>E. Cell locks<br>F. Cameras</p><p><b>NO MORE THAN 3 ON AT ONCE.</b> A fourth trips the main and everything goes off.</p><p>Lab door needs B and C.</p>`,
    know: 'Breaker board: max three switches on. Lab door needs B and C. Lift is D. Cell locks E. Cameras F.',
  },
  d_email: {
    title: 'Terminal', style: 'screen', chapter: 4,
    body: `<p>&gt; LEVEL 2 ACTIVE. NO. 13</p><p>&gt; CORE ON STANDBY</p><p>&gt; CHAIR ADJUSTED. HEIGHT 1.41 M</p><p>&gt; NO. 14: 3 NOV</p><p>&gt; reminder: he hides where I used to.</p>`,
    know: 'He\'s planning to take another kid on November 3rd. There\'s a chair set up for someone my height.',
  },
  d_archive_index: {
    title: 'Index card', style: 'typed', chapter: 4,
    body: `<p>ARCHIVE</p><p>Sessions 1 to 400 destroyed by order, 1994.<br>Session 401 kept by Dr. Voss. Do not play.</p><p>Get to it through the old air vent in Storage.</p>`,
    know: 'There\'s one tape left, Session 401. The archive is through the vent in Storage.',
  },
  e_report: {
    title: 'Final report, 1994', style: 'typed', chapter: 4, evidence: 4,
    body: `<p><b>FINAL REPORT (DRAFT)</b><br>E. Voss</p><p>Aim: to show that a child who learns every exit leads to another room will stop looking for exits. Over time he will start building rooms himself.</p><p>Result: Subject 1 draws mazes without being asked. He's stopped asking what's outside. He asks what's next.</p><p>Do not release him. It would ruin the result.</p><p>(Newer handwriting in the margin:) <i>It didn't ruin anything, Dad. I'm the result.</i></p>`,
    know: 'His father wanted to raise a child who would never look for a way out, and would end up building mazes for others. Adrian is that child.',
  },
  e_tape: {
    title: 'Tape: Session 401', style: 'paper', chapter: 4, evidence: 5,
    body: `<p><i>What's on the tape.</i></p><p><b>MAN:</b> Where does the door go, Adrian?</p><p><b>BOY:</b> Another room.</p><p><b>MAN:</b> And after that?</p><p><b>BOY:</b> Another room.</p><p><b>MAN:</b> Is there an outside?</p><p><b>BOY:</b> ...There's a road. I saw it from the roof. There's cars on it.</p><p><b>MAN:</b> That's a painting, Adrian. We've talked about this.</p><p><b>BOY:</b> ...Another room.</p><p><b>MAN:</b> Good boy.</p>`,
    lines: [
      { who: 'tape', text: 'Where does the door go, Adrian?' },
      { who: 'child', text: 'Another room.' },
      { who: 'tape', text: 'And after that?' },
      { who: 'child', text: 'Another room.' },
      { who: 'tape', text: 'Is there an outside?' },
      { who: 'child', text: "There's a road. I saw it from the roof. There's cars on it." },
      { who: 'tape', text: "That's a painting, Adrian. We've talked about this." },
      { who: 'child', text: 'Another room.' },
      { who: 'tape', text: 'Good boy.' },
    ],
    know: 'Session 401: Adrian saw a real road from the roof and his dad told him it was a painting. If people outside heard this, they\'d know everything.',
  },
  d_mara_intercom: {
    title: 'Mara, on the intercom', style: 'paper', chapter: 4,
    body: `<p>She's been in the cell sixteen days. The console by the door opens it, but only if the cell locks have power.</p><p>If I let her out, alarms go off and he'll know.</p><p>She knows where the shaft hatch is. She said she'll hold it open for me.</p>`,
    know: 'I can let Mara out from the cell block console if switch E is on. It\'ll set off the alarm.',
  },

  // ---------------- Chapter 5: The Core ----------------
  d_stage5: {
    title: 'Plaque', style: 'typed', chapter: 5,
    body: `<p><b>THE CHAIR</b></p><p>Whoever finishes gets the chair.</p><p>From the chair he watches the next one.</p>`,
  },
  d_shaft: {
    title: 'Notice', style: 'typed', chapter: 5,
    body: `<p><b>SERVICE SHAFT TO SURFACE</b></p><p>Lift needs <b>3</b> fuses. Spares kept in the pump room, the records room and the generator room.</p><p>Top hatch is wound open by hand.</p>`,
    know: 'The lift up the shaft needs three fuses: pump room, records room, generator room. The hatch at the top needs the crank, or someone holding it.',
  },
  d_broadcast: {
    title: 'Transmitter', style: 'screen', chapter: 5,
    body: `<p>&gt; EMERGENCY BROADCAST UNIT</p><p>&gt; NOT USED SINCE 1994</p><p>&gt; TRANSMITS ON ALL EMERGENCY CHANNELS</p><p>&gt; NOTHING LOADED</p>`,
  },
};

export const EVIDENCE_IDS = ['e_polaroids', 'e_visitor_log', 'e_diary', 'e_report', 'e_tape'];
