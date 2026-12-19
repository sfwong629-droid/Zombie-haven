# Zombie Haven: dialogue check, 17 Dec 2026

> Owner, 17 Dec: "June dialogue doesn't make sense, its like she is talking to herself and the language is not normal." Then: "double check on all the dialogue again please. No illusion with the language. They must make sense."

Every line people say in the game was read: the Haven chat, the scenes, the opening, the radio, every faction's texts and visits, trips and strongholds (about 2,900 lines of text in `js/game.js` on `art-direction-b`). Most of it reads fine. These are the lines that didn't, and what they say now. Merged as build 3D.572 (owner: "Merge all"), not published.

## 1. June's first trade (the one in your picture)
The problem: she asked "What've you got?" and then answered an offer you never made.

| Before | After |
|---|---|
| Hi neighbors 👋 June, from Greenwater. We've got extra this week. What've you got? | Hi there 👋 I'm June, from Greenwater, the commune down by the river. We've got more water than we need this week. Want to trade? |
| Oh, keep those, hon. We don't eat them. Gran's rule. | It'd have to be fresh food, though. Not tins. We don't eat anything out of a tin. |
| (You: Why not?) I don't push it on folks any more 🤷‍♀️ | (You: Why not?) It's my gran's rule. Never eat anything that can't go bad. We used to tell people, but nobody listened, so I don't bring it up any more. |
| Threw in a jar of pickles. Put them on anything that's bleeding. | I put a jar of pickles in too. Put the juice on any bites or cuts. It helps, believe it or not. |
| Oh, you're out of food? No worries, hon. Another time 👋 | No fresh food to spare? That's alright. I'll come by another time 👋 |
| Oh no, you're short too? We get it. Next time ❤️ | You're short too? That's alright, we get it. Next time ❤️ |
| That's ok, hon. Another time 🌿 | That's alright. Maybe next time 🌿 |

## 2. Greenwater's other texts: "hon" in nearly every line
June called the player "hon" in almost every text. It read as odd, so it is gone everywhere.

| Before | After |
|---|---|
| (radio) "3 of yours are down, hon. We can have the truck there in…" | "3 of your people are down. We can have our truck there in…" |
| Truck's outside, hon. Horn off this time. We came for that favour. | Our truck's outside, horn off this time. We've come for that favour you owe us. |
| (after you raid them) That was ours, hon. We're coming to get it back. We won't be bringing vegetables. | You took what was ours. We're coming to get it back, and we won't be bringing vegetables. |
| June here 🌿 Left some food and water at your gate. Don't thank us, hon. Just eat it. | June here 🌿 We left some food and water at your gate. Don't thank us. Just eat it. |
| (ordinary visit) Oh, you're out of food? No worries, hon. Another time 👋 | You're out of food? No worries. Another time 👋 |
| (ordinary visit) That's ok, hon. Another time 🌿 | That's okay. Another time 🌿 |
| Don't argue, hon. The cart's already on the road | Don't argue. The cart's already on the road |

## 3. Denny's lines
| Before | After | Why |
|---|---|---|
| He's staying, hon. He said that's what he owed Greenwater. A jar's on its way. | Denny's staying with us. He says he owes Greenwater that much. I'm sending you a jar of pickles. | "He" with no name; "a jar" of what |
| Denny's been here a month, hon. Cooks for the whole street 🥒 | Denny's been with us a month now. He cooks for everyone 🥒 | "The whole street" doesn't fit a commune by the river |
| He says to tell the lady with the bandages thank you | He asked me to say thank you to the lady with the bandages | Clumsy |
| Denny: Mr Marsh. Denny. I've got nothing to give you but this. | Denny: It's Denny. Denny Marsh. I've got nothing to give you but this. | "Mr Marsh. Denny." read like two people |
| We'll miss him, hon. You feed him proper. | We'll miss him. Make sure you feed him well. | |

## 4. The pickles, kept in step with June's new line
| Before | After |
|---|---|
| Ben: June said put pickles on anything bleeding. I'm trying it. | Ben: June said pickle juice helps with bites. I'm trying it. |
| Lena: june says pickles. he ate a whole jar. she says he cried | Lena: june says it was the pickles. he ate a whole jar. she says he cried |
| Ben: Told you pickles on anything bleeding. | Ben: Told you. Pickles. |

## 5. The Haven chat and the opening
| Before | After | Why |
|---|---|---|
| Lena: we go by ourselves. you don't need to do anything | Lena: we'll handle them. you don't need to do anything | "go by ourselves" didn't say what they do |
| Lena: ben looks so happy it's weird | Lena: ben hasn't stopped smiling. it's weird | Read oddly |
| Ben: Two beds each, Lena. Share. | Ben: Two beds to a tent, Lena. You'll have to share. | Unclear what was shared |
| Ben: June texted! She's lovely. I'd marry her cart | Ben: June from Greenwater texted! She seems lovely | "Marry her cart" made no sense |
| Lena: hale texts like he talks. in capitals | Lena: hale signs his texts with his full title. who does that | Hale never writes in capitals, so it wasn't true |
| Marcus: Ten seconds. It was ten seconds. | Marcus: We stopped for ten seconds. That's all it was. | Unclear on its own, a day later |
| Ben (at the farm): Those are my uncle's. | Ben: Those are my uncle's boots. | On its own the line didn't say what "those" were |

## 6. Two faction lines
| Before | After |
|---|---|
| Helix: Everyone signs nothing. Legal loves that. | Nobody signs anything. Legal loves that. |
| Foundry: Don't open it with your face. | Mind your fingers when you open it. |

## Left as they are
- The radio, the Toll Kings, Quarantine Command, the Hollow and the trip stories all read as normal speech.
- Lena writes in lower case on purpose (approved 15 Dec), and the four keep their short, dry jokes ("it's a pile", "amy is pleased. mark the calendar").
- The joke lines on items and buildings are descriptions, not dialogue.

## Checks
June, Denny, the opening, the texts and the chat checks were updated to the new words and rerun.
