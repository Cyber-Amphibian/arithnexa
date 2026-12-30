// Short answers to "what is a fraction?" and similar questions, written by a person. A small
// AI model gets these wrong now and then, and a child can't tell. [test, easy words, adult words]
const IDEAS = [
  [/percent|%/, "Percent means out of 100. 20% is 20 out of every 100. 50% is the same as half.", "A percentage is a fraction with 100 as the denominator: 20% = 20/100 = 0.2."],
  [/numerator|top number/, "The top number of a fraction tells how many parts you have. In 3/4, you have 3 parts.", "The numerator is the top of a fraction. It counts the parts: in 3/4 it is 3."],
  [/denominator|bottom number/, "The bottom number of a fraction tells how many equal parts make one whole. In 3/4, four parts make one whole.", "The denominator is the bottom of a fraction. It gives the size of the parts: in 3/4 the whole is split into 4 equal parts."],
  [/fraction/, "A fraction is a part of a whole. Cut a cake into 4 equal pieces and eat 1. You ate 1/4 of the cake. The bottom number says how many equal pieces there are. The top number says how many you took.", "A fraction is a number written as one integer over another, such as 3/4. The denominator sets the size of the parts and the numerator counts them. It is also a division: 3/4 = 3 ÷ 4 = 0.75."],
  [/decimal/, "A decimal is a number with a point. The numbers after the point are parts smaller than 1. 0.5 is half. 0.1 is one part out of ten.", "A decimal writes parts of a whole as tenths, hundredths and so on: 0.75 = 7/10 + 5/100 = 3/4."],
  [/remainder/, "The remainder is what is left over after sharing. Share 7 sweets between 2 children. Each gets 3, and 1 is left over. The remainder is 1.", "The remainder is what is left when a division does not come out whole: 7 = 2 × 3 + 1, so 7 ÷ 2 is 3 remainder 1."],
  [/carry(ing)?\b/, "Each place can only hold one digit. When a place adds up to 10 or more, write the last digit and carry the 1 to the next place. In 7 + 5 = 12, write 2 and carry 1.", "Carrying moves ten units of one column to the next column as 1, because each column holds a single digit."],
  [/borrow(ing)?\b/, "We borrow when the top digit is too small. Take 1 from the next place on the left. That gives you 10 more to work with.", "Borrowing exchanges 1 from the next column for 10 in this one, so the subtraction in that column is possible."],
  [/multipl(y|ication|ying)|\btimes\b/, "Multiplying is adding the same number again and again. 3 × 4 means 3 groups of 4. That is 4 + 4 + 4 = 12.", "Multiplication is repeated addition for whole numbers, and scaling in general: 3 × 4 = 12."],
  [/divi(de|sion|ding)|\bsharing\b/, "Dividing is sharing into equal groups. 12 ÷ 3 means share 12 into 3 equal groups. Each group gets 4.", "Division undoes multiplication: 12 ÷ 3 = 4 because 3 × 4 = 12."],
  [/quadratic/, "That is for older learners. A grown-up can press Pro to see it.", "A quadratic equation has a squared letter and no higher power: ax² + bx + c = 0, with a not 0. It has two solutions, one repeated solution, or two complex ones."],
  [/differentiat|derivative/, "That is for older learners. A grown-up can press Pro to see it.", "The derivative of a function is its rate of change, or the slope of its graph at a point. For powers: multiply by the power, then lower the power by 1."],
  [/integra(l|tion|te)/, "That is for older learners. A grown-up can press Pro to see it.", "Integration undoes differentiation. Between two limits, it gives the signed area under the graph."],
  [/matri(x|ces)/, "That is for older learners. A grown-up can press Pro to see it.", "A matrix is a grid of numbers in rows and columns. It can hold a set of linear equations, or describe turns and stretches of space."],
  [/log(arithm)?s?\b/, "That is for older learners. A grown-up can press Pro to see it.", "A log answers this question: which power of the base gives this number? log₂(8) = 3 because 2³ = 8."],
  [/complex number|imaginary/, "That is for older learners. A grown-up can press Pro to see it.", "A complex number has the form a + bi, where i² = -1. a is the real part and b is the imaginary part."],
];
const ASKS = /\b(what('?s| is| are| does| do)|explain|tell me about|meaning of|mean)\b/i;

// The answer, or "" when the message asks something else.
export function explainIdea(text, level) {
  const t = String(text ?? "").toLowerCase();
  if (!ASKS.test(t) || /\d/.test(t) || t.length > 90) return "";
  const found = IDEAS.filter(([test]) => test.test(t));
  // Two ideas in one question, such as "is a fraction a decimal?", need more than this.
  if (found.length !== 1) return "";
  return found[0][level === "beginner" ? 1 : 2];
}
