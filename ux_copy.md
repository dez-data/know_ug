# UX Copy: know_uganda (site, translation, Crane)

Use these strings exactly. Put them in `content/ui/en.json` (keys in section 6) so they can be translated. Do not write new copy in components. If a string is missing, ask rather than invent it.

---

## 1. Voice and tone

- **Who is reading:** someone about to travel to an office, often on a phone, often stressed about losing a day or a fee. They want certainty and plain words.
- **Voice:** plain, direct, calm. Sentence case. Active voice. Short sentences. No filler, no marketing, no jokes.
- **Success:** brief and neutral. **Errors:** say what happened, why, and what to do next. No apology, no blame. **Warnings:** clear and actionable.
- **Honesty rule:** if a detail is unverified, say so in the same place the detail would appear. The phrase is always "Confirm at the office". Never soften it, never invent a substitute.

## 2. Glossary (one name per thing)

| Use | Don't use |
|---|---|
| guide | article, post, page |
| office | branch, centre, counter (unless a guide names a specific one) |
| What to bring | requirements, documents list |
| Fees | costs, charges, payment |
| Where to go | location, address |
| How long it takes | processing time, turnaround |
| Why applications get turned back | rejection reasons, common mistakes |
| Source and last verified | references, citations |
| Not yet verified | unconfirmed, pending |
| Confirm at the office | check with the office, TBD, N/A |
| Crane | the bot, the chatbot, the assistant |
| Translated by AI | machine translated, auto-translated |

---

## 3. Recommended copy by screen

### Shared
| Element | Copy |
|---|---|
| Demo bar | Sample content, not official. Confirm at the office. |
| Skip link | Skip to content |
| Nav links | Guides / What's in each guide / Ask Crane |
| Menu button (closed / open) | Open menu / Close menu |
| Language names | English / Luganda / Runyankole / Acholi |
| Language announced on change | Language changed to {language}. |
| Footer slogan | Make one trip, not two. |
| Footer notice | Sample content, not official. Confirm at the office. |
| Footer AI note | Translated by AI. Confirm details at the office. |
| Footer disclaimer | know_uganda is an independent open source project. It is not a government service and is not affiliated with any agency. |
| Footer privacy link | Privacy |

### Privacy page
| Element | Copy |
|---|---|
| Title | Privacy |
| Paragraph 1 | know_uganda does not ask for your name or any personal details, and does not use advertising cookies. |
| Paragraph 2 | If you use Crane, the question you send is processed by our servers and by the AI services we use to understand and translate it. Please do not type personal details such as ID numbers or phone numbers. Crane does not save your questions or its answers. |
| Paragraph 3 | We keep only counts, such as how many questions were asked, to keep the service running and to prevent misuse. |

### Home
| Element | Copy |
|---|---|
| Hero headline | Make one trip, not two. |
| Hero intro | See what to bring, what it costs and where to go before you leave home. Read it in English, Luganda, Runyankole or Acholi. |
| Primary button | Find your guide |
| Secondary button | Ask Crane |
| Ticket bar left / right | Visit checklist / Sample |
| Ticket title | National ID |
| Ticket footer | Tick items off as you collect them. |
| Ticket values (until verified) | Confirm at the office |
| Guides heading | What do you need to do? |
| Read time | {n} min read |
| Six things heading | Every guide covers the same six things. |
| Six things intro | Each guide follows the same order, so you always know where to look. |
| Language heading | Read this in your language. |
| Language intro | AI translates each guide into Luganda, Runyankole and Acholi. Agency names such as NIRA and URSB, form names and numbers stay in English. |
| Language warning | Translated by AI. Confirm details at the office. |

**The six headings and descriptions (used in the ticket, the six-things band, and every guide):**
| Heading | Description |
|---|---|
| What to bring | The documents you need, so you only make one trip. |
| Fees | What it costs, before you leave home. |
| Where to go | The right office for your application. |
| How long it takes | How much time to plan for. |
| Why applications get turned back | The common reasons people are sent back. |
| Source and last verified | Where each detail comes from and when it was last checked. |

**Guide list (title / summary / agency / category / read time):**
| Title | Summary | Agency | Category | Time |
|---|---|---|---|---|
| Apply for a National ID | What to bring, what it costs and where to go to apply for a National ID with NIRA. | NIRA | Identity | 4 min read |
| Apply for a passport | What to bring, what it costs and where to go to apply for a passport. | Immigration (confirm the agency name before publishing) | Travel documents | 4 min read |
| Register a business name | What to bring, what it costs and where to go to register a business name with URSB. | URSB | Business | 4 min read |
| Prepare for any office visit | Check first, write it down and ask the right questions, so one visit is enough. | Every office | Basics | 3 min read |
| Read guides in your language | How AI translation works for Luganda, Runyankole and Acholi, and what to double-check. | Translation | Language | 2 min read |

