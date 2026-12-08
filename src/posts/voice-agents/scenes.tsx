import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  type IsoColor,
} from '@/kit'

/*
 * Layout in SCREEN units: u = right, v = down. Converted to iso floor coords:
 *   x = v + u/√3,  y = v − u/√3
 * so a row of stations with the same v reads left → right on screen.
 */
const S3 = Math.sqrt(3)
const U = 38
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
const box = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })
const at = (u: number, v: number) => ({ x: cx(u, v), y: cy(u, v) })

function Pads({ list }: { list: ([number, number] | [number, number, number])[] }) {
  return (
    <>
      {list.map(([u, v, size = 1.7], i) => (
        <IsoPlatform key={i} {...box(u, v, size, size)} w={size} d={size} />
      ))}
    </>
  )
}
Pads.isoLayer = -1

type Dim = { active?: boolean; dim?: boolean }
type PipeProps = {
  a: [number, number]
  b: [number, number]
  z?: number
  z2?: number
  via?: [number, number][]
  color?: IsoColor
  bidirectional?: boolean
  arrow?: boolean
  packets?: number
  dashed?: boolean
  duration?: number
} & Dim
function Pipe({ a, b, z = 0.6, z2, via, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} via={via?.map(([u, v]) => pt(u, v, z))} {...rest} />
}
Pipe.isoLayer = -0.5

type StationProps = { u: number; v: number; color: IsoColor; icon: string; label: string; sublabel?: string; h?: number; s?: number } & Dim
function Station({ u, v, s = 0.95, h = 0.75, ...rest }: StationProps) {
  return <IsoBlock {...box(u, v, s, s)} z={0.25} w={s} d={s} h={h} {...rest} />
}
Station.isoBox = ({ u, v, s = 0.95, h = 0.75 }: StationProps) => {
  const b = box(u, v, s, s)
  return { x0: b.x, x1: b.x + s, y0: b.y, y1: b.y + s, z0: 0.25, z1: 0.25 + h }
}

/* ------------------------------ 1a. The cascade: STT → LLM → TTS ------------------------------ */
export function CascadeScene() {
  return (
    <IsoScene unit={U} maxHeight={360} label="A cascaded voice agent: the caller's audio goes to speech-to-text, then a text LLM, then text-to-speech, and back to the caller">
      <Pads list={[[0, 0], [4.2, 0], [8.4, 0], [12.6, 0]]} />
      <Pipe a={[0.6, 0]} b={[3.5, 0]} color="orange" packets={2} />
      <Pipe a={[4.9, 0]} b={[7.6, 0]} color="violet" packets={2} />
      <Pipe a={[9.2, 0]} b={[11.9, 0]} color="violet" packets={2} />
      <Pipe a={[12.6, 0.7]} b={[0, 0.7]} z={0.3} via={[[12.6, 2.6], [0, 2.6]]} color="green" packets={3} duration={3.2} />
      <IsoLabel {...at(2.1, -0.3)} z={1.1} text="audio" variant="plain" />
      <IsoLabel {...at(6.3, -0.3)} z={1.1} text="text" variant="plain" />
      <IsoLabel {...at(10.5, -0.3)} z={1.1} text="text" variant="plain" />
      <IsoLabel {...at(6.3, 2.9)} z={0.3} text="audio back to the caller" variant="plain" />
      <IsoPerson {...at(0, 0)} z={0.25} label="caller" />
      <Station u={4.2} v={0} color="blue" icon="👂" label="speech-to-text" sublabel="STT · streaming" />
      <IsoOrb {...at(8.4, 0)} z={0.45} r={0.55} color="violet" icon="🧠" label="text LLM" sublabel="Claude, GPT, Gemini…" />
      <Station u={12.6} v={0} color="green" icon="🗣️" label="text-to-speech" sublabel="TTS · streaming" />
    </IsoScene>
  )
}

