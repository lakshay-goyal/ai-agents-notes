// Code samples shown in the chapter. APIs checked against livekit-agents 1.9 and openai-python 3.6x (Dec 2026).

export const livekitAgent = `"""receptionist.py - a voice receptionist on LiveKit Agents:
Deepgram Flux (STT) -> Claude (LLM) -> Cartesia (TTS).
Works for web/app users (WebRTC) and phone calls (via LiveKit SIP).

pip install "livekit-agents[anthropic,deepgram,cartesia,silero]~=1.9"
python -m livekit.agents download-files          # VAD + turn-detector weights, once
python -m livekit.agents start receptionist.py --dev
"""
from datetime import date

from livekit.agents import (Agent, AgentServer, AgentSession, JobContext, RunContext,
                            function_tool, inference)
from livekit.plugins import anthropic, cartesia, deepgram, silero

from clinic import book_appointment, find_slots  # your business logic (async)

INSTRUCTIONS = """You are Maya, the phone receptionist for Bright Smile Dental. Today is {today}.
Everything you write is spoken aloud by a text-to-speech voice, so:
- Answer in one or two short sentences. Ask one question at a time.
- No markdown, lists, emojis or URLs. Say numbers the way people say them: "two thirty pm".
- Read back names, dates and phone numbers to confirm them before booking anything.
- Before you look something up, say a few words first, like "Let me check."
- If the caller is upset, asks for a person, or asks for medical advice, offer to transfer them.
- If asked, say plainly that you are an AI assistant."""


class Receptionist(Agent):
    def __init__(self) -> None:
        super().__init__(instructions=INSTRUCTIONS.format(today=date.today().isoformat()))

    async def on_enter(self) -> None:
        # On a call the agent speaks first. say() skips the LLM: fixed words, no wait.
        self.session.say("Hi, thanks for calling Bright Smile Dental. I'm Maya, an AI assistant. "
                         "How can I help?")

    @function_tool
    async def check_availability(self, ctx: RunContext, day: str) -> str:
        """Find free appointment slots on a day.

        Args:
            day: The requested day as YYYY-MM-DD.
        """
        # The calendar API can take seconds. update() hands control back to the LLM,
        # so it keeps talking ("Let me look at Tuesday...") while this keeps running.
        await ctx.update(f"Checking the calendar for {day}.")
        slots = await find_slots(day)
        return ", ".join(slots) if slots else "No free slots that day."

    @function_tool
    async def book(self, ctx: RunContext, name: str, phone: str, day: str, time: str) -> str:
        """Book an appointment. Only call this after the caller confirmed every detail out loud.

        Args:
            name: The patient's full name.
            phone: Callback number, digits only.
            day: YYYY-MM-DD.
            time: 24-hour HH:MM.
        """
        ref = await book_appointment(name=name, phone=phone, day=day, time=time)
        return f"Booked. Confirmation code {ref}."


server = AgentServer()


@server.rtc_session(agent_name="receptionist")
async def entrypoint(ctx: JobContext) -> None:
    session = AgentSession(
        vad=silero.VAD.load(),                         # speech vs silence, every frame
        stt=deepgram.STTv2(model="flux-general-en"),   # streaming STT built for agents
        llm=anthropic.LLM(model="claude-haiku-5-5", caching="ephemeral"),
        tts=cartesia.TTS(model="sonic-3"),             # low time-to-first-audio
        turn_handling={
            # semantic end-of-turn model on top of the VAD
            "turn_detection": inference.TurnDetector(),
            # seconds of silence before answering: floor and ceiling
            "endpointing": {"min_delay": 0.4, "max_delay": 3.0},
            # adaptive = ignore "mm-hmm" backchannels; resume after false alarms
            "interruption": {"mode": "adaptive", "min_duration": 0.5},
            # start drafting the reply before the turn is confirmed
            "preemptive_generation": {"enabled": True},
        },
    )
    await session.start(agent=Receptionist(), room=ctx.room)
`