### Translation states
| Situation | Copy |
|---|---|
| Translation failed or unavailable | Translation isn't available right now. Showing the English version. |
| This guide has no translation yet | This guide isn't translated yet. Showing the English version. |
| Any translated page | Translated by AI. Confirm details at the office. |

### Crane page
| Element | Copy |
|---|---|
| Page headline | Ask Crane. |
| Intro | Crane answers questions about your visit using the guides on this site. Ask in English, Luganda, Runyankole or Acholi. Type your question or say it out loud. |
| Point 1 / 2 / 3 | Answers only from the guides. / Tells you which guide it used. / Says so when a detail isn't verified. |
| AI note (red) | Crane is an AI. Confirm details at the office. |
| Panel sub-line | Answers from the guides |
| Welcome message | Hello, I'm Crane. Ask me what to bring, what it costs or where to go. I only answer from the guides on this site. |
| Suggestions label | Try asking |
| Suggestion 1 | What should I bring for a National ID? |
| Suggestion 2 | Where do I go to register a business name? |
| Suggestion 3 | How long does a passport take? |
| Suggestion 4 | Why do applications get turned back? |
| Input placeholder | Type your question |
| Input while answering | Crane is answering… |
| Mic button label | Speak your question |
| Send button label | Send question |
| Thinking | Checking the guides… |
| Source row label | From the guide |
| Unverified tag | Not yet verified |
| Verified tag | Verified {date} |
| Listen button | Listen in {language} |
| Listening title | Listening… |
| Listening hint | Speak in {language}. Tap "Done speaking" when you finish. |
| Listening buttons | Cancel / Done speaking |
| Composer disclaimer (English) | Crane is an AI. Confirm details at the office. |
| Composer disclaimer (other languages) | Crane is an AI and translates with AI. Confirm details at the office. |

### Crane answers (templates)
| Situation | Copy |
|---|---|
| Guide section unverified | I can't tell you the {topic} yet, because it hasn't been verified for this guide. Confirm at the office before you go. These questions will help when you get there: |
| Suggested questions for the unverified case | Is this the right office for my application? / Do I need original documents, copies, or both? / What should I bring if I have to come back? |
| Question not covered by any guide | The guides don't cover that yet. Confirm at the office, or read the guides on this site. |
| Off-topic question | I can only help with the guides on this site, such as the National ID, passport and business name. Try one of these questions: |
| Verified answer | The answer in plain words, then the source row. Keep it short. Never add facts that are not in the guide. |

### Crane fixed replies (not written by the model)
These replies are built by the server from fixed strings. The model only writes the short answer text when a question is answered from verified content.
| Situation | Copy |
|---|---|
| Section unverified | I can't tell you the {topic} yet, because it hasn't been verified for this guide. Confirm at the office before you go. These questions will help when you get there: |
| Question not covered | The guides don't cover that yet. Confirm at the office, or read the guides on this site. |
| Off-topic | I can only help with the guides on this site, such as the National ID, passport and business name. Try one of these questions: |
| Privacy | Please don't type personal details such as ID or phone numbers. Ask your question without them. |
| Answer failed the grounding check | The guides don't cover that yet. Confirm at the office, or read the guides on this site. |
| Topic names used in {topic} | document list / fees / office / timeline / common reasons for being turned back |

### Errors and edge states (Crane)
Structure for every message: what happened, why, what to do.
| Situation | Title | Body | Buttons |
|---|---|---|---|
| Crane unavailable | Crane isn't available right now. | Your question wasn't sent. Try again in a moment, or read the guides. Confirm details at the office. | Try again / Browse guides |
| No internet | You're offline. | Your question wasn't sent. Connect to the internet and try again. | Try again |
| Too many questions | Too many questions for now. | Wait a minute, then try again. | Try again |
| Question too long | Your question is too long. | Shorten it to 500 characters or fewer, then send it again. | (none) |
| Microphone blocked | Crane can't use your microphone. | Allow microphone access in your browser settings, or type your question. | Type instead |
| Speech not understood | Crane couldn't hear that. | Try again in a quieter place, or type your question. | Try again / Type instead |
| Listen unavailable | Crane can't read this aloud right now. | You can still read the answer. | (none) |

