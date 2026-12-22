export type ProductCategory = 'all' | 'bakhoor' | 'mastic' | 'burners' | 'mists';

export interface ProductVariant {
  label: string;
  price: number;
}

export interface NalaProduct {
  id: string;
  code: string;
  name: string;
  arabic: string;
  category: Exclude<ProductCategory, 'all'>;
  subtitle: string;
  notes: string[];
  description: string;
  burnGuide: string;
  variants: ProductVariant[];
  visualType:
    | 'valea-bottle'
    | 'igneus-bottle'
    | 'dossari-jar'
    | 'mastic-gems'
    | 'ceramic-burner'
    | 'resin-shavings'
    | 'gift-box';
  customImageUrl?: string;
  imageUrl?: string;
}

export interface NalaSettings {
  brand: string;
  arabicBrand: string;
  tagline: string;
  location: string;
  instagram: string;
  phone: string;
  whatsapp: string;
}

export interface NalaAnnouncement {
  id: string;
  title: string;
  category: 'EVENT' | 'NEW PRODUCT' | 'PROMO' | 'UPDATE';
  message: string;
  date: string;
  showInBanner: boolean;
  published: boolean;
  featured?: boolean;
  imageUrl?: string;
  ctaLabel?: string;
  ctaLink?: string;
  imageUrl?: string;
}

export interface ScrollChapter {
  index: number;
  id: string;
  productId: string;
  /** Left giant headline word sliding beside the live 3D bottle */
  wordLeft: string;
  /** Right giant headline word sliding beside the live 3D bottle */
  wordRight: string;
  arabic: string;
  cardTitle: string;
  cardSubtitle: string;
  cardDescription: string;
  sizeLabel: string;
  priceLabel: string;
  priceNumeric: number;
  /** Full-bleed atmospheric backdrop gradient transitioning smoothly behind the 3D bottle */
  bgCenter: string;
  bgEdge: string;
  spotGlow: string;
  accentColor: string;
  textColor: string;
  imageUrl: string;
  isLightBackdrop?: boolean;
  /** Commercial timeline range (seconds) */
  videoStart: number;
  videoEnd: number;
  notes: string[];
}

export const VALEA_PHOTO_URL = `${import.meta.env.BASE_URL}assets/aistudio/1797604280206_5ec5bb15.jpg`;

export const NALA_SETTINGS = {
  brand: 'NALA',
  arabicBrand: 'نالا',
  tagline: 'بخور بلمسة معاصرة',
  location: 'Addis Ababa, Ethiopia',
  instagram: 'nala.incense',
  phone: '+251911000000',
  whatsapp: '251911000000',
} as const;

