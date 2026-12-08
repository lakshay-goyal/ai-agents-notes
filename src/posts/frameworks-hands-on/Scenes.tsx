import { IsoAgent, IsoBlock, IsoConnector, IsoDocs, IsoOrb, IsoPlatform, IsoScene, IsoText } from '@/kit'

/* ───────────────────────── CrewAI ───────────────────────── */
export function CrewScene() {
  return (
    <IsoScene unit={40} maxHeight={340} label="CrewAI: a crew of a researcher agent and a writer agent working through two tasks in sequence.">
      <IsoPlatform x={0} y={0} w={11} d={5} color="#fde3d3" />
      <IsoText x={0.3} y={4.75} z={0.25} text="Crew(process=Process.sequential)" size={12} color="#b5795a" />
      <IsoConnector from={[1.6, 2.3, 0.4]} to={[3.4, 2.3, 0.4]} color="orange" />
      <IsoConnector from={[5.0, 2.3, 0.4]} to={[6.6, 2.3, 0.4]} color="orange" label="context" />
      <IsoConnector from={[8.2, 2.3, 0.4]} to={[9.4, 2.3, 0.4]} color="orange" />
      <IsoDocs x={0.7} y={1.8} z={0.25} s={0.9} label="inputs" />
      <IsoAgent x={3.6} y={0.4} z={0.25} s={0.9} color="orange" label="Researcher" sublabel="role · goal · backstory" labelPos="top" />
      <IsoBlock x={3.4} y={1.9} z={0.25} w={1.6} d={0.9} h={0.3} color="yellow" topText="Task 1" label="research task" />
      <IsoAgent x={6.8} y={0.4} z={0.25} s={0.9} color="pink" label="Writer" labelPos="top" />
      <IsoBlock x={6.6} y={1.9} z={0.25} w={1.6} d={0.9} h={0.3} color="yellow" topText="Task 2" label="write task" />
      <IsoBlock x={9.4} y={1.9} z={0.25} w={1} d={0.9} h={0.7} color="green" icon="📄" label="CrewOutput" />
    </IsoScene>
  )
}

/* ───────────────────────── Pydantic AI ───────────────────────── */
export function PydanticScene() {
  return (
    <IsoScene unit={40} maxHeight={320} label="Pydantic AI: typed dependencies flow into the agent; its output is validated against a Pydantic model, retrying on failure.">
      <IsoPlatform x={0} y={0} w={11} d={4.6} color="#f3e6fb" />
      <IsoConnector from={[1.8, 2.3, 0.5]} to={[4.3, 2.3, 0.7]} color="violet" label="deps" />
      <IsoConnector from={[5.7, 2.3, 0.7]} to={[8.0, 2.3, 0.5]} color="green" label="output" />
      <IsoConnector from={[8.4, 1.6, 0.9]} to={[5.0, 1.6, 1.4]} via={[[8.4, 0.6, 0.9], [5.0, 0.6, 1.4]]} color="red" dashed label="ValidationError → retry" />
      <IsoBlock x={0.6} y={1.7} z={0.25} w={1.2} d={1.2} h={0.6} color="violet" icon="📦" label="Deps (dataclass)" sublabel="http client, api key, user" />
      <IsoOrb x={5.0} y={2.3} z={0.6} r={0.65} icon="🧠" color="violet" label="Agent[Deps, Out]" />
      <IsoBlock x={8.0} y={1.7} z={0.25} w={1.4} d={1.2} h={0.8} color="green" icon="✅" label="Out (BaseModel)" sublabel="answer: str, sources: list[str]" />
    </IsoScene>
  )
}

