# Foundry-speech

Proyecto de procesamiento y reconocimiento de voz desarrollado con Node.js, Microsoft Azure Cognitive Services (Speech SDK) y FFmpeg.

## Descripcion

El proyecto contiene un conjunto de herramientas para interactuar con los servicios de inteligencia artificial de voz de Azure:

1. **Sintesis de voz (Text-to-Speech)**: Convierte cadenas de texto en archivos de audio con formato WAV.
2. **Transcripcion de audio (Speech-to-Text)**: Lee y transcribe el contenido hablado de un archivo de audio WAV.
3. **Deteccion en tiempo real**: Captura el flujo de audio del microfono mediante FFmpeg y realiza transcripcion continua en vivo.
4. **Evaluacion de pronunciacion**: Compara la pronunciacion del usuario en ingles contra una palabra de referencia, calificando precision, fluidez, completitud y fonemas.

## Requisitos del sistema

- Node.js (version 18 o superior)
- FFmpeg instalado y agregado a las variables de entorno del sistema (PATH)
- Microfono compatible configurado en Windows (DirectShow)
- Clave y Endpoint de Azure Cognitive Services / Azure AI Foundry

## Estructura del proyecto

- `genera-wav.js`: Genera el archivo `salida.wav` a partir de un texto predeterminado utilizando voces neurales.
- `leer-wav.js`: Procesa un archivo de audio local (`salida.wav`) y muestra la transcripcion del texto en consola.
- `deteccion.js`: Captura audio en tiempo real desde el microfono utilizando FFmpeg y transcribe el habla de forma continua.
- `pronunciacion.js`: Flujo interactivo que evalua la pronunciacion en ingles de un listado de palabras con reporte de metricas.
- `.env.example`: Plantilla de variables de entorno requeridas para conectar los servicios.

## Configuracion

1. Instalar las dependencias del proyecto:
   ```bash
   npm install
   ```

2. Crear un archivo `.env` en la raiz del proyecto basado en `.env.example`:
   ```env
   SPEECH_KEY=tu_clave_de_azure
   SPEECH_ENDPOINT=https://tu-recurso.cognitiveservices.azure.com/
   SPEECH_VOICE=es-VE-PaolaNeural
   SPEECH_LANGUAGE=es-ES
   MIC_DEVICE="Varios micrófonos (Realtek(R) Audio)"
   PA_LANGUAGE=en-US
   ```

## Ejecucion

Para ejecutar cada modulo de forma directa:

```bash
# Generar audio a partir de texto
node genera-wav.js

# Transcribir archivo de audio
node leer-wav.js

# Reconocimiento de voz continuo en tiempo real
node deteccion.js

# Evaluacion de pronunciacion en ingles
node pronunciacion.js
```