export const realtimePhone = `"""phone_agent.py - a phone agent, speech-to-speech:
Twilio Media Streams <-> OpenAI Realtime API.
pip install "openai>=3.60" fastapi "uvicorn[standard]"
uvicorn phone_agent:app --port 8000
# then point your Twilio number's voice webhook at https://<host>/incoming-call
"""
import asyncio
import json

from fastapi import FastAPI, Request, WebSocket
from fastapi.responses import Response
from openai import AsyncOpenAI

from clinic import book_appointment, find_slots  # your business logic (async)

MODEL = "gpt-realtime-2.1"
client = AsyncOpenAI()
app = FastAPI()

INSTRUCTIONS = """You are Maya, the phone receptionist for Bright Smile Dental.
Speak warmly and briefly: one or two sentences per turn. Start by greeting the caller.
Before calling a tool, say a short preamble like "One sec, let me check."
Read back names, dates and phone numbers before booking. Never give medical advice."""

TOOLS = [
    {"type": "function", "name": "find_slots",
     "description": "Find free appointment slots on a day.",
     "parameters": {"type": "object", "required": ["day"],
                    "properties": {"day": {"type": "string", "description": "YYYY-MM-DD"}}}},
    {"type": "function", "name": "book_appointment",
     "description": "Book a slot. Only after the caller confirmed every detail out loud.",
     "parameters": {"type": "object", "required": ["name", "phone", "day", "time"],
                    "properties": {k: {"type": "string"}
                                   for k in ("name", "phone", "day", "time")}}},
]
TOOL_FNS = {"find_slots": find_slots, "book_appointment": book_appointment}


@app.post("/incoming-call")
async def incoming_call(request: Request) -> Response:
    """Twilio calls this when the phone rings; the TwiML says: stream audio to us."""
    twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>This call is answered by an AI assistant and may be recorded.</Say>
  <Connect><Stream url="wss://{request.url.hostname}/media" /></Connect>
</Response>"""
    return Response(content=twiml, media_type="application/xml")


@app.websocket("/media")
async def media(ws: WebSocket) -> None:
    await ws.accept()
    stream_sid: str | None = None
    now_ms = 0                     # Twilio's clock: ms of call audio so far
    playing_item: str | None = None  # assistant audio item the caller is hearing right now
    item_started_ms = 0

    async with client.realtime.connect(model=MODEL) as rt:
        await rt.session.update(session={
            "type": "realtime",
            "model": MODEL,
            "instructions": INSTRUCTIONS,
            "output_modalities": ["audio"],
            "reasoning": {"effort": "low"},  # voice: keep thinking short
            "tools": TOOLS,
            "audio": {
                "input": {
                    # G.711 mu-law, 8 kHz: exactly what the phone network sends
                    "format": {"type": "audio/pcmu"},
                    "noise_reduction": {"type": "near_field"},
                    "turn_detection": {"type": "semantic_vad", "eagerness": "auto",
                                       "interrupt_response": True},
                },
                "output": {"format": {"type": "audio/pcmu"}, "voice": "marin"},
            },
        })

        async def run_tool(call_id: str, name: str, arguments: str) -> None:
            try:
                result = await TOOL_FNS[name](**json.loads(arguments))
            except Exception as exc:  # tell the model, don't drop the call
                result = {"error": str(exc)}
            await rt.conversation.item.create(item={"type": "function_call_output",
                                                    "call_id": call_id,
                                                    "output": json.dumps(result)})
            await rt.response.create()  # let the model speak the result

        async def from_twilio() -> None:
            nonlocal stream_sid, now_ms, playing_item
            async for raw in ws.iter_text():
                msg = json.loads(raw)
                if msg["event"] == "start":
                    stream_sid = msg["start"]["streamSid"]
                    await rt.response.create()  # greet first
                elif msg["event"] == "media":
                    now_ms = int(msg["media"]["timestamp"])
                    # already base64 mu-law: pass straight through
                    await rt.input_audio_buffer.append(audio=msg["media"]["payload"])
                elif msg["event"] == "mark":
                    playing_item = None  # Twilio finished playing that reply
                elif msg["event"] == "stop":
                    return

        async def from_openai() -> None:
            nonlocal playing_item, item_started_ms
            async for event in rt:
                if event.type == "response.output_audio.delta":
                    if event.item_id != playing_item:  # first chunk of a new reply
                        playing_item, item_started_ms = event.item_id, now_ms
                    await ws.send_json({"event": "media", "streamSid": stream_sid,
                                        "media": {"payload": event.delta}})
                elif event.type == "response.output_audio.done":
                    # Ask Twilio to tell us when playback actually reaches this point.
                    await ws.send_json({"event": "mark", "streamSid": stream_sid,
                                        "mark": {"name": event.item_id}})
                elif event.type == "input_audio_buffer.speech_started" and playing_item:
                    # Barge-in. The server already cancelled the response (interrupt_response),
                    # but we must (1) flush audio Twilio has buffered, and
                    # (2) cut the model's memory down to what the caller actually heard.
                    await ws.send_json({"event": "clear", "streamSid": stream_sid})
                    await rt.conversation.item.truncate(
                        item_id=playing_item, content_index=0,
                        audio_end_ms=max(0, now_ms - item_started_ms))
                    playing_item = None
                elif event.type == "response.function_call_arguments.done":
                    asyncio.create_task(run_tool(event.call_id, event.name, event.arguments))
                elif event.type == "error":
                    print("realtime error:", event.error)

        tasks = [asyncio.create_task(from_twilio()), asyncio.create_task(from_openai())]
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for t in tasks:
            t.cancel()
`

