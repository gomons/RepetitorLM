// Model output is untrusted. Both pages use the same Markdown policy.
function safeMarkdown(text, inline = false) {
  return DOMPurify.sanitize(inline ? marked.parseInline(text || "") : marked.parse(text || ""), {
    FORBID_TAGS: ["img", "style", "iframe"],
    FORBID_ATTR: ["style"],
  });
}
