// model-label.js: a short name for a model, for labels only.
// Added by Arithnexa. A model on the visitor's own computer often reports its whole file
// path, which can hold the visitor's name.
export function modelLabel(model) {
  const file = String(model ?? "").split(/[\\/]/).pop();
  if (!/\.gguf$/i.test(file)) return /^(?:[a-z]:)?[\\/]/i.test(String(model ?? "")) ? file : String(model ?? "");
  const name = file.replace(/\.gguf$/i, "").replace(/[-_.](?:i?q\d\w*|f16|f32|bf16)$/i, "");
  const nedra = name.match(/^nedra-mini-(\d+(?:\.\d+)?b)/i);
  return nedra ? `Nedra Mini ${nedra[1].toUpperCase()}` : name;
}