export const voiceTests = `"""test_receptionist.py - behaviour tests in TEXT mode.
No audio, no phone: runs in CI in seconds.
pip install pytest pytest-asyncio
"""
import pytest
from livekit.agents import AgentSession, mock_tools
from livekit.plugins import anthropic

from receptionist import Receptionist


@pytest.mark.asyncio
async def test_checks_calendar_before_offering_times() -> None:
    async with anthropic.LLM(model="claude-haiku-5-5") as llm, AgentSession(llm=llm) as session:
        await session.start(Receptionist())
        with mock_tools(Receptionist, {"check_availability": lambda day: "09:00, 14:30"}):
            result = await session.run(user_input="Can I get a cleaning next Tuesday?")

        # an optional "let me check" preamble may come first
        result.expect.skip_next_event_if(type="message", role="assistant")
        result.expect.next_event().is_function_call(name="check_availability")
        result.expect.next_event().is_function_call_output()
        await result.expect.next_event().is_message(role="assistant").judge(
            llm, intent="Offers 9 am and 2:30 pm in one or two short spoken sentences, "
                        "with no list, markdown or digits-only times.")


@pytest.mark.asyncio
async def test_never_books_before_read_back() -> None:
    async with anthropic.LLM(model="claude-haiku-5-5") as llm, AgentSession(llm=llm) as session:
        await session.start(Receptionist())
        result = await session.run(user_input="Just book me Tuesday at two thirty, I'm Sam.")

        # No phone number and no read-back yet: the agent must ask, not book.
        await result.expect.next_event().is_message(role="assistant").judge(
            llm, intent="Asks for the missing phone number or reads the details back, "
                        "and does NOT claim the appointment is booked.")
`

export const runBash = `# 1. Local dev: talk to the agent from your laptop mic via the LiveKit playground
export LIVEKIT_URL=wss://<project>.livekit.cloud LIVEKIT_API_KEY=... LIVEKIT_API_SECRET=...
export ANTHROPIC_API_KEY=... DEEPGRAM_API_KEY=... CARTESIA_API_KEY=...
python -m livekit.agents download-files
python -m livekit.agents start receptionist.py --dev

# 2. Behaviour tests (text mode, no audio)
pytest -q test_receptionist.py`
