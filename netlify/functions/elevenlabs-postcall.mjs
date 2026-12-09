/**
 * elevenlabs-postcall.mjs
 * Netlify Serverless Function — Post-Call Webhook Proxy
 *
 * Receives post-call data from ElevenLabs (transcript, analysis, metadata)
 * and forwards it to GAS for processing. This avoids the GAS 302 redirect
 * issue on POST requests.
 *
 * GAS handles: transcript archival, Slack alerts, SMS confirmations,
 * IntakeQueue writes, and Google Drive storage.
 *
 * URL: https://shamrock-telegram.netlify.app/api/elevenlabs-postcall
 */

// GAS_WEB_APP_URL is the canonical env var — set it once in Netlify dashboard.
import { GAS_ENDPOINT } from './shared/ai-client.mjs';
const GAS_URL = GAS_ENDPOINT;

export default async (request, context) => {
    const headers = { 'Content-Type': 'application/json' };

    // CORS preflight
    if (request.method === 'OPTIONS') {
        return new Response(null, {
            status: 204,
            headers: {
                ...headers,
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            }
        });
    }

    try {
        // ── Parse the post-call payload from ElevenLabs ──────────────
        let payload = {};

        if (request.method === 'POST') {
            try {
                payload = await request.json();
            } catch (e) {
                console.error('❌ Post-call body parse failed:', e.message);
                return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
                    status: 400, headers
                });
            }
        }

        const callId = payload.call_id || (payload.data && payload.data.conversation_id) || 'unknown';
        const eventType = payload.type || 'unknown';
        const transcriptArr = payload.transcription || (payload.data && payload.data.transcript) || [];
        const messageCount = Array.isArray(transcriptArr) ? transcriptArr.length : 0;

        console.log(`🎙️ Post-call webhook | Type: ${eventType} | Call: ${callId} | Messages: ${messageCount}`);

        // ── 1. Forward full POST payload to Super CRM (no URL length limit, instant staff alerts) ──
        const crmBase = (process.env.SHANNON_LEADS_URL || 'https://leads.shamrockbailbonds.biz').replace(/\/$/, '');
        const crmKey = (process.env.ELEVENLABS_TOOL_SECRET || process.env.GAS_API_KEY || process.env.LEADS_INTERNAL_TOKEN || '').trim();
        const crmPromise = crmKey
            ? fetch(`${crmBase}/api/paperwork/shannon/post-call`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': crmKey,
                },
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(8000),
            }).then(res => {
                console.log(`✅ CRM post-call forwarded | Status: ${res.status}`);
            }).catch(err => {
                console.error(`⚠️ CRM post-call forward failed (non-fatal): ${err.message}`);
            })
            : Promise.resolve();

        // ── 2. Forward to GAS via POST (follows 302 cleanly without GET URL-length overflow) ──
        const gasPostUrl = `${GAS_URL}?source=elevenlabs_webhook`;
        const gasPromise = fetch(gasPostUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            redirect: 'follow',
            signal: AbortSignal.timeout(12000)
        }).then(res => {
            console.log(`✅ GAS forwarded | Status: ${res.status}`);
        }).catch(err => {
            console.error(`⚠️ GAS forward failed (non-fatal): ${err.message}`);
        });

        // Wait briefly for both without blowing ElevenLabs webhook timeout
        await Promise.race([
            Promise.allSettled([crmPromise, gasPromise]),
            new Promise(resolve => setTimeout(resolve, 9000))
        ]);

        // ── Return success to ElevenLabs ─────────────────────────────
        return new Response(JSON.stringify({
            status: 'received',
            call_id: callId,
            forwarded_to: crmKey ? 'crm+gas' : 'gas'
        }), { status: 200, headers });

    } catch (err) {
        console.error('Post-call webhook error:', err);
        return new Response(JSON.stringify({
            status: 'error',
            message: err.message
        }), { status: 500, headers });
    }
};
