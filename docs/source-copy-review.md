# English source-copy review

Proposals only. Do not apply these changes to `content/ui/en.json` until they
are approved and copied into `ux_copy.md`. The alternatives keep the current
plain, direct voice and retain every template placeholder.

## Short labels and context-dependent phrases

| Key | Current copy | Why it may translate poorly | Proposed clearer copy |
| --- | --- | --- | --- |
| `skip` | Skip to content | “Skip” can sound like an instruction to jump rather than a navigation action. | Go to page content |
| `nav.guides` / `guides.index.title` | Guides | A one-word label does not say what the guides help with. | Guides for office visits |
| `nav.ask` / `hero.cta.ask` / `guide.unverified.crane` | Ask Crane | The verb is clear, but Crane is a product name that should stay unchanged. | Keep as written. |
| `nav.menu.open` | Open menu | Short control label with no named object. | Show menu |
| `nav.menu.close` | Close menu | Short control label with no named object. | Hide menu |
| `hero.cta.guides` | Find your guide | “Your guide” may sound like a person assigned to the reader. | Choose a guide |
| `demo.notice` | Sample content, not official. Confirm at the office. | “Official” does not say whether this means government-approved information. | This is sample content, not official guidance. Confirm details at the office. |
| `nav.covers` | What’s in each guide | The contraction and question fragment may translate as a question about a physical object. | What each guide covers |
| `lang.group` | Language | A short label without an action or context. | Page language |
| `ticket.bar` | Visit checklist | Could mean a list of places to visit rather than things to prepare. | Checklist for your visit |
| `ticket.tag` | Sample | The label alone does not say what is a sample. | Example |
| `ticket.title` | National ID | This official document name must remain recognizable. | Keep as written. |
| `ticket.footer` | Tick items off as you collect them. | “Tick off” is an idiom and “them” depends on the checklist context. | Mark each item as you collect it. |
| `six.bring` | What to bring | A fragment; it may be read as a question. | What you need to bring |
| `six.fees` | Fees | Short category label; it is also part of the site glossary. | Keep as written. |
| `six.where` | Where to go | A fragment without a subject. | Which office to visit |
| `six.rejection` | Why applications get turned back | “Turned back” is figurative and can sound like a physical direction. | Why an office may send you back |
| `six.source` | Source and last verified | “Source” and “verified” are abstract without the details that follow. | Source and date last checked |
| `status.confirm` | Confirm at the office | The action is clear, but what to confirm depends on the section. | Keep as written; the nearby section label supplies the context. |
| `status.unverified` | Not yet verified | “Verified” may be unfamiliar or abstract. | Not checked against the official source yet |
| `status.verified` | Verified {date} | The relationship between the status and date is implicit. | Verified on {date} |
| `status.partial` | Partly verified | The object being checked is not named. | Some details verified |
| `guide.readTime` | {n} min read | “Read” can describe an instruction or an action. | Read in {n} minutes. |
| `crane.try` | Try asking | It relies on the visible question chips for context. | Example questions |
| `crane.title` | Ask Crane. | “Ask” is a button action used as a page heading. | Ask Crane. (Keep the product name.) |
| `crane.name` | Crane | Product name. | Keep as written. |
| `crane.input.placeholder` | Type your question | The interface context is needed to tell this is an input prompt. | Write your question |
| `crane.input.busy` | Crane is answering… | “Answering” can be mistaken for spoken audio rather than work in progress. | Crane is preparing an answer… |
| `crane.mic` | Speak your question | A short instruction whose microphone context may not be visible to a screen reader. | Ask by speaking |
| `crane.send` | Send question | The object of “send” is implied. | Send your question |
| `crane.thinking` | Checking the guides… | “Checking” does not say what Crane is doing with the guides. | Looking for an answer in the guides… |
| `crane.source` | From the guide | It does not say whether this is a source or a summary. | Guide used |
| `crane.listening.title` | Listening… | It does not say who is listening or what is being recorded. | Listening for your question… |
| `crane.done` | Done speaking | A fragment that may be read as a statement rather than a button action. | Finish speaking |
| `crane.cancel` | Cancel | The action is unclear without the recording state. | Stop recording |
| `crane.error.retry` | Try again | A short action with no named task. | Send your question again |
| `crane.error.browse` | Browse guides | “Browse” is an idiom and the object is broad. | Open the guides |
| `crane.mic.denied.action` | Type instead | The alternative to speaking is implied. | Type your question instead |
| `guide.prev` | Previous guide | The navigation action is implied. | Go to the previous guide |
| `guide.next` | Next guide | The navigation action is implied. | Go to the next guide |
| `guide.before` | Before you go | “Go” has no named destination. | Before your visit |
| `guide.all` | All guides | May mean every guide is shown, rather than a link to the guide list. | Guide list |
| `guide.sources.heading` | Sources | The label does not say these are sources for the guide details. | Sources for this guide |
| `crane.offline.title` | You’re offline. | “Offline” is technical shorthand. | No internet connection. |

