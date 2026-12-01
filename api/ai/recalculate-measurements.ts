interface Point {
  x: number;
  y: number;
}

function getPt(
  landmarks: Record<string, Point>,
  aliases: string[]
): Point | null {
  for (const key of aliases) {
    if (landmarks[key]) return landmarks[key];
  }
  return null;
}

function calcAngle(p1: Point, vertex: Point, p2: Point): number {
  const v1x = p1.x - vertex.x;
  const v1y = p1.y - vertex.y;
  const v2x = p2.x - vertex.x;
  const v2y = p2.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 === 0 || mag2 === 0) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Number(((Math.acos(cos) * 180) / Math.PI).toFixed(1));
}

export async function POST(request: Request) {
  try {
    const body: any = await request.json();
    const landmarks: Record<string, Point> = body?.landmarks || {};

    const g = getPt(landmarks, ['G', 'GLA']);
    const n = getPt(landmarks, ['N', 'N_prime']);
    const pn = getPt(landmarks, ['Pn', 'NT', 'Prn']);
    const c1 = getPt(landmarks, ['C1', 'CM', 'Cm']);
    const sn = getPt(landmarks, ['Sn', 'SN']);
    const ls = getPt(landmarks, ['Ls', 'ULA']);
    const pog = getPt(landmarks, ['Pog', 'POG', 'Pog_prime']);

    const measurements: Record<string, any> = {};

    if (g && sn && pog) {
      const val = calcAngle(g, sn, pog);
      const diff = Number((val - 168.4).toFixed(1));
      measurements.profile_angle = {
        id: 'profile_angle',
        name: 'Profile Angle',
        value: val,
        unit: '°',
        status: Math.abs(diff) > 7.8 ? 'deviated' : 'within_norm',
        difference: diff,
        construction_details: { points: ['G', 'Sn', 'Pog'] },
      };
    }

    if (c1 && sn && ls) {
      const val = calcAngle(c1, sn, ls);
      const diff = Number((val - 104.2).toFixed(1));
      measurements.nasolabial_angle = {
        id: 'nasolabial_angle',
        name: 'Nasolabial Angle',
        value: val,
        unit: '°',
        status: Math.abs(diff) > 12.9 ? 'deviated' : 'within_norm',
        difference: diff,
        construction_details: { points: ['C1', 'Sn', 'Ls'] },
      };
    }

    if (g && n && pn) {
      const val = calcAngle(g, n, pn);
      const diff = Number((val - 132.8).toFixed(1));
      measurements.nasofrontal_angle = {
        id: 'nasofrontal_angle',
        name: 'Nasofrontal Angle',
        value: val,
        unit: '°',
        status: Math.abs(diff) > 9.6 ? 'deviated' : 'within_norm',
        difference: diff,
        construction_details: { points: ['G', 'N', 'Pn'] },
      };
    }

    return Response.json(
      {
        success: true,
        is_manually_corrected: true,
        measurements,
      },
      { status: 200 }
    );
  } catch (err: any) {
    return Response.json(
      { detail: err?.message || 'Recalculation failed.' },
      { status: 400 }
    );
  }
}
