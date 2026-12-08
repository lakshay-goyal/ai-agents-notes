import {
  Figure,
  FlowPlayer,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
} from '@/kit'

/** Hero: text goes in, the model guesses one token, the token comes out. */
export function HeroScene() {
  return (
    <Figure caption="An LLM in one picture: text goes in, the model scores every possible next token, one token comes out — repeat.">
      <IsoScene unit={46} maxHeight={360} label="Text flows into a language model which outputs one next token">
        <IsoPlatform x={0} y={0} w={11} d={3} />
        <IsoDocs x={0.6} y={0.6} z={0.25} count={3} label="“The cat sat on the”" sublabel="your prompt" />
        <IsoConnector from={[2.2, 1.5, 0.7]} to={[4.4, 1.5, 0.9]} color="orange" packets={2} />
        <IsoLabel x={3.3} y={1.5} z={1.7} text="token IDs" variant="plain" />
        <IsoOrb x={5.5} y={1.5} z={0.5} r={0.75} icon="🧠" label="LLM" sublabel="billions of weights" />
        <IsoConnector from={[6.6, 1.5, 0.9]} to={[8.4, 1.5, 0.7]} color="violet" packets={2} />
        <IsoLabel x={7.9} y={1.5} z={1.4} text="probabilities" variant="plain" />
        <IsoBlock x={8.6} y={1} z={0.25} w={1.4} d={1} h={0.7} color="blue" topText="mat" label="next token" sublabel="“ mat” (62%)" />
      </IsoScene>
    </Figure>
  )
}

