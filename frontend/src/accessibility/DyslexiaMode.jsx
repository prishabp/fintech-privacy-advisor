// Placeholder for frontend/src/accessibility/DyslexiaMode.jsx
export default function DyslexiaMode({ enabled }) {
  if (enabled) {
    document.body.classList.add("dyslexia")
  } else {
    document.body.classList.remove("dyslexia")
  }
  return null
}
