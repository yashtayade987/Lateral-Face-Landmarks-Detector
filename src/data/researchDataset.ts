import { MeasurementDefinition } from '../types/measurement';

export interface ResearchPaperMeta {
  title: string;
  journal: string;
  year: number;
  volume: number;
  issue: number;
  pages: string;
  doi: string;
  authors: string[];
  institution: string;
  sampleSize: number;
  ageCohort: string;
  inclusionCriteria: string[];
  exclusionCriteria: string[];
  note: string;
}

export const RESEARCH_PAPER_INFO: ResearchPaperMeta = {
  title: "Photographic Profile Analysis in Preschool Children of Thiruvananthapuram, Kerala",
  journal: "International Journal of Clinical Pediatric Dentistry",
  year: 2019,
  volume: 12,
  issue: 2,
  pages: "111–115",
  doi: "10.5005/jp-journals-10005-1601",
  authors: [
    "Bhawna Gautam, MDS (Pedodontics & Preventive Dentistry)",
    "Sheela Sreedharan, MDS (Professor & Head)",
    "Suchithra Muraleedharan Seetha, MDS"
  ],
  institution: "Department of Pedodontics, Government Dental College, Thiruvananthapuram, Kerala, India",
  sampleSize: 250,
  ageCohort: "3 to 5 years (Preschool children)",
  inclusionCriteria: [
    "Preschool children aged 3 to 5 years",
    "Complete primary dentition present",
    "Flush terminal plane molar relationship bilaterally",
    "Class I canine relationship",
    "Natural head position (NHP) reproducible"
  ],
  exclusionCriteria: [
    "Mixed or permanent dentition erupted",
    "Proximal caries or extensive tooth loss",
    "Deleterious oral habits (e.g. digit sucking, mouth breathing, tongue thrusting)",
    "History of maxillofacial trauma, pathology, or surgical intervention",
    "Craniofacial anomalies or syndromes"
  ],
  note: "Data is intended for baseline reference and research evaluation in pediatric orthodontics and growth guidance. Individual diagnosis requires comprehensive clinical correlation."
};

