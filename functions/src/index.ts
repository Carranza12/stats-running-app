/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import {setGlobalOptions} from "firebase-functions";
import {onRequest} from "firebase-functions/https";
import * as logger from "firebase-functions/logger";

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

// Create and deploy your first functions
// https://firebase.google.com/docs/functions/get-started

export const stravaWebhook = onRequest((request, response) => {
  if (request.method === 'GET') {
    // Validación del callback: Strava envía un GET con hub.challenge
    const hubChallenge = request.query['hub.challenge'];
    const hubMode = request.query['hub.mode'];
    const hubVerifyToken = request.query['hub.verify_token'];

    // Verifica el verify_token (debe coincidir con el que enviaste al crear la suscripción)
    if (hubMode === 'subscribe' && hubVerifyToken === 'MI_TOKEN_SECRETO') {
      logger.info('Validando callback de Strava', { hubChallenge, hubMode, hubVerifyToken });
      response.status(200).json({ 'hub.challenge': hubChallenge });
    } else {
      logger.warn('Validación fallida', { hubMode, hubVerifyToken });
      response.status(403).send('Forbidden');
    }
  } else if (request.method === 'POST') {
    // Manejo de eventos: Strava envía POST con datos del evento
    const eventData = request.body;
    logger.info('Evento recibido de Strava', { eventData });

    // Aquí puedes procesar el evento, ej. si es una nueva actividad
    if (eventData.object_type === 'activity' && eventData.aspect_type === 'create') {
      logger.info('Nueva actividad detectada', { activityId: eventData.object_id, ownerId: eventData.owner_id });
      // Agrega lógica aquí: guardar en DB, enviar notificación, etc.
    }

    // Responde con 200 para confirmar recepción
    response.status(200).send('EVENT_RECEIVED');
  } else {
    response.status(405).send('Method Not Allowed');
  }
});