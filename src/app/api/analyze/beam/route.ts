import { NextResponse } from 'next/server';
import { analyzeBeam, type BeamLoad, type SupportType } from '@/lib/structural/beam';

interface ScreenLoad {
  type: BeamLoad['type'];
  magnitude: number;
  position: number;
  length?: number;
}

// Turns a load from the screen into the form the calculator uses
function toBeamLoad(load: ScreenLoad, span: number): BeamLoad {
  const magnitude = Number(load.magnitude);
  const position = Number(load.position);

  if (load.type === 'udl' || load.type === 'triangular') {
    // A missing length means "to the end of the beam"; zero is rejected by the calculator
    const length = load.length === undefined ? span - position : Number(load.length);
    // Avoids tiny rounding pushing the end just past the span
    const end = Math.abs(position + length - span) < 1e-9 ? span : position + length;
    return { type: load.type, intensity: magnitude, start: position, end };
  }

  return { type: load.type, magnitude, position };
}

function positive(value: unknown, message: string): number {
  const number = Number(value);
  if (!(number > 0)) throw new Error(message);
  return number;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const span = positive(body.span, 'Enter a span greater than 0');
    if (!Array.isArray(body.loads)) throw new Error('Add at least one load');

    let modulusMPa: number;
    let inertiaMm4: number;

    if (body.material_type === 'rc' || body.material_type === 'timber') {
      const b = positive(body.width, 'Enter a width greater than 0');
      const h = positive(body.depth, 'Enter a depth greater than 0');
      modulusMPa =
        body.material_type === 'rc'
          ? 4700 * Math.sqrt(positive(body.fc, 'Enter a concrete strength greater than 0'))
          : positive(body.E_timber, 'Enter a timber E greater than 0');
      inertiaMm4 = (b * h ** 3) / 12; // uncracked section
    } else if (body.material_type === 'steel') {
      modulusMPa = 200000;
      inertiaMm4 = positive(body.Ix, 'Enter the steel section Ix (cm4)') * 1e4; // entered in cm4
    } else {
      throw new Error('Composite beams are not supported yet');
    }

    const data = analyzeBeam({
      element_type: 'beam',
      span,
      support: body.support as SupportType,
      loads: (body.loads as ScreenLoad[]).map((load) => toBeamLoad(load, span)),
      material: { modulus: modulusMPa * 1e6 },
      section: { moment_of_inertia: inertiaMm4 * 1e-12 },
    });

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Beam analysis failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}