### Guides index and guide page
| Element | Copy |
|---|---|
| Index heading | Guides |
| Index intro | Every guide covers the same six things. None are verified yet, so details show "Confirm at the office" until they are. |
| Row status, unverified | Not yet verified |
| Row status, partly verified | Partly verified |
| Row status, verified | Verified {date} |
| Unverified notice title | This guide isn't verified yet. |
| Unverified notice body | We haven't checked these details against the official source, so we aren't showing them. Confirm at the office before you go. |
| Unverified questions heading | Ask at the office |
| Unverified questions | Is this the right office for my application? / Do I need original documents, copies, or both? / What should I bring if I have to come back? |
| Partly verified notice title | Some details aren't verified yet. |
| Partly verified notice body | Details marked "Confirm at the office" haven't been checked against the official source. Confirm them at the office before you go. |
| Report link label | Report a mistake |
| Report link help | Found something wrong? Tell us and we will check it against the official source. |
| Link: general prep | Prepare for any office visit |
| Link: assistant | Ask Crane |

Note: the index intro must change when the first guide is verified. Build it from the data: while every guide is unverified use the sentence above; once at least one is verified use "Every guide covers the same six things. Details show "Confirm at the office" until a guide is verified." Keep the wording in `en.json`, with the condition in code.

### Other pages
| Element | Copy |
|---|---|
| 404 title / body / button | We can't find that page. / The link may be old or mistyped. / Go to the guides |
| Guide page: previous / next | Previous guide / Next guide |
| Guide page: back link | All guides |
| Guide page: at-a-glance heading | Before you go |

---

## 4. Alternatives for the key elements

| Element | Option | Copy | Tone | Best for |
|---|---|---|---|---|
| Hero headline | A (current) | Make one trip, not two. | Direct | Speaks to the real cost of a wasted trip. Short, translates cleanly. |
| | B | Know what to bring before you go. | Plain | If a headline without a number reads easier in translation. |
| | C | One visit is enough. | Reassuring | Shorter, but less specific. |
| Unverified value | A (current) | Confirm at the office | Direct, actionable | Works as both status and instruction. Keep as the fixed string. |
| | B | Not yet verified | Neutral | Use for the verification tag, not for field values. |
| Crane error title | A (current) | Crane isn't available right now. | Neutral | States the fact without apology. |
| | B | Crane couldn't answer. | Neutral | If the problem is the question, not the service. |
| Translation failure | A (current) | Translation isn't available right now. Showing the English version. | Neutral | Tells the person what they will see. |
| | B | We couldn't translate this page. Showing English. | Direct | Shorter for small screens. |

## 5. Rationale

- **Concrete over clever:** "Make one trip, not two" names the real cost. Guide titles name the task ("Apply for a National ID"), not the topic.
- **One term per thing:** the same six headings appear in the ticket, the guides, and the six-things band, so people learn where to look.
- **Honest status:** "Confirm at the office" and "Not yet verified" appear exactly where the missing fact would be. This is the project's trust feature.
- **Errors explain and direct:** each states what happened and what to do, without apologising or blaming.
- **Fixes to the Framer copy:** (1) "Translation isn't connected yet" was a developer message, now replaced with a user-facing one; (2) the passport guide showed "Confirm at the office" in the agency slot; (3) the Crane composer repeated "Crane is an AI. Translated by AI." in the English version; (4) the Crane unverified answer reused "Not yet verified" as both tag and sentence, now consistent.

## Localization Notes (for translators and Copilot)

- **Keep in English:** NIRA, URSB, "National ID", form names, fees and numbers, and the product names know_uganda and Crane.
- **Fixed string:** "Confirm at the office" is translated once and reused everywhere, never reworded.
- **Length:** Luganda, Runyankole, and Acholi strings often run 20% to 40% longer than English. Layouts must wrap, never truncate. Test with the longest translation.
- **No idioms:** "Make one trip, not two" is literal enough, but have a native speaker confirm it reads naturally. Avoid wordplay.
- **Placeholders:** `{n}`, `{date}`, `{language}`, `{topic}` must stay intact and be placed where the grammar of each language needs them. Plural forms for "min read" may differ.
- **Language names:** shown in English for now (Luganda, Runyankole, Acholi). Consider showing each language's own name after native review, and confirm spellings with speakers.
- **Review before launch:** every translated string, especially Runyankole and Acholi, goes to a native speaker. Keep the "Translated by AI" label until reviewed text replaces machine output.
- **Dates:** show as "3 December 2026" in English. Format per language after review.