## Idioms, figurative language, and compressed instructions

| Key | Current copy | Why it may translate poorly | Proposed clearer copy |
| --- | --- | --- | --- |
| `hero.title` / `footer.slogan` | Make one trip, not two. | A short slogan whose meaning depends on the cost of being sent back. | Prepare for your visit. Avoid a second trip. |
| `six.bring.desc` | The documents you need, so you only make one trip. | “Make one trip” is figurative and repeats the slogan. | Bring the required documents to avoid another visit. |
| `six.where.desc` | The right office for your application. | “Right” is idiomatic and can mean correct, just, or opposite. | The office that handles your application. |
| `six.rejection.desc` | The common reasons people are sent back. | “Sent back” does not explain what happens at the office. | Common reasons an office may ask you to return. |
| `crane.intro` | Type your question or say it out loud. | “Say it out loud” is conversational and can translate literally. | Type your question or speak it. |
| `crane.listening.hint` | Speak in {language}. Tap “Done speaking” when you finish. | “Tap” and “Done speaking” are interface idioms. | Speak in {language}. Select “Finish speaking” when you are done. |
| `crane.answer.unverified` | I can’t tell you the {topic} yet, because it hasn’t been verified for this guide. Confirm at the office before you go. These questions will help when you get there: | “Tell you the topic” and “get there” rely on context; the sentence is also long. | The {topic} has not been checked against the official source for this guide. Confirm it at the office before you go. Ask these questions when you arrive: |
| `crane.stt.failed.title` | Crane couldn’t hear that. | “Hear” suggests an audio problem even when recognition may have failed. | Crane couldn’t understand your question. |
| `crane.error.body` | Try again in a moment, or read the guides. | “In a moment” is vague, and “guides” does not identify what to do next. | Wait a moment and try again, or open a guide. |

## Strings with placeholders

Keep the placeholder exactly as written in any approved replacement.

| Key | Current copy | Why it may translate poorly | Proposed clearer copy |
| --- | --- | --- | --- |
| `lang.changed` | Language changed to {language}. | The relationship between the language and the page is implicit. | Page language: {language}. |
| `status.verified` | Verified {date} | The date may need a preposition in the target language. | Verified on {date} |
| `guide.readTime` | {n} min read | The abbreviated unit and noun fragment may translate awkwardly. | Read in {n} minutes. |
| `crane.listen` | Listen in {language} | It is unclear whether this changes the page or reads an answer aloud. | Listen to the answer in {language} |
| `crane.listening.hint` | Speak in {language}. Tap “Done speaking” when you finish. | The control label is an idiom; word order may differ by language. | Speak in {language}. Select “Finish speaking” when you are done. |
| `crane.answer.unverified` | I can’t tell you the {topic} yet, because it hasn’t been verified for this guide. Confirm at the office before you go. These questions will help when you get there: | The `{topic}` placeholder must fit the sentence grammar, and “get there” is contextual. | The {topic} has not been checked against the official source for this guide. Confirm it at the office before you go. Ask these questions when you arrive: |
| `guide.sources.checked` | Last verified {date} | The date relationship is compressed. | Last verified on {date} |