export const SCROLL_CHAPTERS: ScrollChapter[] = [
  {
    index: 1,
    id: 'valea-essence',
    productId: 'valea-eau-de-parfum',
    wordLeft: 'VALÈA',
    wordRight: 'ESSENCE',
    arabic: 'نالا · فاليا',
    cardTitle: 'VALÈA Eau de Parfum',
    cardSubtitle: '100ml Clear Crystal · Oak Cap',
    cardDescription:
      'Heavy-walled clear rectangular crystal crowned with turned natural oak wood and a matte deep-navy wrap band. Pale golden-champagne warmth designed to linger.',
    sizeLabel: '100 ml',
    priceLabel: '2,200 ETB',
    priceNumeric: 2200,
    bgCenter: '#1D294D',
    bgEdge: '#060A16',
    spotGlow: 'rgba(232, 206, 148, 0.24)',
    accentColor: '#DFC58B',
    textColor: '#F5F0E6',
    imageUrl: VALEA_PHOTO_URL,
    videoStart: 0.0,
    videoEnd: 3.0,
    notes: ['Champagne Amber', 'Warm Oak', 'White Musk', 'Bergamot'],
  },
  {
    index: 2,
    id: 'oak-reveal',
    productId: 'valea-eau-de-parfum',
    wordLeft: 'OAK',
    wordRight: 'CRAFT',
    arabic: 'غطاء خشب البلوط',
    cardTitle: 'Turned Oak & Chrome',
    cardSubtitle: 'Precision Atomizer Reveal',
    cardDescription:
      'Lift the beveled natural oak cap to reveal the glossy black collar and brushed-chrome micro-spray head calibrated for an ultra-fine mist veil.',
    sizeLabel: '100 ml',
    priceLabel: '2,200 ETB',
    priceNumeric: 2200,
    bgCenter: '#4E2E68',
    bgEdge: '#150B22',
    spotGlow: 'rgba(236, 212, 255, 0.24)',
    accentColor: '#EAD7FA',
    textColor: '#FAF6FF',
    imageUrl: VALEA_PHOTO_URL,
    videoStart: 3.0,
    videoEnd: 6.0,
    notes: ['Natural Oak', 'Chrome Pump', 'Micro-Mist', 'Matte Band'],
  },
  {
    index: 3,
    id: 'crystal-back',
    productId: 'valea-eau-de-parfum',
    wordLeft: 'CLEAR',
    wordRight: 'GLASS',
    arabic: 'زجاج كريستالي',
    cardTitle: '360° Flacon Study',
    cardSubtitle: 'Thick Crystal Base & Dip Tube',
    cardDescription:
      'Rotate the bottle freely to inspect the solid optical glass punt, curved dip tube, and rear matte-navy VALÈA label band.',
    sizeLabel: '100 ml',
    priceLabel: '2,200 ETB',
    priceNumeric: 2200,
    bgCenter: '#6E522B',
    bgEdge: '#1E1409',
    spotGlow: 'rgba(255, 224, 158, 0.30)',
    accentColor: '#F2D69A',
    textColor: '#FFF9ED',
    imageUrl: VALEA_PHOTO_URL,
    videoStart: 6.0,
    videoEnd: 9.5,
    notes: ['Thick Crystal', 'Curved Tube', 'Golden Liquid', '360° Spin'],
  },
  {
    index: 4,
    id: 'gold-sillage',
    productId: 'valea-eau-de-parfum',
    wordLeft: 'GOLD',
    wordRight: 'SILLAGE',
    arabic: 'فوحان يدوم طويلاً',
    cardTitle: 'Essence in Every Scent',
    cardSubtitle: 'Layered with Bakhoor Smoke',
    cardDescription:
      'Mist lightly across pulse points, shawls, or linen drapes before passing above warm bakhoor embers to lock an unmistakable signature trail.',
    sizeLabel: '100 ml',
    priceLabel: '2,200 ETB',
    priceNumeric: 2200,
    bgCenter: '#E6E1D6',
    bgEdge: '#8D877D',
    spotGlow: 'rgba(255, 255, 255, 0.52)',
    accentColor: '#0B1633',
    textColor: '#0B1324',
    imageUrl: VALEA_PHOTO_URL,
    isLightBackdrop: true,
    videoStart: 9.5,
    videoEnd: 12.833,
    notes: ['Addis Ababa', 'Signature Trail', 'Gift Ready'],
  },
];