export const MEASUREMENT_DEFINITIONS: MeasurementDefinition[] = [
  {
    id: 'profile_angle',
    number: 1,
    name: 'Profile Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle indicating total facial soft-tissue convexity, measured between the line connecting Glabella to Subnasale (G–Sn) and Subnasale to soft-tissue Pogonion (Sn–Pog\').',
    anatomicalPoints: ['G', 'Sn', 'Pog_prime'],
    calculationFormula: '∠(G–Sn–Pog\') = Angle formed between lines G–Sn and Sn–Pog\'',
    clinicalRelevance: 'Differentiates convex (Class II skeletal tendency), straight (Class I), and concave (Class III skeletal tendency) profiles in primary dentition. A significant gender difference was reported in 3–5 year olds.',
    researchNormPreschool: {
      mean: 168.4,
      stdDev: 5.2,
      boys: 167.1,
      girls: 169.8,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'nasolabial_angle',
    number: 2,
    name: 'Nasolabial Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle formed between the lower border of the nose (columella tangent, Cm–Sn) and the anterior border of the upper lip (Sn–Ls).',
    anatomicalPoints: ['Cm', 'Sn', 'Ls'],
    calculationFormula: '∠(Cm–Sn–Ls) = Angle between columella plane and upper lip anterior',
    clinicalRelevance: 'Evaluates maxillary incisor inclination, upper lip support, and nasolabial aesthetics. In preschool children, does not exhibit significant gender or minor age variation within 3–5 years.',
    researchNormPreschool: {
      mean: 104.2,
      stdDev: 8.6,
      boys: 104.0,
      girls: 104.5,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'nasofrontal_angle',
    number: 3,
    name: 'Nasofrontal Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle formed between the forehead tangent (Glabella to soft-tissue Nasion, G–N\') and the nasal dorsum tangent (Nasion to Pronasale, N\'–Prn).',
    anatomicalPoints: ['G', 'N_prime', 'Prn'],
    calculationFormula: '∠(G–N\'–Prn) = Angle at soft tissue Nasion between forehead and bridge of nose',
    clinicalRelevance: 'Defines the depth and aesthetic curvature of the nasal root. Correlated with cranial base maturation and nasal cartilage growth across preschool ages.',
    researchNormPreschool: {
      mean: 132.8,
      stdDev: 6.4,
      boys: 133.1,
      girls: 132.4,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'nasofacial_angle',
    number: 4,
    name: 'Nasofacial Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle formed between the facial plane (Glabella to soft-tissue Pogonion, G–Pog\') and the line tangent to the nasal dorsum (N\'–Prn).',
    anatomicalPoints: ['G', 'Pog_prime', 'N_prime', 'Prn'],
    calculationFormula: '∠(G–Pog\' vs N\'–Prn) = Intersection angle between facial plane and nasal dorsum',
    clinicalRelevance: 'Assesses the anteroposterior projection and prominence of the nose relative to the overall vertical profile of the face.',
    researchNormPreschool: {
      mean: 32.5,
      stdDev: 4.1,
      boys: 33.0,
      girls: 32.0,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'nasomental_angle',
    number: 5,
    name: 'Nasomental Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle formed between the nasal dorsum tangent (N\'–Prn) and the nasal tip to soft-tissue Pogonion line (Prn–Pog\').',
    anatomicalPoints: ['N_prime', 'Prn', 'Pog_prime'],
    calculationFormula: '∠(N\'–Prn–Pog\') = Angle formed between the dorsum of nose and nasal tip–chin line',
    clinicalRelevance: 'Provides critical diagnostic data for nasal projection relative to the chin prominence, demonstrating significant age correlation in the developing preschool face.',
    researchNormPreschool: {
      mean: 128.6,
      stdDev: 5.8,
      boys: 129.2,
      girls: 127.9,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'mentocervical_angle',
    number: 6,
    name: 'Mentocervical Angle',
    type: 'angle',
    unit: '°',
    definition: 'Angle between the submental/throat tangent (Cervical point C to soft-tissue Menton Me\') and the facial plane or anterior chin tangent (Pog\'–Me\').',
    anatomicalPoints: ['C', 'Me_prime', 'Pog_prime'],
    calculationFormula: '∠(C–Me\'–Pog\') = Angle between the submental throat line and the chin plane',
    clinicalRelevance: 'Evaluates the lower facial proportion, submental depth, and transitions toward the neck. Critical for identifying micrognathia and pediatric airway space evaluation.',
    researchNormPreschool: {
      mean: 114.3,
      stdDev: 7.2,
      boys: 113.8,
      girls: 114.9,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'maxillary_sulcus_contour',
    number: 7,
    name: 'Maxillary Sulcus Contour',
    type: 'contour',
    unit: '°',
    definition: 'Angular contour measurement of the superior labial sulcus, captured through landmark Point A\' concavity relative to Subnasale (Sn) and Labrale Superius (Ls).',
    anatomicalPoints: ['Sn', 'A_prime', 'Ls'],
    calculationFormula: '∠(Sn–A\'–Ls) or depth contour metric along soft tissue Point A\'',
    clinicalRelevance: 'Quantifies upper lip curl and maxillary alveolar arch prominence. Flat sulcus indicates retrusion; acute angle indicates maxillary protrusion or lip incompetence.',
    researchNormPreschool: {
      mean: 138.4,
      stdDev: 8.9,
      boys: 137.9,
      girls: 139.0,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'mandibular_sulcus_contour',
    number: 8,
    name: 'Mandibular Sulcus Contour',
    type: 'contour',
    unit: '°',
    definition: 'Angular contour measurement of the inferior labial (mentolabial) sulcus, captured through landmark Point B\' concavity relative to Labrale Inferius (Li) and Pogonion (Pog\').',
    anatomicalPoints: ['Li', 'B_prime', 'Pog_prime'],
    calculationFormula: '∠(Li–B\'–Pog\') or depth contour metric along soft tissue Point B\'',
    clinicalRelevance: 'Evaluates lower lip eversion, mentolabial groove depth, and chin button development. Deep sulcus often accompanies Class II deep bite with hyperactive mentalis.',
    researchNormPreschool: {
      mean: 126.7,
      stdDev: 9.3,
      boys: 125.8,
      girls: 127.5,
      unit: '°',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'throat_length',
    number: 9,
    name: 'Throat Length',
    type: 'linear',
    unit: 'mm',
    definition: 'Linear anatomical distance measured from the cervical point / Neck Throat Point (C/NTP) to the soft-tissue Menton (Me\').',
    anatomicalPoints: ['C', 'Me_prime'],
    calculationFormula: 'Distance(C, Me\') calibrated via photographic millimeter scaling',
    clinicalRelevance: 'Reflects submental support and mandibular posture. Shorter throat length can indicate retrognathia or steep mandibular plane angle in growing preschoolers.',
    researchNormPreschool: {
      mean: 42.1,
      stdDev: 4.8,
      boys: 42.8,
      girls: 41.4,
      unit: 'mm',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  },
  {
    id: 'lip_projections',
    number: 10,
    name: 'Upper and Lower Lip Projections',
    type: 'linear',
    unit: 'mm',
    definition: 'Perpendicular linear distances measured from the most prominent points of the upper lip (Labrale Superius, Ls) and lower lip (Labrale Inferius, Li) to the Subnasale–Pogonion (Sn–Pog\') reference line.',
    anatomicalPoints: ['Sn', 'Pog_prime', 'Ls', 'Li'],
    calculationFormula: 'Dist_perp(Ls, Line(Sn, Pog\')) & Dist_perp(Li, Line(Sn, Pog\'))',
    clinicalRelevance: 'Primary aesthetic assessment of bimaxillary lip protrusion or retrusion. Demonstrates early primary dentition lip fullness characteristic of South Asian pediatric cohorts.',
    researchNormPreschool: {
      mean: 3.8, // Upper lip projection mean
      stdDev: 1.4,
      boys: 3.9,
      girls: 3.7,
      unit: 'mm',
      source: 'Gautam et al., IJCPD 2019 (Kerala preschool cohort, N=250)'
    }
  }
];

