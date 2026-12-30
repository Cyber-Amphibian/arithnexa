# Arithnexa

**Don't just mark it wrong. Find out why.** Live at https://arithnexa.nefoxion.tech

A free, open-source maths homework checker for children, parents, teachers and adults who are learning again. Type sums with answers. It checks them, says what probably went wrong with the child's own numbers, shows how to do the sum one small step at a time, and makes practice for that mistake. At Beginner level the words are written for a young child to read alone.

It is an [open agentic website](https://github.com/cognizant-ai-labs/agentic-web): its agents run in the visitor's browser, other sites' agents can call it, and it works with no internet.

## What is different

- **Code does the maths, not the AI.** Each of 25 common mistakes, such as "forgot to carry" or "added the bottom numbers too", is written as a rule that gives the wrong answer a child would get. When the child's answer matches a rule, that is the likely reason. The agent only explains the result.
- **Practice that catches the mistake.** Every sum on a mistake's sheet is one where that mistake gives a wrong answer.
- **Three levels.** Beginner uses very easy words, Medium uses school words and Pro is for adults. The marking is the same at every level.
- **Advanced maths at Pro.** Code solves and checks linear and quadratic equations, two equations with two letters, powers and roots, logs, order of operations, differentiation, integration, matrices up to 3 by 3, and complex numbers. Each comes with the working, 44 likely slips and practice. Anything else gets "I can't check this one", never a guess.
- **Offline.** After the first visit the page opens with no internet. If a model runs on the same computer, such as Nedra Mini, the agent works offline too, and the visitor's messages stay on that computer.
- **Shared with every agent site.** `check_homework` and `make_practice_sheet` are open to any site, with no account.
- **Safer for children.** Messages about danger, sadness or private details get a fixed reply and never reach the AI. If the AI changes the words the page's code checked, the child sees the code's words instead. The page marks a sum as soon as it is sent, and the AI can't ask about numbers the visitor did not write. The setup for the AI is marked for grown-ups.
- **No names.** The record of mistakes stays in the browser, and only the visitor can erase it.

## The agents

| Agent | Job | Tools |
| --- | --- | --- |
| `arithnexa_tutor` | Talks to the visitor | `check_homework`, `make_practice_sheet`, `arithnexa_record_keeper` |
| `arithnexa_record_keeper` | Looks after the record of mistakes. Erasing asks the visitor first | `get_mistake_record`, `erase_mistake_record` |

The network is `arithnexa.hocon`, published as `arithnexa.network.json`. To call it from another agent site, add `https://arithnexa.nefoxion.tech/arithnexa` to an agent's `tools`.

## Run it

Any web server works. With Python:

```
python3 -m http.server 8080
```

Open http://localhost:8080. The checker and practice sheets need no AI. For the assistant, either:

- press **Use Nedra on this computer** with Nedra Mini open, or with [llama.cpp](https://github.com/ggml-org/llama.cpp): `llama-server -m model.gguf --port 8081 --jinja`; or
- add a key from an AI provider in **AI model settings**.

## Test it

Node 22 or newer: `node --test "tests/*.test.mjs"`

After changing the agents or any file the page uses, run `SKILL_DIR=/path/to/agentic-web/skills/agentify-website ./build.sh`.

## Limits

- The safety check looks for known English and Pidgin words. It misses some messages and alerts nobody, so an adult should be nearby when a child uses the chat.
- A named mistake is a likely reason, not a certain one. Two mistakes can give the same answer.
- It handles adding, taking away, multiplying, dividing, fractions, percentages and decimals. Pro adds the topics listed above, one step or question at a time. It does not read photos or solve word problems, and Pro does not cover all of further or engineering maths, such as differential equations, vectors, statistics or products of functions.
- With an online AI provider, messages and sums go to the provider the visitor picks.
- It has not been tested with children in a classroom yet.

## Licence

Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Built by Nefoxion Technologies Limited, Lagos, Nigeria.
