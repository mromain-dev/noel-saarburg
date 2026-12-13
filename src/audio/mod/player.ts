import { defineReplayer, type ReplayerCommand } from './replayer.ts';

/**
 * Joue un module dans le navigateur.
 * De préférence dans un AudioWorklet : le son est calculé à part du jeu, sans coupure.
 * À défaut, un ScriptProcessor fait le même travail sur le fil principal.
 */

const PROCESSOR = 'noel-mod-player';

function workletSource(): string {
  return `const Replayer = (${defineReplayer.toString()})();
class ModProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.r = new Replayer(sampleRate);
    this.port.onmessage = (e) => this.r.command(e.data);
  }
  process(_inputs, outputs) {
    const out = outputs[0];
    if (out && out[0]) this.r.render(out[0], out[1] || out[0], out[0].length);
    return true;
  }
}
registerProcessor('${PROCESSOR}', ModProcessor);`;
}

/** Un module AudioWorklet ne s'enregistre qu'une fois par contexte audio (deux platines partagent le même processeur). */
const modulesCharges = new WeakMap<AudioContext, Promise<void>>();

function chargerWorklet(ctx: AudioContext): Promise<void> {
  const deja = modulesCharges.get(ctx);
  if (deja) return deja;
  const promesse = (async () => {
    const url = URL.createObjectURL(new Blob([workletSource()], { type: 'application/javascript' }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  })().catch((e) => {
    modulesCharges.delete(ctx);
    throw e;
  });
  modulesCharges.set(ctx, promesse);
  return promesse;
}

export class ModPlayer {
  readonly output: GainNode;
  private readonly meter: AnalyserNode;
  private post: (msg: ReplayerCommand) => void = () => undefined;
  private ready: Promise<void> | null = null;
  private node: AudioNode | null = null;

  constructor(
    private readonly ctx: AudioContext,
    destination: AudioNode,
  ) {
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    this.output.connect(destination);
    this.meter = ctx.createAnalyser();
    this.meter.fftSize = 2048;
    this.output.connect(this.meter);
  }

  /** Niveau sonore actuel (moyenne quadratique), pour vérifier que la musique joue. */
  level(): number {
    const buf = new Float32Array(this.meter.fftSize);
    this.meter.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    return Math.sqrt(sum / buf.length);
  }

  init(): Promise<void> {
    if (!this.ready) this.ready = this.setup();
    return this.ready;
  }

  send(msg: ReplayerCommand): void {
    this.post(msg);
  }

  private async setup(): Promise<void> {
    try {
      if (!this.ctx.audioWorklet) throw new Error('AudioWorklet indisponible');
      await chargerWorklet(this.ctx);
      const node = new AudioWorkletNode(this.ctx, PROCESSOR, { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      node.onprocessorerror = () => console.error('Le lecteur de musique s’est arrêté sur une erreur.');
      node.connect(this.output);
      this.post = (msg) => node.port.postMessage(msg);
      this.node = node;
    } catch {
      const Replayer = defineReplayer();
      const r = new Replayer(this.ctx.sampleRate);
      const sp = this.ctx.createScriptProcessor(8192, 1, 2);
      sp.onaudioprocess = (e) => {
        const out = e.outputBuffer;
        r.render(out.getChannelData(0), out.getChannelData(1), out.length);
      };
      sp.connect(this.output);
      this.post = (msg) => r.command(msg);
      this.node = sp;
    }
  }

  get usingWorklet(): boolean {
    return typeof AudioWorkletNode !== 'undefined' && this.node instanceof AudioWorkletNode;
  }
}
