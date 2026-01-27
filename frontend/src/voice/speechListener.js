/**
 * Starts speech recognition using the browser Speech API.
 * Resolves with recognized text.
 */
export function listenForSpeech() {
  return new Promise((resolve, reject) => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      reject(new Error("Speech recognition not supported"))
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = event => {
      const text = event.results[0][0].transcript
      resolve(text)
    }

    recognition.onerror = event => {
      reject(new Error(event.error))
    }

    recognition.start()
  })
}