---

## 6. String keys for `content/ui/en.json`

```json
{
  "demo.notice": "Sample content, not official. Confirm at the office.",
  "skip": "Skip to content",
  "nav.guides": "Guides",
  "nav.covers": "What’s in each guide",
  "nav.ask": "Ask Crane",
  "nav.menu.open": "Open menu",
  "nav.menu.close": "Close menu",
  "lang.group": "Language",
  "lang.changed": "Language changed to {language}.",
  "hero.title": "Make one trip, not two.",
  "hero.intro": "See what to bring, what it costs and where to go before you leave home. Read it in English, Luganda, Runyankole or Acholi.",
  "hero.cta.guides": "Find your guide",
  "hero.cta.ask": "Ask Crane",
  "ticket.bar": "Visit checklist",
  "ticket.tag": "Sample",
  "ticket.title": "National ID",
  "ticket.legend": "Visit checklist: National ID",
  "ticket.footer": "Tick items off as you collect them.",
  "six.bring": "What to bring",
  "six.fees": "Fees",
  "six.where": "Where to go",
  "six.time": "How long it takes",
  "six.rejection": "Why applications get turned back",
  "six.source": "Source and last verified",
  "six.bring.desc": "The documents you need, so you only make one trip.",
  "six.fees.desc": "What it costs, before you leave home.",
  "six.where.desc": "The right office for your application.",
  "six.time.desc": "How much time to plan for.",
  "six.rejection.desc": "The common reasons people are sent back.",
  "six.source.desc": "Where each detail comes from and when it was last checked.",
  "status.confirm": "Confirm at the office",
  "status.unverified": "Not yet verified",
  "status.verified": "Verified {date}",
  "guides.heading": "What do you need to do?",
  "guide.readTime": "{n} min read",
  "covers.heading": "Every guide covers the same six things.",
  "covers.copy": "Each guide follows the same order, so you always know where to look.",
  "language.heading": "Read this in your language.",
  "language.copy": "AI translates each guide into Luganda, Runyankole and Acholi. Agency names such as NIRA and URSB, form names and numbers stay in English.",
  "ai.translated": "Translated by AI. Confirm details at the office.",
  "translation.failed": "Translation isn’t available right now. Showing the English version.",
  "translation.missing": "This guide isn’t translated yet. Showing the English version.",
  "footer.slogan": "Make one trip, not two.",
  "footer.disclaimer": "know_uganda is an independent open source project. It is not a government service and is not affiliated with any agency.",
  "footer.privacy": "Privacy",
  "privacy.title": "Privacy",
  "privacy.p1": "know_uganda does not ask for your name or any personal details, and does not use advertising cookies.",
  "privacy.p2": "If you use Crane, the question you send is processed by our servers and by the AI services we use to understand and translate it. Please do not type personal details such as ID numbers or phone numbers. Crane does not save your questions or its answers.",
  "privacy.p3": "We keep only counts, such as how many questions were asked, to keep the service running and to prevent misuse.",
  "crane.title": "Ask Crane.",
  "crane.name": "Crane",
  "crane.intro": "Crane answers questions about your visit using the guides on this site. Ask in English, Luganda, Runyankole or Acholi. Type your question or say it out loud.",
  "crane.point1": "Answers only from the guides.",
  "crane.point2": "Tells you which guide it used.",
  "crane.point3": "Says so when a detail isn’t verified.",
  "crane.ai": "Crane is an AI. Confirm details at the office.",
  "crane.ai.translated": "Crane is an AI and translates with AI. Confirm details at the office.",
  "crane.subtitle": "Answers from the guides",
  "crane.welcome": "Hello, I’m Crane. Ask me what to bring, what it costs or where to go. I only answer from the guides on this site.",
  "crane.try": "Try asking",
  "crane.chip1": "What should I bring for a National ID?",
  "crane.chip2": "Where do I go to register a business name?",
  "crane.chip3": "How long does a passport take?",
  "crane.chip4": "Why do applications get turned back?",
  "crane.input.placeholder": "Type your question",
  "crane.input.busy": "Crane is answering…",
  "crane.mic": "Speak your question",
  "crane.send": "Send question",
  "crane.thinking": "Checking the guides…",
  "crane.source": "From the guide",
  "crane.listen": "Listen in {language}",
  "crane.listening.title": "Listening…",
  "crane.listening.hint": "Speak in {language}. Tap “Done speaking” when you finish.",
  "crane.cancel": "Cancel",
  "crane.done": "Done speaking",
  "crane.answer.unverified": "I can’t tell you the {topic} yet, because it hasn’t been verified for this guide. Confirm at the office before you go. These questions will help when you get there:",
  "crane.answer.intro.bring": "From the guide “{guide}”, here is what to bring:",
  "crane.answer.intro.fees": "From the guide “{guide}”, here is what it costs:",
  "crane.answer.intro.where": "From the guide “{guide}”, here is where to go:",
  "crane.answer.intro.time": "From the guide “{guide}”, here is how long it takes:",
  "crane.answer.intro.rejection": "From the guide “{guide}”, here is why applications get turned back:",
  "crane.answer.whichGuide": "Which guide do you mean?",
  "crane.answer.clarify": "What would you like to know about “{guide}”?",
  "crane.answer.q1": "Is this the right office for my application?",
  "crane.answer.q2": "Do I need original documents, copies, or both?",
  "crane.answer.q3": "What should I bring if I have to come back?",
  "crane.answer.notcovered": "The guides don’t cover that yet. Confirm at the office, or read the guides on this site.",
  "crane.answer.offtopic": "I can only help with the guides on this site, such as the National ID, passport and business name. Try one of these questions:",
  "crane.error.title": "Crane isn’t available right now.",
  "crane.error.body": "Your question wasn’t sent. Try again in a moment, or read the guides. Confirm details at the office.",
  "crane.error.retry": "Try again",
  "crane.error.browse": "Browse guides",
  "crane.offline.title": "You’re offline.",
  "crane.offline.body": "Your question wasn’t sent. Connect to the internet and try again.",
  "crane.limit.title": "Too many questions for now.",
  "crane.limit.body": "Wait a minute, then try again.",
  "crane.long.title": "Your question is too long.",
  "crane.long.body": "Shorten it to 500 characters or fewer, then send it again.",
  "crane.mic.denied.title": "Crane can’t use your microphone.",
  "crane.mic.denied.body": "Allow microphone access in your browser settings, or type your question.",
  "crane.mic.denied.action": "Type instead",
  "crane.stt.failed.title": "Crane couldn’t hear that.",
  "crane.stt.failed.body": "Try again in a quieter place, or type your question.",
  "crane.tts.failed.title": "Crane can’t read this aloud right now.",
  "crane.tts.failed.body": "You can still read the answer.",
  "notfound.title": "We can’t find that page.",
  "notfound.body": "The link may be old or mistyped.",
  "notfound.action": "Go to the guides",
  "guide.prev": "Previous guide",
  "guide.next": "Next guide",
  "guide.all": "All guides",
  "guide.before": "Before you go",
  "guides.index.title": "Guides",
  "guides.index.intro.allUnverified": "Every guide covers the same six things. None are verified yet, so details show “Confirm at the office” until they are.",
  "guides.index.intro.someVerified": "Every guide covers the same six things. Details show “Confirm at the office” until a guide is verified.",
  "guide.unverified.title": "This guide isn’t verified yet.",
  "guide.unverified.body": "We haven’t checked these details against the official source, so we aren’t showing them. Confirm at the office before you go.",
  "guide.report.label": "Report a mistake",
  "guide.report.help": "Found something wrong? Tell us and we will check it against the official source.",
  "guide.unverified.ask": "Ask at the office",
  "guide.unverified.prep": "Prepare for any office visit",
  "guide.unverified.crane": "Ask Crane",
  "guide.report.label": "Report a mistake",
  "guide.report.help": "Found something wrong? Tell us and we will check it against the official source.",
  "crane.privacy": "Please don’t type personal details such as ID or phone numbers. Ask your question without them.",
  "crane.topic.bring": "document list",
  "crane.topic.fees": "fees",
  "crane.topic.where": "office",
  "crane.topic.time": "timeline",
  "crane.topic.rejection": "common reasons for being turned back",
  "guide.partial.title": "Some details aren’t verified yet.",
  "guide.partial.body": "Details marked “Confirm at the office” haven’t been checked against the official source. Confirm them at the office before you go.",
  "status.partial": "Partly verified",
  "guide.sources.heading": "Sources",
  "guide.sources.checked": "Last verified {date}",
  "guide.sources.none": "No verified sources yet."
}
```