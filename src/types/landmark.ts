export type LandmarkKey = 
  | 'G'          // Glabella (Roboflow & paper alias)
  | 'N_prime'    // Soft tissue Nasion (paper alias)
  | 'Dor1'       // Roboflow Nasal Dorsum 1
  | 'Dor2'       // Roboflow Nasal Dorsum 2
  | 'Pn'         // Roboflow Pronasale (nasal tip)
  | 'Prn'        // Pronasale (paper alias)
  | 'C1'         // Roboflow Columella
  | 'Cm'         // Columella (paper alias)
  | 'Sn'         // Subnasale (Roboflow & paper alias)
  | 'sls'        // Roboflow Superior labial sulcus
  | 'A_prime'    // Superior labial sulcus (Point A')
  | 'Ls'         // Labrale Superius / Upper lip (Roboflow & paper alias)
  | 'St'         // Stomion
  | 'Li'         // Labrale Inferius (Roboflow & paper alias)
  | 'ils'        // Roboflow Inferior labial sulcus
  | 'B_prime'    // Inferior labial sulcus (Point B')
  | 'Pog'        // Roboflow Soft tissue Pogonion
  | 'Pog_prime'  // Soft tissue Pogonion (paper alias)
  | 'Me1'        // Roboflow Soft tissue Menton
  | 'Me2'        // Roboflow Cervical Neck-Throat Point
  | 'Me_prime'   // Soft tissue Menton
  | 'C'          // Cervical Point / Neck Throat Point (NTP)
  | 'Tr'         // Trichion (forehead reference)
  | 'GLA'        // Canonical Glabella
  | 'N'          // Canonical Nasion
  | 'SN'         // Canonical Subnasale
  | 'POG'        // Canonical Pogonion
  | 'ME'         // Canonical Menton
  | 'CM'         // Canonical Columella
  | 'ULA'        // Canonical Upper Lip Anterior
  | 'LLA'        // Canonical Lower Lip Anterior
  | 'NT'         // Canonical Nasal Tip
  | 'NTP';       // Canonical Neck-Throat Point

export interface FacialLandmark {
  id: LandmarkKey;
  label: string;
  abbreviation: string;
  anatomicalName: string;
  description: string;
  x: number; // 0.0 to 1.0 (normalized coordinate relative to image width)
  y: number; // 0.0 to 1.0 (normalized coordinate relative to image height)
  pixelX?: number; // absolute original image pixel X
  pixelY?: number; // absolute original image pixel Y
  confidence: number; // 0.0 to 1.0
  isUncertain?: boolean;
  visibility?: 'visible' | 'partially_occluded' | 'occluded';
  status?: 'detected' | 'corrected' | 'low_confidence' | 'uncertain' | 'missing';
  isAiDetected?: boolean;
  isManuallyCorrected?: boolean;
  originalGemini?: {
    x: number; // normalized
    y: number; // normalized
    pixelX?: number;
    pixelY?: number;
  };
  category: 'cranial' | 'nasal' | 'oral' | 'chin' | 'cervical';
}

export interface ContourPoint {
  x: number;
  y: number;
  pixelX?: number;
  pixelY?: number;
  originalGemini?: { x: number; y: number };
}

export interface ContourPath {
  id: string;
  name: string;
  points: ContourPoint[];
  color: string;
  isManuallyCorrected?: boolean;
}
