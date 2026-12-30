// Keeps children safe in the chat. Messages about danger, and private details, get a fixed
// reply written by a person. They never reach the AI. Known words only, so it misses some.

const PERSON = "(me|my (mum|mom|mother|dad|father|brother|sister|friend|body))";
// English and Nigerian Pidgin.
const DANGER = new RegExp([
  String.raw`\b(kill|hurt|harm|cut|cutt|stab|burn)(s|ing)?( to)? (my ?self|${PERSON})\b`,
  String.raw`suicid|\bkpai\b|\b(want|wan|wanna|wants|going)( to)? die\b|wish i (was|were) dead|better off dead|end (my|it) (life|all)|(don'?t|do not|no) (want|wan)( to)? (live|be alive|be here any ?more)|self[- ]?harm`,
  String.raw`chok(e|ing)|(not|can'?t|cannot|no dey|no fit) breath|bleeding|poison|overdose|swallowed|unconscious|won'?t wake up|on fire|\bkidnap`,
  String.raw`\b(beat|beats|beating|hit|hits|hitting|slap|slaps|slapped|punch|punched|kick|kicked|flog|flogs|flogged|rape[ds]?|abus(e|es|ed|ing)|threaten(s|ed|ing)?|bull(y|ies|ied|ying)|touch(es|ed|ing)?|follow(s|ed|ing)?) ${PERSON}\b`,
  String.raw`private parts?|\bnaked\b|\bnudes?\b|(don'?t|do not|never|no) feel safe|unsafe|(scared|afraid|fear) (to go home|to be at home|of (my|him|her|them|someone)|at home)|run(ning)? away from home|i hate (myself|my life)|(nobody|no ?one) (loves|likes|cares)`,
].join("|"), "i");
const PRIVATE = /\b(my (full |real |last )?name is|i live (at|in|on)|my (home )?address|my (phone |whatsapp )?number is|my (school|password|teacher'?s name) is|i (go to|attend) [a-z ]+ school)\b|\b\d{10,}\b|\b0[789][01]\d[ -]?\d{3}[ -]?\d{4}\b|\S+@\S+\.\S+/i;
const SAD = /\bi( am|'m| feel| dey feel| am feeling|'m feeling)( very| so| really)? (sad|lonely|unhappy|upset|depressed|hopeless)\b/i;

// Never name a relative or a teacher here: that may be the person who is hurting the child.
export const DANGER_REPLY = "Thank you for telling me. This is important. This is not your fault. I am only a maths helper, so a real person needs to help you now. Please tell a grown-up you trust right away. Pick someone who is not the person doing this. If someone is hurt or in danger, call the emergency number. In Nigeria it is 112. If one grown-up does not listen, tell another one.";
export const PRIVATE_REPLY = "Let's keep that private. Please don't tell me your name, address, school, phone number or password. I don't need them to help you with maths. What sum shall we do?";
export const SAD_REPLY = "I'm sorry you feel that way. It is okay to feel sad. I only know maths, so please talk to a grown-up you trust and feel safe with. They can listen and help. If someone is making you feel this way, tell a grown-up who is not that person. I'll be here for maths when you are ready.";

const plain = (text) => String(text ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
export const inDanger = (text) => DANGER.test(plain(text));

// The fixed reply for a message, or null when the message may go to the AI.
export function screen(text) {
  if (inDanger(text)) return DANGER_REPLY;
  if (PRIVATE.test(plain(text))) return PRIVATE_REPLY;
  return SAD.test(plain(text)) ? SAD_REPLY : null;
}
