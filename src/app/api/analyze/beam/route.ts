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
    const length = Number(load.length) || span - position;
    return { type: load.type, intensity: magnitude, start: position, end: position + length };
  }

  return { type: load.type, magnitude, position };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const span = Number(body.span);
    const b = Number(body.width);
    const h = Number(body.depth);

    let modulusMPa: number;
    let inertiaMm4: number;

    if (body.material_type === 'rc') {
      modulusMPa = 4700 * Math.sqrt(Number(body.fc));
      inertiaMm4 = (b * h ** 3) / 12; // uncracked section
    } else if (body.material_type === 'timber') {
      modulusMPa = Number(body.E_timber) || 11000;
      inertiaMm4 = (b * h ** 3) / 12;
    } else if (body.material_type === 'steel') {
      modulusMPa = 200000;
      inertiaMm4 = Number(body.Ix) * 1e4; // entered in cm4
      if (!(inertiaMm4 > 0)) throw new Error('Enter the steel section Ix (cm4)');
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