/** How an LLM is made: pretraining → instruction tuning → RLHF. */
export function TrainingFlow() {
  const steps = [
    {
      title: '1 · Gather an enormous pile of text',
      body: 'Web pages, books, code, papers — trillions of tokens. This is the raw material the model will learn from.',
      active: ['docs'],
    },
    {
      title: '2 · Pre-training: predict the next token, billions of times',
      body: 'Thousands of GPUs show the model a chunk of text with the next token hidden, and nudge its weights to make the right answer a bit more likely. Weeks later you have a base model that has soaked up grammar, facts and reasoning patterns.',
      active: ['docs', 'gpus', 'base', 'c1', 'c2'],
    },
    {
      title: '3 · Instruction tuning (SFT)',
      body: 'People write thousands of example conversations — question → ideal answer. Fine-tuning on these teaches the base model to behave like a helpful assistant instead of just continuing text.',
      active: ['writers', 'base', 'c3'],
    },
    {
      title: '4 · Preference tuning (RLHF / RLAIF)',
      body: 'The model writes several answers; humans (or an AI guided by written principles) pick the better one. Reinforcement learning pushes the model towards preferred answers: more helpful, honest and harmless.',
      active: ['raters', 'base', 'c4'],
    },
    {
      title: '5 · Reinforcement learning on real tasks',
      body: 'Modern “reasoning” models get extra RL on problems with checkable answers — maths, code that must pass tests, agentic tool tasks. This is where long step-by-step thinking and tool skills come from.',
      active: ['rl', 'base', 'c5'],
    },
    {
      title: '6 · Ship it: an assistant model behind an API',
      body: 'The frozen weights are served behind an API. Important: the model does NOT keep learning from your chats — its knowledge stops at its training cutoff.',
      active: ['base', 'chat', 'c6'],
    },
  ]
  return (
    <FlowPlayer title="🏭 How an LLM is made" steps={steps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={400} label="Pipeline from training data through GPUs to an assistant model">
          <IsoPlatform x={-0.5} y={-1.8} w={13.2} d={5.5} />
          <IsoConnector from={[1.6, 2.3, 0.7]} to={[3.3, 2.3, 0.7]} color="orange" active={isActive('c1')} dim={isDim('c1')} />
          <IsoConnector from={[4.9, 2.3, 0.7]} to={[6.4, 2.3, 0.7]} color="orange" active={isActive('c2')} dim={isDim('c2')} />
          <IsoConnector from={[6.3, -0.9, 0.6]} to={[7, 1.4, 0.8]} color="aqua" active={isActive('c3')} dim={isDim('c3')} />
          <IsoConnector from={[8.6, -0.9, 0.6]} to={[7.6, 1.6, 0.8]} color="pink" active={isActive('c4')} dim={isDim('c4')} />
          <IsoConnector from={[11.2, -0.6, 0.6]} to={[7.9, 2.0, 0.8]} color="yellow" active={isActive('c5')} dim={isDim('c5')} />
          <IsoConnector from={[7.9, 2.5, 0.7]} to={[9.6, 2.5, 0.6]} color="violet" active={isActive('c6')} dim={isDim('c6')} />
          <IsoDocs x={0.3} y={1.7} z={0.25} count={5} label="Internet-scale text" active={isActive('docs')} dim={isDim('docs')} />
          <IsoServer x={3.4} y={1.8} z={0.25} s={0.9} units={4} label="GPU cluster" active={isActive('gpus')} dim={isDim('gpus')} />
          <IsoOrb x={7.1} y={2.1} z={0.5} r={0.65} icon="🧠" label="The model" active={isActive('base')} dim={isDim('base')} />
          <IsoPerson x={6.1} y={-1.3} z={0.25} label="Writers" sublabel="example chats" active={isActive('writers')} dim={isDim('writers')} />
          <IsoPerson x={8.6} y={-1.3} z={0.25} label="Raters" sublabel="A vs B" active={isActive('raters')} dim={isDim('raters')} />
          <IsoBlock x={10.9} y={-1.5} z={0.25} w={1} d={1} h={0.8} color="yellow" icon="✅" label="Checkable tasks" active={isActive('rl')} dim={isDim('rl')} />
          <IsoBlock x={9.7} y={2.0} z={0.25} w={1.3} d={1.1} h={0.6} color="blue" icon="💬" label="Assistant API" active={isActive('chat')} dim={isDim('chat')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** The API is stateless: your app resends the whole history each turn. */
export function StatelessFlow() {
  const steps = [
    { title: 'Turn 1: you send 1 message', body: 'Your app sends [user: “Hi, I’m Priya”]. The model replies. Then it forgets everything — nothing is stored on the model’s side.', active: ['app', 'api', 'docs', 'wire'] },
    { title: 'Turn 2: you send 3 messages', body: 'To ask a follow-up, your app sends the whole history again: [user, assistant, user]. That’s the only way the model “remembers” Priya.', active: ['app', 'api', 'docs', 'wire'] },
    { title: 'Turn 3: you send 5 messages', body: 'The request keeps growing. Every turn you pay for ALL of those input tokens again (prompt caching makes the repeated part much cheaper).', active: ['app', 'api', 'docs', 'wire'] },
    { title: 'So where does memory live? In YOUR app.', body: 'Your app (or agent framework) stores the conversation in its own database and decides what to send each time. That decision — what goes into the context — is called context engineering.', active: ['db', 'app'] },
  ]
  const counts = [1, 3, 5, 5]
  return (
    <FlowPlayer title="📮 The API is stateless — every call starts from zero" steps={steps}>
      {({ isActive, isDim, step }) => (
        <IsoScene unit={42} maxHeight={330} fitKey={step} label="An app sends a growing message history to a stateless model API">
          <IsoPlatform x={0} y={-1.8} w={11} d={5.2} />
          <IsoConnector from={[1.8, 1.7, 0.8]} to={[8.2, 1.7, 0.8]} color="orange" packets={counts[step]} duration={2.4} active={isActive('wire')} dim={isDim('wire')} bidirectional />
          <IsoServer x={0.6} y={1.2} z={0.25} s={0.9} label="Your app" active={isActive('app')} dim={isDim('app')} />
          <IsoDatabase x={1.4} y={-0.9} z={0.25} label="Chat history DB" active={isActive('db')} dim={isDim('db')} />
          <IsoDocs x={4.3} y={1.3} z={0.25} count={counts[step]} label={`messages sent: ${counts[step]}`} active={isActive('docs')} dim={isDim('docs')} />
          <IsoOrb x={9} y={1.7} z={0.5} r={0.65} icon="🧠" label="Model API" sublabel="remembers nothing" active={isActive('api')} dim={isDim('api')} />
          {step < 3 && <IsoLabel x={9} y={1.7} z={2.6} text={`call #${step + 1}`} variant="dark" />}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** What happens when an API call fails: retries, backoff, fallback, and errors you must NOT retry. */
export function RetryFlow() {
  const steps = [
    {
      title: '1 · The happy path',
      body: 'Your app calls the API through the SDK’s retry layer. The rate-limit bucket has room, the model answers, you get a 200. This is 95–99% of calls — the rest of this player is about the other few percent.',
      active: ['app', 'retry', 'bucket', 'primary', 'c1', 'c2', 'c3'],
    },
    {
      title: '2 · 429: the bucket is empty',
      body: 'You sent more requests, input tokens or output tokens per minute than your tier allows (or ramped up too fast). The API answers 429 with a retry-after header. Nothing is wrong with your request — you just have to wait.',
      active: ['retry', 'bucket', 'c2'],
    },
    {
      title: '3 · Back off exponentially, with jitter',
      body: 'Wait, retry; wait longer, retry again (≈1 s → 2 s → 4 s, plus a random jitter so a thousand workers don’t retry in lockstep). The official SDKs already do this for 408/409/429/5xx and connection errors — you mostly tune max_retries and timeouts.',
      active: ['app', 'retry', 'c1'],
    },
    {
      title: '4 · 529 overloaded / 5xx that won’t clear',
      body: 'If retries run out on a capacity error, degrade gracefully: switch to a fallback model, another region/provider, or put the job on a queue and tell the user it’s running late. Never spin forever.',
      active: ['retry', 'fallback', 'c4'],
    },
    {
      title: '5 · 400 / 401 / 404: never retry',
      body: 'These are your bugs: a malformed request, a bad key, a retired model ID. Retrying just burns time. Fail fast, log the request-id, alert a human, and fix the code.',
      active: ['app', 'logs', 'c5'],
    },
  ]
  const status = ['200 OK ✅', '429 · retry-after: 7', 'wait 1s → 2s → 4s', '529 overloaded', '400 bad request']
  return (
    <FlowPlayer title="🧯 When an API call fails" steps={steps}>
      {({ isActive, isDim, step }) => (
        <IsoScene unit={36} maxHeight={400} fitKey={step} label="An app calling a model API through a retry layer, with a rate-limit bucket, a fallback model and logging">
          <IsoPlatform x={-0.8} y={-3} w={14.6} d={10.4} />
          <IsoConnector from={[1.4, 2.5, 0.7]} to={[3.9, 2.5, 0.6]} color="orange" packets={2} active={isActive('c1')} dim={isDim('c1')} />
          <IsoConnector from={[5.3, 2.5, 0.6]} to={[7.4, 2.5, 0.6]} color="orange" packets={1} active={isActive('c2')} dim={isDim('c2')} />
          <IsoConnector from={[8.6, 2.5, 0.6]} to={[11.4, 2.5, 0.8]} color="violet" packets={1} active={isActive('c3')} dim={isDim('c3')} />
          <IsoConnector from={[5.1, 2.0, 0.8]} to={[11.8, -1.6, 0.7]} color="yellow" packets={1} dashed active={isActive('c4')} dim={isDim('c4')} />
          <IsoConnector from={[4.3, 3.1, 0.5]} to={[2.6, 5.8, 0.5]} color="red" packets={1} active={isActive('c5')} dim={isDim('c5')} />
          <IsoServer x={0.2} y={2} z={0.25} s={0.9} label="Your app" active={isActive('app')} dim={isDim('app')} />
          <IsoBlock x={4} y={2} z={0.25} w={1.2} d={1} h={0.7} color="blue" icon="🔁" label="SDK retry layer" sublabel="backoff + jitter" active={isActive('retry')} dim={isDim('retry')} />
          <IsoCylinder x={8} y={2.5} z={0.25} r={0.6} h={0.9} color="aqua" rings={2} label="Rate-limit bucket" sublabel="RPM · ITPM · OTPM" active={isActive('bucket')} dim={isDim('bucket')} />
          <IsoOrb x={12.2} y={2.5} z={0.5} r={0.6} icon="🧠" label="Primary model" active={isActive('primary')} dim={isDim('primary')} />
          <IsoBlock x={11.8} y={-2.4} z={0.25} w={1.2} d={1.1} h={0.6} color="yellow" icon="🪂" label="Fallback model / queue" active={isActive('fallback')} dim={isDim('fallback')} />
          <IsoBlock x={1.8} y={5.6} z={0.25} w={1.2} d={1} h={0.5} color="red" icon="🚨" label="Logs + alert" sublabel="request-id" active={isActive('logs')} dim={isDim('logs')} />
          <IsoLabel x={7.4} y={-1.4} z={2.2} text={status[step]} variant="dark" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
