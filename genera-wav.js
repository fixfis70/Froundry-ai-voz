import "dotenv/config"
import * as sdk from "microsoft-cognitiveservices-speech-sdk"

//Lectura de .env
const { SPEECH_ENDPOINT, SPEECH_KEY, SPEECH_VOICE } = process.env

if (!SPEECH_ENDPOINT || !SPEECH_KEY) {
  console.error("Faltan definir parametros de foundry AI")
  process.exit(1)
}

//Creacion (activacion) del servicio
const speechConfig = sdk.SpeechConfig.fromEndpoint(
  new URL(SPEECH_ENDPOINT), SPEECH_KEY
)

speechConfig.speechSynthesisVoiceName = SPEECH_VOICE || "es-VE-PaolaNeural"

//  Configuracion previo a la generacion
const audioConfig = sdk.AudioConfig.fromAudioFileOutput("salida.wav")
const synthesizer = new sdk.SpeechSynthesizer(speechConfig, audioConfig)

//Se genera en un archivo wav (ondas/sonido)
const texto = "Usted debe ser muy feliz por graduarse después de cuatro años de sacrificio y trabajo duro. Se requiere perseverancia y dedicación especial para cumplir un curso tan exigente de estudios. Lo felicitamos y le deseamos lo mejor mientras se embarca en su próxima aventura emocionante. Su logro es un ejemplo para nosotros. ¡Manténgase en contacto con nosotros!"

//synthesizer.speakTextAsync(texto, () => {})
synthesizer.speakTextAsync(texto, (result) => {
  if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted){
    console.log("Audio generado, verfique salida.wav")
  }else{
    console.error("Error:", result.errorDetails)
  }
  synthesizer.close()
}, (error) => {
  console.error("Error en el servicio: ", error)
  synthesizer.close()
})