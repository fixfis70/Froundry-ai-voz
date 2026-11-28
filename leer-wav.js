import "dotenv/config"
import * as sdk from "microsoft-cognitiveservices-speech-sdk"
import fs from "node:fs"

//Objetos
const fragmentos = []
let finalizado = false

function finalizar(){
  if (finalizado){ return}

  finalizado = true
  //Terminar el proceso
  recognizer.stopContinuousRecognitionAsync(() => {
    console.log("Transcripcion completa")
    console.log(fragmentos.join("") || "No se reconocio la voz")
    recognizer.close()
  }, (err) => {
    console.error(err)
    recognizer.close()
  })
}

const {} = process.env
//Lectura de .env
const { SPEECH_ENDPOINT, SPEECH_KEY, SPEECH_LENGUAGE  } = process.env

if (!SPEECH_ENDPOINT || !SPEECH_KEY) {
  console.error("Faltan definir parametros de foundry AI")
  process.exit(1)
}

//NJombre del archivo fisico
const archivo = "salida.wav"

//  validamos la existencia del archivo
if (!fs.existsSync(archivo)){
  console.error("No encontramos el archivo: " ,archivo)
  process.exit(1)
}

//Configuracion 
const speechConfig = sdk.SpeechConfig.fromEndpoint(
  new URL(SPEECH_ENDPOINT), SPEECH_KEY
)

speechConfig.speechRecognitionLanguage =  SPEECH_LENGUAGE || "es-ES"

const audioConfig = sdk.AudioConfig.fromWavFileInput(fs.readFileSync(archivo))
const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig)

recognizer.recognized = (_sender, e) => {
  if (e.result.reason === sdk.ResultReason.RecognizedSpeech){
    console.log(e.result.text)
    fragmentos.push(e.result.text)
  }
}

recognizer.canceled = (_sender, e) => {
  if (e.result.reason === sdk.CancellationReason.Error){
    console.err("Error:", e.errorCode, e.errorDetails)
  }
  finalizar()
}

recognizer.startContinuousRecognitionAsync(() => {}, (err) => {
  console.error("Error en el reconocimiento: ", err)
  recognizer.close()
})