/* ------------------------------ 1b. Speech-to-speech ------------------------------ */
export function SpeechToSpeechScene() {
  return (
    <IsoScene unit={U} maxHeight={360} label="A speech-to-speech voice agent: the caller's audio goes straight into one realtime model that answers in audio and can call tools">
      <Pads list={[[0, 0], [4.6, 0, 2.1], [10.0, 0]]} />
      <Pipe a={[0.6, 0]} b={[3.7, 0]} color="orange" bidirectional packets={2} />
      <Pipe a={[5.6, 0]} b={[9.3, 0]} z={0.7} color="violet" bidirectional dashed />
      <IsoLabel {...at(2.2, -0.3)} z={1.1} text="audio ⇄ audio" variant="plain" />
      <IsoLabel {...at(7.5, -0.3)} z={1.2} text="function calls" variant="plain" />
      <IsoPerson {...at(0, 0)} z={0.25} label="caller" />
      <IsoOrb {...at(4.6, 0)} z={0.45} r={0.8} color="pink" icon="🎧" label="realtime speech model" sublabel="hears tone · speaks directly" />
      <Station u={10.0} v={0} color="yellow" icon="🛠️" label="your tools" sublabel="calendar, CRM, a text LLM…" />
    </IsoScene>
  )
}

/* ------------------------------ 2. One turn, step by step ------------------------------ */
export function VoiceTurnFlow() {
  return (
    <FlowPlayer
      title="🎙️ One conversational turn in a cascaded voice agent"
      steps={[
        {
          title: 'The caller talks — audio streams in 20 ms frames',
          body: 'Audio arrives as a continuous stream of tiny frames. It goes to two places at once: a voice activity detector (VAD) and the streaming speech-to-text model, which starts transcribing before the sentence is finished.',
          active: ['user', 'vad', 'stt'],
        },
        {
          title: 'VAD: “is anyone speaking right now?”',
          body: 'A small, fast model (often Silero VAD) classifies each frame as speech or silence. It knows when sound stops — but not whether the caller is finished. “My number is four one five…” followed by a pause is silence, not the end of a turn.',
          active: ['vad'],
        },
        {
          title: 'Turn detector: “are they actually done?”',
          body: 'A semantic end-of-turn model looks at the words (and sometimes the prosody) so far and predicts whether the thought is complete. If yes, the agent can answer after a short wait; if not, it keeps listening longer.',
          active: ['vad', 'eot'],
        },
        {
          title: 'Final transcript goes to the LLM',
          body: 'STT finalises the transcript and the text LLM gets the conversation so far. Many frameworks start generating speculatively before the turn is confirmed (“preemptive generation”) and throw the draft away if the caller keeps talking.',
          active: ['stt', 'llm'],
        },
        {
          title: 'The LLM streams tokens…',
          body: 'Time-to-first-token matters more than total speed. A small fast model, prompt caching and a short system prompt all shave this step. Tool calls happen here too.',
          active: ['llm'],
        },
        {
          title: '…and TTS speaks the first sentence while the rest is still being written',
          body: 'Text is chunked at sentence or clause boundaries and sent to streaming TTS. The caller hears the first words a few hundred milliseconds after the LLM starts, not after it finishes.',
          active: ['llm', 'tts', 'user'],
        },
        {
          title: 'Barge-in: the caller interrupts',
          body: 'The VAD hears the caller start speaking while the agent is talking. Playback stops, queued audio is flushed, the LLM/TTS streams are cancelled — and the history is cut to what the caller actually heard.',
          active: ['user', 'vad', 'tts'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={34} maxHeight={440} label="Caller, VAD, turn detector, speech-to-text, LLM and text-to-speech connected in a loop">
          <Pads list={[[0, 0], [2.6, -3.6, 1.5], [6.8, -3.6, 1.5], [4.6, 0], [8.8, 0], [13.0, 0]]} />
          <Pipe a={[0, -0.6]} b={[2.0, -3.6]} z={0.5} via={[[0, -3.6]]} color="orange" active={isActive('vad')} dim={isDim('vad')} />
          <Pipe a={[3.2, -3.6]} b={[6.2, -3.6]} z={0.5} color="aqua" active={isActive('eot')} dim={isDim('eot')} />
          <Pipe a={[7.4, -3.6]} b={[8.8, -0.7]} z={0.5} via={[[8.8, -3.6]]} color="blue" active={isActive('eot')} dim={isDim('eot')} />
          <Pipe a={[0.6, 0]} b={[3.9, 0]} color="orange" active={isActive('stt')} dim={isDim('stt')} packets={2} />
          <Pipe a={[5.3, 0]} b={[8.1, 0]} color="violet" active={isActive('llm')} dim={isDim('llm')} packets={2} />
          <Pipe a={[9.5, 0]} b={[12.3, 0]} color="violet" active={isActive('tts')} dim={isDim('tts')} packets={2} />
          <Pipe a={[13.6, 0]} b={[0, 0.6]} z={0.3} via={[[15.0, 0], [15.0, 2.8], [0, 2.8]]} color="green" active={isActive('user')} dim={isDim('user')} packets={3} duration={3.4} />
          <IsoLabel {...at(10.9, -3.6)} z={0.6} text="“turn over → reply”" variant="plain" />
          <IsoLabel {...at(7.0, 3.1)} z={0.3} text="audio back to the caller" variant="plain" />
          <IsoPerson {...at(0, 0)} z={0.25} label="caller" labelPos="top" active={isActive('user')} dim={isDim('user')} />
          <Station u={2.6} v={-3.6} s={0.8} h={0.55} color="aqua" icon="〰️" label="VAD" sublabel="speech or silence?" active={isActive('vad')} dim={isDim('vad')} />
          <Station u={6.8} v={-3.6} s={0.8} h={0.55} color="blue" icon="⏸️" label="turn detector" sublabel="done or pausing?" active={isActive('eot')} dim={isDim('eot')} />
          <Station u={4.6} v={0} color="blue" icon="👂" label="STT" sublabel="streaming transcript" active={isActive('stt')} dim={isDim('stt')} />
          <IsoOrb {...at(8.8, 0)} z={0.45} r={0.55} color="violet" icon="🧠" label="LLM" sublabel="streams tokens" active={isActive('llm')} dim={isDim('llm')} />
          <Station u={13.0} v={0} color="green" icon="🗣️" label="TTS" sublabel="streams audio" active={isActive('tts')} dim={isDim('tts')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 3. Transports ------------------------------ */
export function TransportScene() {
  return (
    <IsoScene unit={U} maxHeight={420} label="Browsers connect over WebRTC to a media server, phones connect through the phone network and a SIP trunk; both reach the agent worker, which talks to model APIs over WebSockets">
      <Pads list={[[0, -2.6], [0, 2.6], [4.4, -2.6], [4.4, 2.6], [8.8, 0, 1.9]]} />
      <Pipe a={[0.6, -2.6]} b={[3.8, -2.6]} color="blue" bidirectional packets={2} />
      <Pipe a={[0.6, 2.6]} b={[3.8, 2.6]} color="orange" bidirectional packets={2} />
      <Pipe a={[5.0, -2.4]} b={[8.1, -0.4]} color="blue" bidirectional />
      <Pipe a={[5.0, 2.4]} b={[8.1, 0.4]} color="orange" bidirectional />
      <Pipe a={[9.6, 0]} b={[14.2, 0]} z={0.8} color="violet" bidirectional dashed />
      <IsoLabel {...at(2.2, -2.9)} z={1.1} text="WebRTC · Opus 48 kHz" variant="plain" />
      <IsoLabel {...at(2.2, 2.3)} z={1.1} text="PSTN · μ-law 8 kHz" variant="plain" />
      <IsoLabel {...at(12.0, -0.3)} z={1.3} text="WebSocket / HTTP" variant="plain" />
      <IsoPerson {...at(0, -2.6)} z={0.25} color="blue" label="web / app user" />
      <IsoPerson {...at(0, 2.6)} z={0.25} label="phone caller" />
      <IsoServer {...box(4.4, -2.6, 0.9, 0.9)} z={0.25} s={0.9} units={2} color="blue" label="media server (SFU)" sublabel="LiveKit, Daily…" />
      <IsoServer {...box(4.4, 2.6, 0.9, 0.9)} z={0.25} s={0.9} units={2} color="orange" label="SIP trunk" sublabel="Twilio, Telnyx…" />
      <IsoAgent {...box(8.8, 0, 1.1, 1.1)} z={0.25} s={1.1} color="violet" label="agent worker" sublabel="your Python process" />
      <IsoCloud {...at(15.2, 0)} z={0.9} s={0.9} icon="☁️" label="model APIs" sublabel="STT · LLM · TTS" />
    </IsoScene>
  )
}

/* ------------------------------ 4. Handoffs = lazy-loaded tools for voice ------------------------------ */
export function HandoffScene() {
  return (
    <IsoScene unit={U} maxHeight={420} label="A caller talks to a front-desk agent with two tools; billing and clinical agents with their own tools are only loaded after a handoff; a human is reachable by SIP transfer">
      <Pads list={[[0, 0], [4.6, 0, 1.9], [10.2, -3.4, 1.9], [10.2, 3.4, 1.9], [15.4, 0, 1.5]]} />
      <Pipe a={[0.6, 0]} b={[3.7, 0]} color="orange" bidirectional packets={2} />
      <Pipe a={[5.4, -0.6]} b={[9.4, -3.0]} color="violet" dashed />
      <Pipe a={[5.4, 0.6]} b={[9.4, 3.0]} color="violet" dashed />
      <Pipe a={[5.6, 0]} b={[14.7, 0]} z={0.4} color="pink" dashed />
      <IsoPerson {...at(0, 0)} z={0.25} label="caller" />
      <IsoAgent {...box(4.6, 0, 1.1, 1.1)} z={0.25} s={1.1} color="violet" label="front desk" sublabel="2 tools · short prompt" />
      <IsoAgent {...box(10.2, -3.4, 1, 1)} z={0.25} s={1} color="blue" label="billing" sublabel="loads on handoff · 3 tools" />
      <IsoAgent {...box(10.2, 3.4, 1, 1)} z={0.25} s={1} color="aqua" label="clinical triage" sublabel="loads on handoff · 4 tools" />
      <IsoServer {...box(15.4, 0, 0.8, 0.8)} z={0.25} s={0.8} color="pink" label="human" sublabel="SIP transfer + summary" />
    </IsoScene>
  )
}

/* ------------------------------ 5. Resilient deployment ------------------------------ */
export function ResilienceScene() {
  return (
    <IsoScene unit={U} maxHeight={440} label="Calls arrive at a dispatcher that sends each to a warm worker below its load threshold; each worker has an ordered fallback chain for STT, LLM and TTS providers">
      <Pads list={[[0, 0], [4.6, 0, 1.5], [9.2, -3.2, 1.5], [9.2, 0, 1.5], [9.2, 3.2, 1.5], [14.6, -2.6, 1.5], [14.6, 0, 1.5], [14.6, 2.6, 1.5]]} />
      <Pipe a={[0.6, 0]} b={[3.9, 0]} color="orange" packets={2} />
      <Pipe a={[5.3, -0.4]} b={[8.5, -3.0]} color="slate" />
      <Pipe a={[5.4, 0]} b={[8.5, 0]} color="slate" />
      <Pipe a={[5.3, 0.4]} b={[8.5, 3.0]} color="slate" dashed />
      <Pipe a={[9.9, 0]} b={[13.9, -2.4]} color="blue" />
      <Pipe a={[9.9, 0]} b={[13.9, 0]} color="violet" />
      <Pipe a={[9.9, 0]} b={[13.9, 2.4]} color="green" />
      <IsoPerson {...at(0, 0)} z={0.25} label="calls" sublabel="SIP + WebRTC" />
      <IsoBlock {...box(4.6, 0, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.5} color="yellow" icon="🚦" label="dispatcher" sublabel="skips busy workers" />
      <IsoServer {...box(9.2, -3.2, 0.8, 0.8)} z={0.25} s={0.8} label="worker A" sublabel="CPU 45%" />
      <IsoServer {...box(9.2, 0, 0.8, 0.8)} z={0.25} s={0.8} label="worker B" sublabel="warm · VAD loaded" />
      <IsoServer {...box(9.2, 3.2, 0.8, 0.8)} z={0.25} s={0.8} color="red" label="worker C" sublabel="draining (deploy)" />
      <IsoBlock {...box(14.6, -2.6, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.55} color="blue" icon="👂" label="STT A → STT B" />
      <IsoBlock {...box(14.6, 0, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.55} color="violet" icon="🧠" label="LLM A → LLM B" />
      <IsoBlock {...box(14.6, 2.6, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.55} color="green" icon="🗣️" label="TTS A → TTS B" />
    </IsoScene>
  )
}