export const NALA_PRODUCTS: NalaProduct[] = [
  {
    id: 'valea-eau-de-parfum',
    code: '01',
    name: 'VALÈA Eau de Parfum',
    arabic: 'فاليا',
    category: 'mists',
    subtitle: '100ml Clear Glass · Oak Cap',
    notes: ['Champagne Amber', 'Warm Oak', 'White Musk', 'Bergamot'],
    description:
      'Signature clear rectangular crystal flacon crowned with turned natural oak wood and a matte deep-navy Arabic wrap band.',
    burnGuide:
      'Mist 20 cm from skin or textiles, or layer over warmed bakhoor smoke for extended evening sillage.',
    variants: [{ label: '100ml Crystal Flacon', price: 2200 }],
    visualType: 'valea-bottle',
  },
  {
    id: 'igneus-eau-de-mist',
    code: '02',
    name: 'IGNEUS Eau de Mist',
    arabic: 'عطر إغنيوس',
    category: 'mists',
    subtitle: '100ml Smoked Glass Atomizer',
    notes: ['Smoky Oud', 'Bergamot', 'Black Pepper', 'Vetiver'],
    description:
      'A dry, nocturnal fragrance mist housed in a smoked navy-black glass atomizer. Formulated to layer cleanly with bakhoor smoke.',
    burnGuide:
      'Mist 20 cm from textiles or hair prior to incense fumigation for long-lasting sillage.',
    variants: [{ label: '100ml Atomizer', price: 1800 }],
    visualType: 'igneus-bottle',
  },
  {
    id: 'maamoul-dossari',
    code: '03',
    name: "Ma'amoul Dossari",
    arabic: 'معمول دوسري',
    category: 'bakhoor',
    subtitle: 'Spiced Oud & Dark Resin Glass Jar',
    notes: ['Aged Oud', 'Sandalwood', 'Smoked Resin', 'Cardamom'],
    description:
      'Hand-rolled bakhoor spheres steeped in aged oud oils, powdered sandalwood, and aromatic resins in a dark navy glass jar.',
    burnGuide:
      'Ignite natural charcoal inside your mabkhara until lightly ashed, then place one sphere for 35–45 minutes of rich diffusion.',
    variants: [
      { label: '250g Glass Jar', price: 1450 },
      { label: '500g Glass Jar', price: 2600 },
    ],
    visualType: 'dossari-jar',
  },
  {
    id: 'scented-mastic-gems',
    code: '04',
    name: 'Scented Mastic Gems',
    arabic: 'مستكة معطرة',
    category: 'mastic',
    subtitle: 'Acrylic & Glass Box',
    notes: ['Chios Mastic', 'Damask Rose', 'White Musk', 'Iris'],
    description:
      'Botanical mastic resin infused with fine perfume oils and precision-cut into crisp geometric gems for clean, low-smoke warming.',
    burnGuide:
      'Warm 2–3 gems on a foil-lined dish over an electric diffuser or indirect heat.',
    variants: [
      { label: '100g Acrylic Box', price: 950 },
      { label: '200g Glass Box', price: 1750 },
    ],
    visualType: 'mastic-gems',
  },
  {
    id: 'architectural-ceramic-mabkhara',
    code: '05',
    name: 'Architectural Ceramic Mabkhara',
    arabic: 'مبخرة سيراميك',
    category: 'burners',
    subtitle: 'Matte White & Navy Glaze Burner',
    notes: ['Matte White Ceramic', 'Deep Navy Glaze', 'Steel Insert'],
    description:
      'Sculptural matte-white and deep-navy glazed ceramic burner engineered with sharp proportions and a removable brushed steel bowl.',
    burnGuide:
      'Suitable for charcoal discs with bakhoor or foil-lined indirect mastic warming.',
    variants: [{ label: 'Ceramic Burner', price: 2100 }],
    visualType: 'ceramic-burner',
  },
  {
    id: 'nala-discovery-gift-box',
    code: '06',
    name: 'NALA Discovery Gift Box',
    arabic: 'طقم هدايا نالا',
    category: 'burners',
    subtitle: '3-Piece Curated Set',
    notes: ["Ma'amoul Dossari", 'Scented Mastic', 'VALÈA / Burner'],
    description:
      'A complete 3-piece curated introduction to NALA’s signature formulations for gifting in Addis Ababa.',
    burnGuide:
      'Includes printed bilingual ritual guide card inside the presentation box.',
    variants: [{ label: '3-Piece Curated Set', price: 3400 }],
    visualType: 'gift-box',
  },
];

export const RITUAL_METHODS = [
  {
    index: '01',
    mode: 'Traditional · Ember Heat',
    title: 'Charcoal & Mabkhara',
    description:
      'Ignite a natural charcoal disc inside your Architectural Ceramic Mabkhara. Allow a fine layer of white ash to form before placing one sphere of Ma’amoul Dossari or Dark Resin Shavings.',
    pairing: "Ma'amoul Dossari & Dark Resin",
  },
  {
    index: '02',
    mode: 'Contemporary · Controlled Heat',
    title: 'Electric Diffuser',
    description:
      'Scented Mastic Gems are formulated for gentle, low-smoke ceramic warming. Place two or three jewel-cut pieces onto a foil-lined dish inside an electric incense diffuser.',
    pairing: 'Scented Mastic Gems',
  },
  {
    index: '03',
    mode: 'Sillage · Textile Fixation',
    title: 'Layering with VALÈA & IGNEUS',
    description:
      'Mist garments, shawls, or interior drapes lightly with VALÈA Eau de Parfum or IGNEUS Eau de Mist prior to passing them above rising bakhoor smoke to anchor a nuanced personal trail.',
    pairing: 'VALÈA Eau de Parfum (100ml)',
  },
];
