import "dotenv/config"
import * as sdk from "microsoft-cognitiveservices-speech-sdk"
import readline from "node:readline/promises"
import { spawn } from "node:child_process"

const { SPEECH_ENDPOINT, SPEECH_KEY, SPEECH_LANGUAGE, MIC_DEVICE, PA_LANGUAGE } = process.env

if (!SPEECH_ENDPOINT || !SPEECH_KEY) {
  console.error("Es necesario el endpoint y la clave, verifique")
  process.exit(1)
}

if (!MIC_DEVICE){
  console.error("Debe definir el input para el captador de ondas (microfono)")
  process.exit(1)
}

const FRUTAS = [
  "apple",
  "banana",
  "strawberry",
  "pineapple",
  "watermelon",
  "cherry",
  "orange",
  "grape"
]

const speechConfig = sdk.SpeechConfig.fromEndpoint(
  new URL(SPEECH_ENDPOINT), SPEECH_KEY
)

//Para esta ocasion se procesa en Ingles
speechConfig.speechRecognitionLanguage = PA_LANGUAGE || "en-US"

function evaluarPalabra(palabra){
  return new Promise((resolve, reject) => {
    
    const pushStream = sdk.AudioInputStream.createPushStream(
      sdk.AudioStreamFormat.getWaveFormatPCM(16000, 16, 1)
    )
    const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream)
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig)

    //Texto de referencia = la palabra que deberia pronunciar
    //El ultimo parametro del constructor detecta omisiones, inserciones y errores
    const pronConfig = new sdk.PronunciationAssessmentConfig(
      palabra,
      sdk.PronunciationAssessmentGradingSystem.HundredMark,
      sdk.PronunciationAssessmentGranularity.Phoneme,
      true
    )
    //El modelo trabajara en base a la pronunciacion(leer , ni generar)
    pronConfig.applyTo(recognizer)

    //Deteccion del microfono
    const ffmpeg = spawn(
      "ffmpeg", 
      [
        "-loglevel", "error",
        "-f", "dshow",
        "-i", `audio=${MIC_DEVICE}`,
        "-ar", "16000",
        "-ac", "1",
        "-f", "s16le",
        "pipe:1"
      ], 
      { stdio: ["ignore", "pipe", "pipe"] }
    )

    let terminado = false

    //Funcion para finalizar
    const cerrar = () => {
      if(terminado) return
      terminado = true
      try { ffmpeg.kill() } catch {}
      try { pushStream.close() } catch {}
      try { recognizer.close() } catch {}
    }

    //Eventos de FFmpeg
    ffmpeg.on("error", (error) => {
      cerrar()
      reject(
        error.code === 'ENOENT' 
        ? new Error('No se encontro FFmpeg')
        : error
      )
    })

    ffmpeg.stderr.on("data", (error) => { 
      console.error(`FFmpeg error: ${error.toString()}`)
    })

    // Avisar una sola vez cuando empiece a llegar el audio
    ffmpeg.stdout.once("data", () => {
      console.log(" Habla ahora...")
    })

    // Transmitir continuamente todo el audio recibido
    ffmpeg.stdout.on("data", (data) => {
      if (!terminado){
      pushStream.write(data)
  }})

    //El algoritmo termina solo cuando detecta que dejaste de hablar
    recognizer.recognizeOnceAsync(
      (result) => {
        let salida

        if (result.reason === sdk.ResultReason.RecognizedSpeech){
          //Obtenemos los detalles de la palabra pronunciada
          const pa = sdk.PronunciationAssessmentResult.fromResult(result)
          const palabraDetalle = pa.detailResult?.Words?.[0]

          //Objeto que contiene toda la metadata
          salida = {
            ok: true,
            reconocido: result.text,
            pronunciacion: pa.pronunciationScore,
            precision: pa.accuracyScore,
            fluidez: pa.fluencyScore,
            completitud: pa.completenessScore,
            tipoError: palabraDetalle?.PronunciationAssessment?.ErrorType ?? "None",
            fonemas: (palabraDetalle?.Phonemes ?? []).map((p) => ({
              fonemas: p.Phoneme, 
              puntaje: p.PronunciationAssessment?.accuracyScore
            }))
          } //Fin objeto salida

        } // fin de validacion sdk.ResultReason.RecognizedSpeech
        else if (result.reason === sdk.ResultReason.NoMatch){
          salida = { ok: false, motivo: "No se detecto la voz" }
        }
        else {
          const detalle = sdk.CancellationDetails.fromResult(result)
          salida = { ok: false, motivo: detalle.errorDetails || "Reconocimiento cancelado" }
        }

        cerrar()
        resolve(salida)
      },//Fin (result)
      (error) => {
        cerrar()
        reject(new Error(String(error)))
      }
    ) //RecognizeOnceASYNC

  }) //PROMESA
} //FUNCION

//Excelente, aceptable, necesita practicar
function nivel(puntaje){
  if(puntaje >= 80) return "Excelente"
  if(puntaje >= 60) return "Aceptable"
  return "Necesita practica"
}

//r representa el objeto salida construido en la funcion "evaluarPalabra"
function mostrarResultado(palabra, r){
  if(!r.ok){
    console.log(`Resultado: ${r.motivo}`)
    return
  }

  //El objeto salida confirma a traves de ok
  console.log(`Reconocido: ${r.reconocido}`)
  console.log(`Pronunciacion: ${r.pronunciacion}`)
  console.log(`Precision: ${r.precision}`)
  console.log(`Fluidez: ${r.fluidez}`)
  console.log(`Completitud: ${r.completitud}`)
  
  //Solo en algunos casos hay errores
  if (r.tipoError && r.tipoError !== 'None') { 
    console.log(`Tipo de error: ${r.tipoError}`)
  }

  //Fonemas es una rreglo
  if(r.fonemas.length > 0){

  }
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const resultados = []

  console.log(`Evaluacion de pronunciacion Ingles`)
  console.log(`Total de palabras: ${FRUTAS.length}`)

  //Mostrar una fruta a la vez y ejecutamos todo el algoritmo
  for (const palabra of FRUTAS){
    console.log(`\nPalabra: ${palabra}`)
    const respuesta = (
      await rl.question("[Enter] para grabar, [s] para saltar, [q] para salir: ")
    )
    .trim()
    .toLowerCase()

    if(respuesta === "q") break
    if (respuesta === "s") continue

    //Evaluacion..
    try{
      const r = await evaluarPalabra(palabra) //retorna objeto salida
      mostrarResultado(palabra, r)
      if (r.ok) resultados.push({ palabra, ...r })
    }catch(e){
      console.error("Error en evaluacion:", e)
    }
  }

  // Resumen final al salir del bucle
  if (resultados.length > 0){
    console.log("\n*** RESUMEN ***")
    console.table(
      resultados.map((r) => ({
        palabra: r.palabra,
        pronunciacion: r.pronunciacion,
        precision: r.precision,
        nivel: nivel(r.pronunciacion)
      }))
    )
  }

  rl.close()
  process.exit(0)
}

main()
